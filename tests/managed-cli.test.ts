import test from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync,writeFileSync,mkdirSync,symlinkSync,readFileSync,utimesSync,lstatSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {ManagedCliHost} from '@agent-studio/provider-headless';
import {ClaudeCodeAdapter} from '@agent-studio/provider-claude-code';
import {GeminiAdapter} from '@agent-studio/provider-gemini';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {AccountManager} from '@agent-studio/account-manager';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {managedFixture} from './managed-cli-helpers.ts';
import {input,collect,temporary} from './helpers.ts';
import {managedInput} from './phase2-helpers.ts';
for(const dialect of ['claude-code','gemini'] as const){
  test(dialect+' managed host pins version/hash and supplies stdin/env/settings into actual child fixture',async()=>{
    const f=managedFixture(dialect),host=await f.create();
    assert.equal(host.verification.version,'fixture 1.0');
    const adapter=dialect==='claude-code'?new ClaudeCodeAdapter({host,policy:'verified'}):new GeminiAdapter({host,policy:'verified'}),source=input();
    const events=await collect(adapter.execute({...source,input:'Synthetic managed host prompt',profile:f.reference,signal:new AbortController().signal}));
    assert.deepEqual(events.map(e=>e.type),['started','message','completed']);
    assert.equal(existsSync(join(f.homeDirectory,'.agent-studio-cli','active.lock')),false);
    assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE'),false);
  });
  test(dialect+' managed hosts coordinate profile lock across instances and release only after close',async()=>{
    const f=managedFixture(dialect),a=await f.create(),b=await f.create();
    writeFileSync(join(f.homeDirectory,'fixture-mode'),'hang');
    const first=await a.open(f.reference,'Synthetic managed host prompt',new AbortController().signal);
    try{await assert.rejects(b.open(f.reference,'Synthetic managed host prompt',new AbortController().signal),/CLI_PROFILE_BUSY/);}finally{assert.equal(await first.close(),true);}
    const next=await b.open(f.reference,'Synthetic managed host prompt',new AbortController().signal);assert.equal(await next.close(),true);
  });
}
test('Claude managed official status sanitizes anonymous identity, rejects wrong profile and API mode without switching',async()=>{
  const f=managedFixture(),host=await f.create();
  assert.deepEqual(await host.status(f.reference),{status:'ready',authenticated:true,identityVerified:true});
  for(const [mode,expected] of [['api','unknown'],['no-identity','ready'],['signed-out','signed_out']] as const){
    writeFileSync(join(f.homeDirectory,'fixture-mode'),mode);const status=await host.status(f.reference);assert.equal(status.status,expected);assert.equal(status.identityVerified,false);
  }
  for(const mode of ['wrong-home','bad-status']){writeFileSync(join(f.homeDirectory,'fixture-mode'),mode);await assert.rejects(host.status(f.reference),/CLI_STATUS_FAILED/);}
});
test('Gemini status remains unknown without invoking CLI model or inferring identity from a directory',async()=>{
  const f=managedFixture('gemini'),host=await f.create();
  assert.deepEqual(await host.status(f.reference),{status:'unknown',authenticated:false,identityVerified:false});
  assert.equal(existsSync(join(f.homeDirectory,'.agent-studio-cli')),false);
});
test('managed host rejects wrong version and rechecks binary content/mode before each operation',async()=>{
  const f=managedFixture();await assert.rejects(ManagedCliHost.create({...f.options,expectedVersion:'wrong'}),/CLI_VERSION_UNVERIFIED/);
  const host=await f.create(),stamp=lstatSync(f.executable).mtime,content=readFileSync(f.executable,'utf8');
  writeFileSync(f.executable,content.replace('exec ','#xec '));utimesSync(f.executable,stamp,stamp);
  await assert.rejects(host.status(f.reference),/CLI_BINARY_DENIED/);
  writeFileSync(f.executable,content);chmodSync(f.executable,0o777);await assert.rejects(host.open(f.reference,'Synthetic managed host prompt',new AbortController().signal),/CLI_BINARY_DENIED/);
});
test('managed host denies overlapping/symlinked/shared profiles, startup discovery and stale lock without deleting it',async()=>{
  const f=managedFixture();
  await assert.rejects(ManagedCliHost.create({...f.options,profiles:[{id:'x',homeDirectory:f.homeDirectory,workspaceDirectory:f.homeDirectory}]}),/CLI_PROFILE_OVERLAP/);
  const alias=join(f.root,'alias');symlinkSync(f.homeDirectory,alias);await assert.rejects(ManagedCliHost.create({...f.options,profiles:[{id:'x',homeDirectory:alias,workspaceDirectory:f.workspaceDirectory}]}),/CLI_DIRECTORY_DENIED/);
  chmodSync(f.workspaceDirectory,0o777);await assert.rejects(f.create(),/CLI_DIRECTORY_DENIED/);chmodSync(f.workspaceDirectory,0o700);
  const host=await f.create();mkdirSync(join(f.workspaceDirectory,'.gemini'));
  await assert.rejects(host.open(f.reference,'Synthetic managed host prompt',new AbortController().signal),/CLI_WORKSPACE_CONFIG_DENIED/);
});
test('managed settings tamper, missing flags, slash-command prompts and pre-abort fail closed',async()=>{
  const f=managedFixture(),host=await f.create();await host.status(f.reference);
  for(const prompt of ['/login','  @/private/fixture','Inspect @/private/fixture'])await assert.rejects(host.open(f.reference,prompt,new AbortController().signal),/CLI_PROMPT_DENIED/);
  const signal=AbortSignal.abort();await assert.rejects(host.open(f.reference,'Synthetic managed host prompt',signal),/CLI_CANCELLED/);
  writeFileSync(join(f.homeDirectory,'.agent-studio-cli','settings.json'),'{}');await assert.rejects(host.status(f.reference),/CLI_POLICY_FILE_DENIED/);
});
test('Claude managed host status -> AccountManager -> execution -> journal -> local shutdown works only on synthetic fixture',async()=>{
  const f=managedFixture(),host=await f.create(),adapter=new ClaudeCodeAdapter({host,policy:'verified'}),journal=new SQLiteExecutionJournal(temporary(),{requireBindings:true});
  try{
    const providers=new ProviderRegistry();providers.register({id:'claude-code',state:'enabled',policy:'verified',reason:'Synthetic executable fixture, no real Claude account',adapter});
    const manager=new AccountManager(journal,providers),r=journal.registry,role=r.createRole({name:'Developer'}),agent=r.createAgent({name:'Fixture agent',roleId:role.id});
    let account=r.createAccount({name:'Fixture account',providerId:'claude-code',profileId:f.reference.id});account=await manager.refreshAccount(account.id);
    await manager.bind(agent.id,account.id,null);const run=managedInput(agent.id,{input:'Synthetic managed host prompt'});await collect(manager.execute(run));
    assert.equal(journal.get(run.executionId)?.state,'completed');assert.equal(JSON.stringify(r.getAccount(account.id)).includes('fixture@example.invalid'),false);
    assert.equal((await manager.shutdown()).canCloseJournal,true);
  }finally{journal.close();}
});

