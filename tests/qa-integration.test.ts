import test from 'node:test';
import assert from 'node:assert/strict';
import {codexRuntime,codexInput} from './codex-runtime-helpers.ts';
import {collect} from './helpers.ts';
import type {Lease} from '@agent-studio/agent-core';

test('QA-I01 duplicate active task is rejected before factory launch and original run still completes',async()=>{
  const f=codexRuntime({'fixture-codex-a':'complete','fixture-codex-b':'complete'}),first=codexInput();
  try{
    const original=f.service.execute(first);assert.equal((await original.next()).value?.type,'started');
    const duplicate=codexInput({taskId:first.taskId,profile:{id:'fixture-codex-b',providerId:'codex'},accountId:'other-fixture-account'});
    await assert.rejects(collect(f.service.execute(duplicate)),/TASK_ALREADY_RUNNING/);
    assert.equal(f.counts.opened,0);assert.equal(f.journal.get(duplicate.executionId),undefined);
    assert.equal((await collect(original)).at(-1)?.type,'completed');await f.drained();
    assert.equal(f.counts.opened,1);assert.equal(f.counts.closed,1);
    assert.equal(f.journal.get(first.executionId)?.state,'completed');
  }finally{await f.cleanup();}
});

test('QA-I02 end-to-end terminal quota append is idempotent and conflicting replay cannot change pause',async()=>{
  const f=codexRuntime({'fixture-codex-a':'quota'}),run=codexInput();
  try{
    await collect(f.service.execute(run));await f.drained();
    const record=f.journal.get(run.executionId)!;
    const lease:Lease={executionId:record.executionId,taskId:record.taskId,epoch:record.epoch};
    const event=f.journal.events(run.executionId).at(-1)!;
    f.journal.append(lease,event,'paused_quota',3600);
    assert.equal(f.journal.events(run.executionId).length,2);
    assert.throws(()=>f.journal.append(lease,{...event,retryAfterSeconds:3601},'paused_quota',3601),/EVENT_IDEMPOTENCY_CONFLICT/);
    assert.equal(f.journal.get(run.executionId)?.state,'paused_quota');
    assert.equal(f.journal.get(run.executionId)?.retryAfterSeconds,3600);
    assert.equal(f.counts.opened,1);
  }finally{await f.cleanup();}
});

test('QA-I03 consumer return after committed started cancels without ever opening a provider process',async()=>{
  const f=codexRuntime(),run=codexInput();
  try{
    const stream=f.service.execute(run);assert.equal((await stream.next()).value?.type,'started');
    assert.equal(f.journal.get(run.executionId)?.lastSequence,1);
    await stream.return(undefined);await f.drained();
    assert.equal(f.journal.get(run.executionId)?.state,'cancelled');
    assert.deepEqual(f.journal.events(run.executionId).map(event=>event.type),['started','error']);
    assert.equal(f.counts.opened,0);assert.equal(f.counts.closed,0);
    const next=codexInput({taskId:run.taskId});assert.equal((await collect(f.service.execute(next))).at(-1)?.type,'completed');
    await f.drained();assert.equal(f.journal.get(next.executionId)?.epoch,2);
  }finally{await f.cleanup();}
});

test('QA-I04 pre-aborted execution never creates a journal record, provider process or lingering admission',async()=>{
  const f=codexRuntime(),controller=new AbortController();controller.abort('SYNTHETIC_PRIVATE_REASON');
  const run=codexInput({signal:controller.signal});
  try{
    await assert.rejects(collect(f.service.execute(run)),/EXECUTION_SETUP_CANCELLED/);
    assert.equal(f.journal.get(run.executionId),undefined);assert.deepEqual(f.calls,[]);assert.equal(f.counts.opened,0);
    assert.equal(f.service.cancel(run.executionId),false);
    const retry={...run,signal:new AbortController().signal};assert.equal((await collect(f.service.execute(retry))).at(-1)?.type,'completed');
    await f.drained();
  }finally{await f.cleanup();}
});

test('QA-I05 deadline during initialize closes pending transport and persists one failure without turn start',async()=>{
  const f=codexRuntime({'fixture-codex-a':'hang'}),run=codexInput({timeoutMs:100});
  try{
    const events=await collect(f.service.execute(run));
    const last=events.at(-1);assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'DEADLINE_EXCEEDED');
    assert.equal(f.journal.get(run.executionId)?.state,'failed');
    assert.equal(f.journal.events(run.executionId).filter(event=>event.type==='error').length,1);
    assert.equal(f.calls.some(call=>call.method==='turn/start'),false);
    await f.drained();assert.equal(f.counts.opened,1);assert.equal(f.counts.closed,1);
  }finally{await f.cleanup();}
});

test('QA-I06 malformed stdio protocol becomes one sanitized durable terminal error without login or retry',async()=>{
  const f=codexRuntime({'fixture-codex-a':'invalid-json'}),run=codexInput();
  try{
    const events=await collect(f.service.execute(run));const last=events.at(-1);
    assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'PROVIDER_ERROR');
    assert.equal(f.journal.get(run.executionId)?.state,'failed');
    assert.deepEqual(f.journal.events(run.executionId).map(event=>event.type),['started','error']);
    assert.equal(f.calls.some(call=>call.method==='account/login/start'),false);
    assert.equal(f.calls.some(call=>call.method==='turn/start'),false);
    assert.equal(JSON.stringify(f.journal.events(run.executionId)).includes('NOT_JSON'),false);
    await f.drained();assert.equal(f.counts.opened,1);assert.equal(f.counts.closed,1);
  }finally{await f.cleanup();}
});
