import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {ManagedCliHost} from '@agent-studio/provider-headless';
import {ClaudeCodeAdapter} from '@agent-studio/provider-claude-code';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {managedFixture} from './managed-cli-helpers.ts';
import {temporary} from './helpers.ts';
const quote=(value:string)=>"'"+value.replaceAll("'","'\\''")+"'";

test('QA-H01 Claude native metadata must affirm loggedIn boolean true before reporting ready',async()=>{
  for(const loggedIn of [undefined,'true',1]){
    const f=managedFixture(),original=readFileSync(f.executable,'utf8');
    const record={authMethod:'claude.ai',email:'qa-synthetic@example.invalid',...(loggedIn===undefined?{}:{loggedIn})};
    const code='const record='+JSON.stringify(record)+';record.configDirectory=process.env.HOME;console.log(JSON.stringify(record));';
    writeFileSync(f.executable,'#!/bin/sh\nif [ "$1" = "auth" ]; then exec '+quote(process.execPath)+' -e '+quote(code)+'; fi\n'+original.slice('#!/bin/sh\n'.length));
    const host=await ManagedCliHost.create({...f.options,sha256:createHash('sha256').update(readFileSync(f.executable)).digest('hex')});
    const status=await host.status(f.reference);assert.equal(status.authenticated,false);assert.equal(status.identityVerified,false);assert.notEqual(status.status,'ready');
  }
});

test('QA-H02 busy native profile is locked before policy preparation or tamper checks',async()=>{
  const f=managedFixture(),first=await f.create(),second=await f.create();
  writeFileSync(join(f.homeDirectory,'fixture-mode'),'hang');
  const process=await first.open(f.reference,'Synthetic managed host prompt',new AbortController().signal);
  try{
    assert.ok(await process.next(AbortSignal.timeout(1000)));
    writeFileSync(join(f.homeDirectory,'.agent-studio-cli','settings.json'),'{}');
    await assert.rejects(second.status(f.reference),/CLI_PROFILE_BUSY/);
  }finally{await process.close();}
  await assert.rejects(second.status(f.reference),/CLI_POLICY_FILE_DENIED/);
});

test('QA-H03 unconfirmed probe cleanup quarantines private root instead of deleting a live descendant workspace',async()=>{
  const f=managedFixture(),location=join(f.root,'synthetic-probe-location.json'),childScript=join(f.root,'synthetic-probe.mjs');
  const escaped='process.send?.("ready");setInterval(()=>{},1000);setTimeout(()=>process.exit(0),6000);';
  writeFileSync(childScript,`import {spawn} from 'node:child_process';import {writeFileSync} from 'node:fs';import {dirname} from 'node:path';
const child=spawn(process.execPath,['-e',${JSON.stringify(escaped)}],{detached:true,stdio:['ignore',1,2,'ipc']});
child.once('message',()=>{writeFileSync(${JSON.stringify(location)},JSON.stringify({root:dirname(process.cwd()),pid:child.pid}));child.disconnect();child.unref();console.log('fixture 1.0');process.exit(0);});`);
  writeFileSync(f.executable,'#!/bin/sh\nexec '+quote(process.execPath)+' '+quote(childScript)+' "$@"\n');
  let snapshot:{root:string;pid:number}|undefined;
  try{
    await assert.rejects(ManagedCliHost.create({...f.options,sha256:createHash('sha256').update(readFileSync(f.executable)).digest('hex')}),/CLI_VERSION_UNVERIFIED|CLI_PROBE_CLEANUP_UNCONFIRMED/);
    snapshot=JSON.parse(readFileSync(location,'utf8')) as {root:string;pid:number};
    assert.ok(snapshot.root.startsWith('/private/tmp/agent-studio-cli-probe-'));
    assert.equal(existsSync(snapshot.root),true,'Unconfirmed live probe root must not be removed');
  }finally{
    if(!snapshot&&existsSync(location))snapshot=JSON.parse(readFileSync(location,'utf8')) as {root:string;pid:number};
    if(snapshot){
      try{process.kill(snapshot.pid,'SIGKILL');}catch{/* own synthetic descendant already exited */}
      const deadline=performance.now()+1000;let alive=true;
      while(alive&&performance.now()<deadline){try{process.kill(snapshot.pid,0);await new Promise(resolve=>setTimeout(resolve,5));}catch{alive=false;}}
      if(!alive&&snapshot.root.startsWith('/private/tmp/agent-studio-cli-probe-'))rmSync(snapshot.root,{recursive:true,force:true});
    }
  }
});