test('managed host rejects missing required CLI flags and never clears a stale profile lock',async()=>{
  const {createHash}=await import('node:crypto');const bad=managedFixture();
  writeFileSync(bad.executable,'#!/bin/sh\nif [ "$1" = "--version" ]; then /usr/bin/printf "fixture 1.0\\n"; else /usr/bin/printf -- "--output-format\\n"; fi\n');
  await assert.rejects(ManagedCliHost.create({...bad.options,sha256:createHash('sha256').update(readFileSync(bad.executable)).digest('hex')}),/CLI_FLAGS_UNVERIFIED/);
  const f=managedFixture(),host=await f.create();await host.status(f.reference);
  const lock=join(f.homeDirectory,'.agent-studio-cli','active.lock');mkdirSync(lock,{mode:0o700});
  await assert.rejects(host.status(f.reference),/CLI_PROFILE_BUSY/);assert.equal(existsSync(lock),true);
});

test('managed create pins caller options and requested policy across async probes',async()=>{
  const f=managedFixture(),options={...f.options,profiles:f.options.profiles.map(p=>({...p}))};
  const pending=ManagedCliHost.create(options);options.expectedVersion='mutated';options.policyRef='mutated-policy';options.executable='/not-a-binary';options.profiles[0]!.id='mutated';
  const host=await pending;assert.equal(host.verification.version,'fixture 1.0');assert.equal(host.verification.policyRef,'fixture-policy');
  assert.equal((await host.status(f.reference)).status,'ready');
});

test('managed CLI does not inherit parent synthetic API-key variables or Node options',async()=>{
  const {spawnSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url');const f=managedFixture();
  const result=spawnSync(process.execPath,[fileURLToPath(new URL('./managed-cli-env-worker.mjs',import.meta.url)),f.executable,f.homeDirectory,f.workspaceDirectory],
    {env:{PATH:'/usr/bin:/bin',HOME:f.root,ANTHROPIC_API_KEY:'SYNTHETIC_ONLY',GEMINI_API_KEY:'SYNTHETIC_ONLY',GOOGLE_API_KEY:'SYNTHETIC_ONLY',NODE_OPTIONS:'--no-warnings'},encoding:'utf8',timeout:10000});
  assert.equal(result.status,0,result.stderr);assert.deepEqual(JSON.parse(result.stdout),{completed:true});
});
