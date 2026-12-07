import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ManagedCliHost} from '@agent-studio/provider-headless';
import {ClaudeCodeAdapter,claudePrintArguments} from '@agent-studio/provider-claude-code';
import {managedFixture} from './managed-cli-helpers.ts';
import {collect,input} from './helpers.ts';

test('Claude argument preset denies all tools without mistaking empty built-ins for MCP denial',()=>{
  const args=claudePrintArguments();assert.ok(Object.isFrozen(args));assert.equal(args[args.indexOf('--tools')+1],'');assert.equal(args[args.indexOf('--disallowedTools')+1],'*');
});

test('Claude managed process receives deny-all + strict empty MCP and releases local lock',async()=>{
  const f=managedFixture(),host=await f.create(),adapter=new ClaudeCodeAdapter({host,policy:'verified'});
  const result=await collect(adapter.execute({...input(),profile:f.reference,input:'Synthetic managed host prompt',signal:new AbortController().signal}));
  assert.equal(result.at(-1)?.type,'completed');assert.equal(await host.waitForIdle(f.reference,100),true);assert.equal((await adapter.capabilities()).executionControls,undefined);
});

for(const flag of ['--disallowedTools','--not-disallowedTools','--disallowedTools-extra'] as const)
test('Claude help cannot qualify missing deny flag via '+flag,async()=>{
  const f=managedFixture(),fixture=readFileSync(new URL('./fixtures/managed-cli.mjs',import.meta.url),'utf8');
  const replacement=flag==='--disallowedTools'?'':flag;
  const help=fixture.match(/console\.log\('(--print[^']+)'\)/)![1]!.replace('--disallowedTools',replacement);
  writeFileSync(f.executable,'#!/bin/sh\nif [ "$1" = "--version" ]; then /usr/bin/printf "fixture 1.0\\n"; else /usr/bin/printf "%s\\n" '+"'"+help+"'"+'; fi\n');
  await assert.rejects(ManagedCliHost.create({...f.options,sha256:createHash('sha256').update(readFileSync(f.executable)).digest('hex')}),/CLI_FLAGS_UNVERIFIED/);
});
