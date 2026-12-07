import test from 'node:test';
import assert from 'node:assert/strict';
import {FakeProvider} from '@agent-studio/provider-fake';
import type {ProviderAdapter,ExecutionRequest,AgentEvent,Capabilities} from '@agent-studio/provider-sdk';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {setup,input,profile,collect} from './helpers.ts';

test('successful execution persists before delivery, reopens with stable agent and binding, omits message text',async()=>{
  const f=await setup();const request=input();
  try{
    const events=await collect(f.service.execute(request));assert.deepEqual(events.map(e=>e.type),['started','message','completed']);
    assert.equal(f.journal.get(request.executionId)?.state,'completed');
    assert.equal(JSON.stringify(f.journal.events(request.executionId)).includes('FAKE_OUTPUT'),false);
  }finally{f.journal.close();}
  const reopened=new SQLiteExecutionJournal(f.directory);try{
    const record=reopened.get(request.executionId)!;assert.equal(record.agentId,request.agentId);assert.equal(record.bindingId,request.bindingId);
    assert.equal(record.lastSequence,3);assert.equal(reopened.events(request.executionId).length,3);
  }finally{reopened.close();}
});
test('quota pause honors retry-after including zero/unknown; account and provider never rotate',async()=>{
  for(const seconds of [3600,0,null]){
    const f=await setup({scenario:'quota',retryAfterSeconds:seconds}),request=input();
    try{const events=await collect(f.service.execute(request));const record=f.journal.get(request.executionId)!;
      assert.equal(record.state,'paused_quota');assert.equal(record.retryAfterSeconds,seconds);
      assert.equal(record.accountId,request.accountId);assert.equal(record.providerId,request.providerId);assert.equal(events.length,2);
      assert.equal(f.journal.events(request.executionId).at(-1)?.code,'RATE_LIMIT');
    }finally{f.journal.close();}
  }
});
for(const [scenario,code,state] of [
  ['error','PROVIDER_ERROR','failed'],['throw','PROVIDER_ERROR','failed'],['malformed','INVALID_EVENT','failed'],['abrupt','STREAM_CLOSED','failed']
] as const)test('failure path '+scenario+' persists explicit terminal state without raw diagnostics',async()=>{
  const f=await setup({scenario}),request=input();try{
    const events=await collect(f.service.execute(request)),last=events.at(-1);
    assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,code);
    assert.equal(f.journal.get(request.executionId)?.state,state);
    assert.equal(JSON.stringify([events,f.journal.events(request.executionId)]).includes('SYNTHETIC_PRIVATE'),false);
  }finally{f.journal.close();}
});
test('missing auth pauses instead of opening login or retrying',async()=>{
  const f=await setup(),request=input({profile:{...profile,id:'not-authenticated'}});try{
    await collect(f.service.execute(request));assert.equal(f.journal.get(request.executionId)?.state,'paused_auth');
    assert.equal((await f.adapter.status(request.profile)).authenticated,false);
  }finally{f.journal.close();}
});
test('quota terminal cannot be overwritten by later completed from a buggy provider',async()=>{
  const adapter=new FakeProvider();adapter.execute=async function*(request){
    const base={executionId:request.executionId,timestamp:new Date().toISOString()};
    yield {...base,sequence:1,type:'started'};yield {...base,sequence:2,type:'error',code:'RATE_LIMIT',retryAfterSeconds:90};
    yield {...base,sequence:3,type:'completed'};
  };
  const f=await setup({},adapter),request=input();try{
    const events=await collect(f.service.execute(request));assert.equal(events.length,2);assert.equal(f.journal.get(request.executionId)?.state,'paused_quota');
  }finally{f.journal.close();}
});
test('untrusted workloads require verified external enforcement and adapter sandbox capability',async()=>{
  const f=await setup();try{
    for(const externalSandboxVerified of [false,true]){
      const request=input({trust:'untrusted',externalSandboxVerified});
      await assert.rejects(collect(f.service.execute(request)),/SANDBOX_REQUIRED/);assert.equal(f.journal.get(request.executionId),undefined);
    }
  }finally{f.journal.close();}
});
test('cancellation is run-scoped and does not affect concurrent peer or stable agent identity',async()=>{
  const f=await setup({delayMs:10}),a=input(),b=input();try{
    const iterator=f.service.execute(a);assert.equal((await iterator.next()).value?.type,'started');
    const peer=collect(f.service.execute(b));assert.equal(f.service.cancel(a.executionId),true);assert.equal(f.service.cancel('unknown'),false);
    const rest:AgentEvent[]=[];for await(const e of iterator)rest.push(e);
    assert.equal(rest.at(-1)?.type,'error');assert.equal(f.journal.get(a.executionId)?.state,'cancelled');
    assert.equal((await peer).at(-1)?.type,'completed');assert.equal(f.journal.get(b.executionId)?.agentId,a.agentId);
    assert.equal(f.service.cancel(a.executionId),false);
  }finally{f.journal.close();}
});
test('consumer early return records cancellation durably and releases task lease',async()=>{
  const f=await setup({delayMs:100}),request=input();try{
    for await(const event of f.service.execute(request)){assert.equal(event.type,'started');break;}
    assert.equal(f.journal.get(request.executionId)?.state,'cancelled');
    assert.equal(f.journal.events(request.executionId).at(-1)?.code,'CANCELLED');
    const next=input({taskId:request.taskId,agentId:request.agentId});await collect(f.service.execute(next));
    assert.equal(f.journal.get(next.executionId)?.state,'completed');
  }finally{f.journal.close();}
});
test('deadline stops cooperative and non-cooperative streams and cancel methods without hanging core',{timeout:1500},async()=>{
  for(const cooperative of [true,false]){
    const adapter:ProviderAdapter=new FakeProvider({scenario:'hang'});
    if(!cooperative){adapter.execute=(request:ExecutionRequest)=>{
      let first=true;return {[Symbol.asyncIterator](){return {next(){if(first){first=false;return Promise.resolve({done:false as const,value:{executionId:request.executionId,sequence:1,timestamp:new Date().toISOString(),type:'started' as const}});}return new Promise<IteratorResult<AgentEvent>>(()=>{});},return(){return new Promise<IteratorResult<AgentEvent>>(()=>{});}};}};
    };adapter.cancel=()=>new Promise(()=>{});}
    const f=await setup({},adapter),request=input({timeoutMs:25});try{
      const events=await collect(f.service.execute(request)),last=events.at(-1);
      assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'DEADLINE_EXCEEDED');
      assert.equal(f.journal.get(request.executionId)?.state,'failed');assert.equal(f.service.cancel(request.executionId),false);
    }finally{f.journal.close();}
  }
});
test('hanging capabilities are bounded before journal execution creation',{timeout:1000},async()=>{
  const adapter:ProviderAdapter=new FakeProvider();adapter.capabilities=()=>new Promise<Capabilities>(()=>{});
  const f=await setup({},adapter),request=input({timeoutMs:20});try{
    await assert.rejects(collect(f.service.execute(request)),/EXECUTION_SETUP_DEADLINE/);
    assert.equal(f.journal.get(request.executionId),undefined);assert.equal(f.service.cancel(request.executionId),false);
  }finally{f.journal.close();}
});
test('synchronous provider execute exception is sanitized and terminally recorded',async()=>{
  const adapter=new FakeProvider();adapter.execute=()=>{throw new Error('SYNTHETIC_PRIVATE_EXECUTE');};
  const f=await setup({},adapter),request=input();try{
    const result=await collect(f.service.execute(request));assert.equal(result.length,1);assert.equal(result[0]?.type,'error');
    assert.equal(JSON.stringify(result).includes('SYNTHETIC_PRIVATE'),false);assert.equal(f.journal.get(request.executionId)?.state,'failed');
  }finally{f.journal.close();}
});
test('persisted quota pause cannot be bypassed by new execution, binding or account',async()=>{
  const f=await setup({scenario:'quota',retryAfterSeconds:3600}),request=input();try{
    await collect(f.service.execute(request));
    for(const overrides of [{},{bindingId:'fixture-binding-b',accountId:'fixture-account-b'}]){
      const next=input({taskId:request.taskId,...overrides});
      await assert.rejects(collect(f.service.execute(next)),/TASK_PAUSED_QUOTA/);
      assert.equal(f.journal.get(next.executionId),undefined);
    }
    assert.equal(f.journal.get(request.executionId)?.accountId,request.accountId);
    assert.equal(f.journal.events(request.executionId).length,2);
  }finally{f.journal.close();}
});
test('cancel invokes provider cancel promptly even while consumer is paused after a yield',async()=>{
  const adapter=new FakeProvider({delayMs:100});let calls=0;
  const originalCancel=adapter.cancel.bind(adapter);adapter.cancel=async id=>{calls++;return originalCancel(id);};
  const f=await setup({},adapter),request=input();try{
    const iterator=f.service.execute(request);await iterator.next();
    assert.equal(f.service.cancel(request.executionId),true);assert.equal(calls,1);
    await iterator.return(undefined);assert.equal(f.journal.get(request.executionId)?.state,'cancelled');assert.equal(calls,1);
  }finally{f.journal.close();}
});
test('caller mutation during asynchronous capability lookup cannot change the pinned binding or cleanup key',async()=>{
  const fake=new FakeProvider();let release!:()=>void;
  const waiting=new Promise<void>(resolve=>release=resolve),caps=fake.capabilities();
  const adapter:ProviderAdapter=fake;adapter.capabilities=async()=>{await waiting;return caps;};
  const f=await setup({},adapter),request=input();
  const original={executionId:request.executionId,accountId:request.accountId,profileId:request.profile.id};
  try{
    const result=collect(f.service.execute(request));
    (request as {executionId:string}).executionId='mutated-execution';
    (request as {accountId:string}).accountId='mutated-account';
    (request.profile as {id:string}).id='mutated-profile';release();
    const events=await result;assert.equal(events.at(-1)?.type,'completed');
    assert.equal(f.journal.get(original.executionId)?.accountId,original.accountId);
    assert.equal(f.journal.get('mutated-execution'),undefined);assert.equal(f.service.cancel(original.executionId),false);
  }finally{release();(request.profile as {id:string}).id=original.profileId;f.journal.close();}
});
test('monotonic deadline catches blocking provider work even before a timer callback can fire',{timeout:1000},async()=>{
  const adapter:ProviderAdapter=new FakeProvider();adapter.execute=async function*(request){
    const end=performance.now()+40;while(performance.now()<end){/* simulate a non-cooperative in-process adapter */}
    yield {executionId:request.executionId,sequence:1,timestamp:new Date().toISOString(),type:'started'};
    yield {executionId:request.executionId,sequence:2,timestamp:new Date().toISOString(),type:'completed'};
  };
  const f=await setup({},adapter),request=input({timeoutMs:10});try{
    const events=await collect(f.service.execute(request)),last=events.at(-1);
    assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'DEADLINE_EXCEEDED');
    assert.equal(f.journal.get(request.executionId)?.state,'failed');
  }finally{f.journal.close();}
});
test('caller AbortSignal cancels the stream without persisting or returning its arbitrary reason',async()=>{
  const f=await setup({delayMs:100}),controller=new AbortController(),request=input({signal:controller.signal});try{
    const iterator=f.service.execute(request);await iterator.next();controller.abort('SYNTHETIC_PRIVATE_REASON');
    const events:AgentEvent[]=[];for await(const event of iterator)events.push(event);
    assert.equal(f.journal.get(request.executionId)?.state,'cancelled');
    assert.equal(JSON.stringify([events,f.journal.events(request.executionId)]).includes('SYNTHETIC_PRIVATE_REASON'),false);
  }finally{f.journal.close();}
});
test('pre-aborted requests and invalid signals cannot leak active-run state or create journal executions',async()=>{
  const f=await setup(),controller=new AbortController();controller.abort();
  const request=input({signal:controller.signal});try{
    await assert.rejects(collect(f.service.execute(request)),/EXECUTION_SETUP_CANCELLED/);
    assert.equal(f.journal.get(request.executionId),undefined);assert.equal(f.service.cancel(request.executionId),false);
    const invalid=input({signal:{} as AbortSignal});
    await assert.rejects(collect(f.service.execute(invalid)),/INVALID_ABORT_SIGNAL/);assert.equal(f.service.cancel(invalid.executionId),false);
    const retry={...invalid,signal:new AbortController().signal};
    assert.equal((await collect(f.service.execute(retry))).at(-1)?.type,'completed');
  }finally{f.journal.close();}
});