test('QA-H04 adapter and manager cannot confirm cleanup after native status leaves a busy host lock',async()=>{
  const f=managedFixture(),original=readFileSync(f.executable,'utf8');
  const location=join(f.root,'synthetic-status-child.json'),script=join(f.root,'synthetic-status-probe.mjs');
  const childCode='process.send?.("ready");setInterval(()=>{},1000);setTimeout(()=>process.exit(0),6000);';
  writeFileSync(script,`import {spawn} from 'node:child_process';import {writeFileSync} from 'node:fs';
const child=spawn(process.execPath,['-e',${JSON.stringify(childCode)}],{detached:true,stdio:['ignore',1,2,'ipc']});
child.once('message',()=>{writeFileSync(${JSON.stringify(location)},JSON.stringify({pid:child.pid}));child.disconnect();child.unref();console.log(JSON.stringify({configDirectory:process.env.HOME,authMethod:'claude.ai',loggedIn:true,email:'qa-synthetic@example.invalid'}));process.exit(0);});`);
  writeFileSync(f.executable,'#!/bin/sh\nif [ "$1" = "auth" ]; then exec '+quote(process.execPath)+' '+quote(script)+' "$@"; fi\n'+original.slice('#!/bin/sh\n'.length));
  const host=await ManagedCliHost.create({...f.options,sha256:createHash('sha256').update(readFileSync(f.executable)).digest('hex')});
  const adapter=new ClaudeCodeAdapter({host,policy:'verified'});let journal:SQLiteExecutionJournal|undefined;
  try{
    await assert.rejects(adapter.status(f.reference),/CLI_STATUS_FAILED/);
    assert.equal(existsSync(join(f.homeDirectory,'.agent-studio-cli','active.lock')),true);
    assert.equal(await adapter.waitForIdle(f.reference,20),false,'Native host busy/unknown cleanup cannot become adapter idle');
    journal=new SQLiteExecutionJournal(temporary('agent-studio-qa-managed-status-'),{requireBindings:true});
    const providers=new ProviderRegistry();providers.register({id:'claude-code',state:'enabled',policy:'verified',reason:'Synthetic executable and status only',adapter});
    const manager=new AccountManager(journal,providers);
    const account=journal.registry.createAccount({name:'QA native status fixture',providerId:'claude-code',profileId:f.reference.id});
    await assert.rejects(manager.refreshAccount(account.id),/ACCOUNT_SYNC_FAILED/);
    assert.equal(journal.registry.pendingAccountOperations().length,0);
    const shutdown=await manager.shutdown(20);
    assert.equal(shutdown.pendingLocalOperations,0);assert.equal(shutdown.providerCleanupConfirmed,false);assert.equal(shutdown.canCloseJournal,false);
  }finally{
    if(existsSync(location)){
      const {pid}=JSON.parse(readFileSync(location,'utf8')) as {pid:number};
      try{process.kill(pid,'SIGKILL');}catch{/* own synthetic descendant already exited */}
    }
    // Status callbacks have settled and this synthetic descendant never receives
    // the fixture DB path. Cleanup of this test-owned connection does not turn
    // the retained host lock or a false production shutdown report into success.
    journal?.close();
  }
});

test('QA-H05 failed account sync still contributes native cleanup attestation to manager shutdown',async()=>{
  const adapter=new ClaudeCodeAdapter({policy:'verified',host:{
    async open(){throw Error('UNUSED');},async status(){throw Error('SYNTHETIC_STATUS_FAILURE');},async waitForIdle(){return false;}
  }});
  const providers=new ProviderRegistry();providers.register({id:'claude-code',state:'enabled',policy:'verified',reason:'Synthetic no-resource host only',adapter});
  const journal=new SQLiteExecutionJournal(temporary('agent-studio-qa-status-idle-'),{requireBindings:true});
  try{
    const manager=new AccountManager(journal,providers),account=journal.registry.createAccount({name:'QA status fixture',providerId:'claude-code',profileId:'qa-idle-profile'});
    await assert.rejects(manager.refreshAccount(account.id),/ACCOUNT_SYNC_FAILED/);
    const result=await manager.shutdown(20);
    assert.equal(result.pendingAccountOperations,0);assert.equal(result.pendingLocalOperations,0);
    assert.equal(result.providerCleanupConfirmed,false);assert.equal(result.canCloseJournal,false);
  }finally{
    // This mock owns no actual process or pending callback; closing this disposable
    // fixture DB does not imply closing a real journal is allowed on a false report.
    journal.close();
  }
});
