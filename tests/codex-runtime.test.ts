import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {createCodexRuntime} from '@agent-studio/runtime';
import type {AgentEvent} from '@agent-studio/provider-sdk';
import {codexRuntime,codexInput} from './codex-runtime-helpers.ts';
import {collect} from './helpers.ts';

test('Codex/core/journal commits each event before delivery and persists only audit metadata across reopen',async()=>{
  const f=codexRuntime({'fixture-codex-a':'tool'}),run=codexInput(),observer=new SQLiteExecutionJournal(f.directory);
  const seen:AgentEvent[]=[];
  try{
    for await(const event of f.service.execute(run)){
      seen.push(event);
      assert.equal(observer.get(run.executionId)?.lastSequence,event.sequence);
      assert.equal(observer.events(run.executionId).at(-1)?.type,event.type);
      assert.equal(observer.get(run.executionId)?.state,event.type==='completed'?'completed':'running');
    }
    assert.deepEqual(seen.map(e=>e.type),['started','tool_request','tool_result','message','completed']);
    assert.equal(f.counts.opened,1);assert.equal(f.counts.closed,1);
  }finally{observer.close();await f.cleanup();}
  const reopened=new SQLiteExecutionJournal(f.directory);
  try{
    const record=reopened.get(run.executionId)!;
    assert.equal(record.state,'completed');assert.equal(record.lastSequence,5);
    for(const key of ['agentId','bindingId','accountId','providerId','projectId','taskId'] as const)assert.equal(record[key],run[key]);
    assert.equal(record.capabilities.sandbox,null);
    const serialized=JSON.stringify([record,reopened.events(run.executionId)]);
    for(const marker of ['FIXTURE_OUTPUT','SYNTHETIC_PRIVATE','fixture@example.invalid','fixture-thread'])assert.equal(serialized.includes(marker),false);
  }finally{reopened.close();}
  for(const name of readdirSync(f.directory))if(name.startsWith('execution.sqlite')){
    const bytes=readFileSync(join(f.directory,name));
    for(const marker of ['FIXTURE_OUTPUT','SYNTHETIC_PRIVATE','fixture@example.invalid'])assert.equal(bytes.includes(Buffer.from(marker)),false);
  }
});

for(const [mode,seconds] of [['quota',3600],['quota-zero',0],['quota-unknown',null]] as const)
test('Codex/core/journal persists quota '+String(seconds)+' and blocks fresh run/account after restart without launching',async()=>{
  const f=codexRuntime({'fixture-codex-a':mode}),run=codexInput();
  try{
    const events=await collect(f.service.execute(run));assert.deepEqual(events.map(e=>e.type),['started','error']);
    assert.equal(f.journal.get(run.executionId)?.state,'paused_quota');
    assert.equal(f.journal.get(run.executionId)?.retryAfterSeconds,seconds);
    assert.equal(f.journal.events(run.executionId).at(-1)?.code,'RATE_LIMIT');
    await f.drained();assert.equal(f.counts.opened,1);
    assert.equal(f.calls.filter(c=>c.method==='turn/start').length,1);
  }finally{await f.cleanup();}
  const next=codexRuntime({'fixture-codex-a':'complete','fixture-codex-b':'complete'},f.directory);
  try{
    for(const overrides of [{},{accountId:'fixture-account-b',bindingId:'fixture-binding-b',profile:{id:'fixture-codex-b',providerId:'codex'}}]){
      const retry=codexInput({taskId:run.taskId,...overrides});
      await assert.rejects(collect(next.service.execute(retry)),/TASK_PAUSED_QUOTA/);
      assert.equal(next.journal.get(retry.executionId),undefined);
    }
    assert.equal(next.counts.opened,0);assert.deepEqual(next.calls,[]);
    assert.equal(next.journal.get(run.executionId)?.accountId,run.accountId);
    assert.equal(next.journal.events(run.executionId).length,2);
  }finally{await next.cleanup();}
});

