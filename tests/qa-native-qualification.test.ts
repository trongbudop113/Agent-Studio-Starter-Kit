import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {ManagedCliHost} from '@agent-studio/provider-headless';
import {ClaudeCodeAdapter,claudePrintArguments} from '@agent-studio/provider-claude-code';
import {GeminiAdapter} from '@agent-studio/provider-gemini';
import {CodexAdapter} from '@agent-studio/provider-codex';
import {managedFixture} from './managed-cli-helpers.ts';
import {collect,input} from './helpers.ts';
const sha=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
const q=(s:string)=>"'"+s.replaceAll("'","'\\''")+"'";

test('QA-N01 independent actual child receives literal wildcard, exact empty builtins/MCP and no tool enabling flags',async()=>{
  const f=managedFixture(),script=join(f.root,'qa-argv.mjs');
  const help=readFileSync(new URL('./fixtures/managed-cli.mjs',import.meta.url),'utf8').match(/console\.log\('(--print[^']+)'\)/)![1]!;
  writeFileSync(script,`import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const a=process.argv.slice(2);if(a[0]==='--version')console.log('fixture 1.0');else if(a[0]==='--help')console.log(${JSON.stringify(help)});else{
for(const [flag,value] of [['--tools',''],['--disallowedTools','*'],['--mcp-config','{"mcpServers":{}}'],['--permission-prompts','none']]){assert.equal(a.filter(x=>x===flag).length,1);assert.equal(a[a.indexOf(flag)+1],value);}
for(const f of ['--strict-mcp-config','--restricted','--safe-mode','--no-session-persistence'])assert.ok(a.includes(f));
for(const f of ['--allowedTools','--dangerously-skip-permissions','--plugin-dir','--agents'])assert.ok(!a.includes(f));
assert.deepEqual(JSON.parse(readFileSync(a[a.indexOf('--settings')+1],'utf8')),{disableAllHooks:true});
for await(const chunk of process.stdin){};console.log(JSON.stringify({type:'system',subtype:'init',session_id:'qa-native'}));console.log(JSON.stringify({type:'result',session_id:'qa-native',subtype:'success',is_error:false}));}
`);
  writeFileSync(f.executable,'#!/bin/sh\nexec '+q(process.execPath)+' '+q(script)+' "$@"\n');
  const host=await ManagedCliHost.create({...f.options,sha256:sha(f.executable)}),adapter=new ClaudeCodeAdapter({host,policy:'verified'});
  const events=await collect(adapter.execute({...input(),profile:f.reference,input:'Synthetic fixture prompt',signal:new AbortController().signal}));
  assert.equal(events.at(-1)?.type,'completed');assert.equal(await host.waitForIdle(f.reference,100),true);
});

test('QA-N02 every managed Claude tool policy flag must have an exact help token',async()=>{
  const fixture=readFileSync(new URL('./fixtures/managed-cli.mjs',import.meta.url),'utf8');const help=fixture.match(/console\.log\('(--print[^']+)'\)/)![1]!;
  for(const flag of ['--tools','--disallowedTools','--strict-mcp-config','--mcp-config','--permission-prompts']){
    const f=managedFixture(),misleading=help.replace(flag,flag+'Suffix');
    writeFileSync(f.executable,'#!/bin/sh\nif [ "$1" = "--version" ]; then /usr/bin/printf "fixture 1.0\\n"; else /usr/bin/printf "%s\\n" '+q(misleading)+'; fi\n');
    await assert.rejects(ManagedCliHost.create({...f.options,sha256:sha(f.executable)}),/CLI_FLAGS_UNVERIFIED/);
  }
});

test('QA-N03 presets are immutable and no native candidate advertises executionControls from help flags',async()=>{
  const first=claudePrintArguments();assert.equal(Reflect.set(first,first.indexOf('--disallowedTools')+1,'Read'),false);assert.equal(claudePrintArguments()[first.indexOf('--disallowedTools')+1],'*');
  const host={async open(){throw new Error('must not launch');}};
  const adapters=[new ClaudeCodeAdapter({host,policy:'verified'}),new GeminiAdapter({host,policy:'verified'}),new CodexAdapter({factory:{protocol:{streaming:true,cancel:true,nativeResume:true},async open(){throw new Error('must not launch');}}})];
  for(const adapter of adapters){const c=await adapter.capabilities();assert.equal(c.executionControls,undefined);assert.equal(c.sandbox,null);}
});
