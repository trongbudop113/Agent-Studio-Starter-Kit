import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,symlinkSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {FakeProvider} from '@agent-studio/provider-fake';
import type {AuditEvent} from '@agent-studio/provider-sdk';
import type {ExecutionContext} from '@agent-studio/agent-core';
import {temporary,input} from './helpers.ts';
const capabilities=new FakeProvider().capabilities();
function context():ExecutionContext{
  const i=input();return {executionId:i.executionId,taskId:i.taskId,projectId:i.projectId,agentId:i.agentId,
    bindingId:i.bindingId,accountId:i.accountId,providerId:i.providerId};
}
function event(c:ExecutionContext,sequence=1):AuditEvent{return {executionId:c.executionId,sequence,timestamp:'2026-11-28T00:00:00.000Z',type:'started'};}

test('two connections serialize task admission, reject duplicate IDs and prohibit cross-project reuse',()=>{
  const directory=temporary(),a=new SQLiteExecutionJournal(directory),b=new SQLiteExecutionJournal(directory),c=context();
  try{
    a.begin(c,capabilities,1000);
    assert.throws(()=>b.begin({...c,executionId:'fixture-other-run'},capabilities,1000),/TASK_ALREADY_RUNNING/);
    assert.throws(()=>b.begin(c,capabilities,1000),/EXECUTION_ID_ALREADY_USED/);
    assert.throws(()=>b.begin({...c,executionId:'fixture-other-project',projectId:'another-project'},capabilities,1000),/TASK_PROJECT_MISMATCH/);
    assert.equal(b.recoverInterrupted(),0);
  }finally{a.close();b.close();}
});
test('append is ordered/idempotent, rejects conflicting duplicate and commits event/state atomically',()=>{
  const journal=new SQLiteExecutionJournal(temporary()),c=context();try{
    const lease=journal.begin(c,capabilities,1000),started=event(c);
    assert.throws(()=>journal.append(lease,{...started,sequence:2},'running',null),/SEQUENCE_MISMATCH/);
    assert.equal(journal.events(c.executionId).length,0);assert.equal(journal.get(c.executionId)?.lastSequence,0);
    journal.append(lease,started,'running',null);journal.append(lease,started,'running',null);
    assert.equal(journal.events(c.executionId).length,1);
    assert.throws(()=>journal.append(lease,{...started,timestamp:'2026-11-28T00:00:01.000Z'},'running',null),/IDEMPOTENCY_CONFLICT/);
    const done={...started,sequence:2,type:'completed'} as const;
    assert.throws(()=>journal.append(lease,done,'running',null),/STATE_MISMATCH/);
    assert.equal(journal.get(c.executionId)?.state,'running');assert.equal(journal.events(c.executionId).length,1);
    journal.append(lease,done,'completed',null);journal.append(lease,done,'completed',null);
    assert.equal(journal.events(c.executionId).length,2);assert.equal(journal.get(c.executionId)?.state,'completed');
    assert.throws(()=>journal.append(lease,{...started,sequence:3},'running',null),/STALE_EXECUTION_LEASE/);
  }finally{journal.close();}
});
test('journal drops arbitrary text/args/diagnostics even through its direct public append boundary',()=>{
  const journal=new SQLiteExecutionJournal(temporary()),c=context();try{
    const lease=journal.begin(c,capabilities,1000);
    const payload={...event(c),type:'message',text:'SYNTHETIC_PRIVATE',nested:{credential:'SYNTHETIC_PRIVATE'}} as AuditEvent;
    journal.append(lease,payload,'running',null);
    assert.equal(JSON.stringify(journal.events(c.executionId)).includes('SYNTHETIC_PRIVATE'),false);
    assert.throws(()=>journal.append(lease,{...event(c),sequence:2,type:'error',code:{sensitive:'SYNTHETIC_PRIVATE'}} as unknown as AuditEvent,'failed',null),/INVALID_EVENT/);
    assert.equal(journal.events(c.executionId).length,1);
  }finally{journal.close();}
});
test('recovery only fences expired leases, preserves history and never automatically replays provider work',()=>{
  let now=1000;const journal=new SQLiteExecutionJournal(temporary(),{clock:()=>now}),c=context();try{
    const old=journal.begin(c,capabilities,100),started=event(c);journal.append(old,started,'running',null);
    assert.equal(journal.recoverInterrupted(),0);now=1100;assert.equal(journal.recoverInterrupted(),1);
    assert.equal(journal.get(c.executionId)?.state,'interrupted');assert.equal(journal.events(c.executionId).length,1);
    assert.throws(()=>journal.append(old,started,'running',null),/STALE_EXECUTION_LEASE/);
    const next={...c,executionId:'fixture-after-recovery',bindingId:'fixture-binding-b',accountId:'fixture-account-b'};
    const fresh=journal.begin(next,capabilities,1000);assert.ok(fresh.epoch>old.epoch);
    assert.equal(journal.get(next.executionId)?.agentId,c.agentId);assert.equal(journal.get(c.executionId)?.bindingId,c.bindingId);
  }finally{journal.close();}
});
test('direct takeover after expiry fences old epoch without losing last committed events',()=>{
  let now=10;const journal=new SQLiteExecutionJournal(temporary(),{clock:()=>now}),c=context();try{
    const old=journal.begin(c,capabilities,10);journal.append(old,event(c),'running',null);now=21;
    const next={...c,executionId:'fixture-takeover'};journal.begin(next,capabilities,100);
    assert.equal(journal.get(c.executionId)?.state,'interrupted');assert.equal(journal.events(c.executionId).length,1);
    assert.throws(()=>journal.append(old,{...event(c),sequence:2},'running',null),/STALE_EXECUTION_LEASE/);
  }finally{journal.close();}
});
test('disk journal survives worker SIGKILL and fences expired execution on restart',{timeout:10000},async()=>{
  const root=temporary(),directory=join(root,'journal'),path=join(root,'fixture.json'),c=context();writeFileSync(path,JSON.stringify(c));
  const child=spawn(process.execPath,[fileURLToPath(new URL('./journal-crash-worker.mjs',import.meta.url)),directory,path],
    {stdio:['ignore','pipe','pipe'],env:{PATH:process.env['PATH']??'/usr/bin:/bin',HOME:root}});
  const exit=once(child,'exit');let output='',errors='';child.stderr.on('data',data=>errors+=String(data));
  try{
    await new Promise<void>((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('WORKER_TIMEOUT:'+errors)),5000);
      child.stdout.on('data',data=>{output+=String(data);if(output.includes('COMMITTED_READY')){clearTimeout(timer);resolve();}});
      child.once('error',error=>{clearTimeout(timer);reject(error);});
      child.once('exit',()=>{if(!output.includes('COMMITTED_READY')){clearTimeout(timer);reject(new Error('WORKER_EARLY_EXIT:'+errors));}});
    });
    child.kill('SIGKILL');assert.equal((await exit)[1],'SIGKILL');
    const reopened=new SQLiteExecutionJournal(directory,{clock:()=>2000});try{
      assert.equal(reopened.get(c.executionId)?.lastSequence,1);assert.equal(reopened.events(c.executionId).length,1);
      assert.equal(reopened.recoverInterrupted(),1);assert.equal(reopened.get(c.executionId)?.state,'interrupted');
    }finally{reopened.close();}
  }finally{if(child.exitCode===null&&!child.signalCode)child.kill('SIGKILL');}
});
test('journal rejects symlink databases and shared-permission directories without opening a target',()=>{
  const root=temporary(),outside=join(root,'outside-marker');writeFileSync(outside,'SYNTHETIC_UNTOUCHED');
  const linked=join(root,'linked');mkdirSync(linked,{mode:0o700});symlinkSync(outside,join(linked,'execution.sqlite'));
  assert.throws(()=>new SQLiteExecutionJournal(linked),/JOURNAL_FILE_DENIED/);assert.equal(readFileSync(outside,'utf8'),'SYNTHETIC_UNTOUCHED');
  const shared=join(root,'shared');mkdirSync(shared,{mode:0o755});assert.throws(()=>new SQLiteExecutionJournal(shared),/JOURNAL_DIRECTORY_DENIED/);
  const target=join(root,'outside-directory');mkdirSync(target,{mode:0o700});
  const alias=join(root,'parent-alias');symlinkSync(target,alias);
  assert.throws(()=>new SQLiteExecutionJournal(join(alias,'must-not-be-created')),/JOURNAL_DIRECTORY_DENIED/);
  assert.equal(existsSync(join(target,'must-not-be-created')),false);
});