test('Codex/core/journal selected cancel persists once, interrupts observed turn and leaves peer completed',{timeout:5000},async()=>{
  const f=codexRuntime({'fixture-codex-a':'cancel','fixture-codex-b':'complete'}),a=codexInput(),b=codexInput({profile:{id:'fixture-codex-b',providerId:'codex'}});
  try{
    const iterator=f.service.execute(a);await iterator.next();assert.equal((await iterator.next()).value?.type,'message');
    const peer=collect(f.service.execute(b));
    assert.equal(f.service.cancel(a.executionId),true);assert.equal(f.service.cancel('missing'),false);
    const rest:AgentEvent[]=[];for await(const event of iterator)rest.push(event);
    assert.equal(rest.length,1);assert.equal(rest[0]?.type,'error');
    assert.equal(f.journal.get(a.executionId)?.state,'cancelled');
    assert.equal(f.journal.events(a.executionId).filter(e=>e.type==='error').length,1);
    assert.equal((await peer).at(-1)?.type,'completed');
    await f.drained();assert.equal(f.counts.closed,2);
    assert.equal(f.calls.filter(c=>c.profileId===a.profile.id&&c.method==='turn/interrupt').length,1);
    assert.equal(f.calls.filter(c=>c.profileId===b.profile.id&&c.method==='turn/interrupt').length,0);
    assert.equal(f.service.cancel(a.executionId),false);
    const later=codexInput({taskId:a.taskId});
    const stream=f.service.execute(later);await stream.next();assert.equal((await stream.next()).value?.type,'message');
    f.service.cancel(later.executionId);await collect(stream);await f.drained();
    assert.equal(f.journal.get(later.executionId)?.epoch,2);
  }finally{await f.cleanup();}
  const reopened=new SQLiteExecutionJournal(f.directory);try{
    assert.equal(reopened.get(a.executionId)?.state,'cancelled');assert.equal(reopened.get(b.executionId)?.state,'completed');
  }finally{reopened.close();}
});

test('Codex/core/journal caller abort and consumer return persist cancellation and release process admission',async()=>{
  for(const mode of ['abort','return'] as const){
    const f=codexRuntime({'fixture-codex-a':'cancel'}),controller=new AbortController(),run=codexInput({signal:controller.signal});
    try{
      const stream=f.service.execute(run);await stream.next();await stream.next();
      if(mode==='abort'){controller.abort('SYNTHETIC_PRIVATE_REASON');await collect(stream);}else await stream.return(undefined);
      assert.equal(f.journal.get(run.executionId)?.state,'cancelled');await f.drained();
      assert.equal(JSON.stringify(f.journal.events(run.executionId)).includes('SYNTHETIC_PRIVATE_REASON'),false);
      assert.equal(f.counts.closed,1);
    }finally{await f.cleanup();}
  }
});

test('Codex/core/journal deadline during a pending turn produces one durable failure and closes process',async()=>{
  const f=codexRuntime({'fixture-codex-a':'cancel'}),run=codexInput({timeoutMs:300});
  try{
    const events=await collect(f.service.execute(run));assert.ok(events.some(e=>e.type==='message'));
    const last=events.at(-1);assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'DEADLINE_EXCEEDED');
    assert.equal(f.journal.get(run.executionId)?.state,'failed');await f.drained();
    assert.equal(f.journal.events(run.executionId).filter(e=>e.type==='error').length,1);
  }finally{await f.cleanup();}
});

for(const [mode,state] of [['signed-out','paused_auth'],['failed','failed'],['bad-policy','failed']] as const)
test('Codex/core/journal '+mode+' persists sanitized terminal state without login or fallback',async()=>{
  const f=codexRuntime({'fixture-codex-a':mode}),run=codexInput();
  try{
    await collect(f.service.execute(run));assert.equal(f.journal.get(run.executionId)?.state,state);await f.drained();
    assert.equal(f.calls.some(c=>c.method==='account/login/start'),false);
    assert.equal(JSON.stringify(f.journal.events(run.executionId)).includes('SYNTHETIC_PRIVATE'),false);
    assert.equal(f.counts.opened,1);
    if(mode==='bad-policy')assert.equal(f.calls.some(c=>c.method==='turn/start'),false);
  }finally{await f.cleanup();}
});

test('explicit Codex composition requires trusted policy and still blocks untrusted workload before journal/process',async()=>{
  const f=codexRuntime(),run=codexInput({trust:'untrusted',externalSandboxVerified:true});
  try{
    assert.throws(()=>createCodexRuntime({journal:f.journal,adapter:{factory:f.factory},policy:{status:'verified',reason:''}}),/CODEX_POLICY_VERIFICATION_REQUIRED/);
    await assert.rejects(collect(f.service.execute(run)),/SANDBOX_REQUIRED/);
    assert.equal(f.journal.get(run.executionId),undefined);assert.equal(f.counts.opened,0);
  }finally{await f.cleanup();}
});
