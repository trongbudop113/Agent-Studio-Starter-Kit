import test from 'node:test';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {FakeProvider} from '@agent-studio/provider-fake';
import type {Capabilities,ProviderAdapter,AgentEvent} from '@agent-studio/provider-sdk';
import {input,temporary,setup,collect} from './helpers.ts';

test('QA-F01 direct journal admission strips non-capability diagnostic fields before persistence',()=>{
  const journal=new SQLiteExecutionJournal(temporary('agent-studio-qa-capabilities-'));
  const request=input();
  try{
    const capabilities={...new FakeProvider().capabilities(),rawDiagnostics:'SYNTHETIC_PRIVATE_CAPABILITY'};
    journal.begin(request,capabilities,1000);
    assert.equal(JSON.stringify(journal.get(request.executionId)).includes('SYNTHETIC_PRIVATE_CAPABILITY'),false);
  }finally{journal.close();}
});

test('QA-F02 malformed runtime capabilities cannot commit an unreadable journal record',()=>{
  for(const capabilities of [{},{...new FakeProvider().capabilities(),authModes:'fake'},
    {...new FakeProvider().capabilities(),streaming:'yes'}]){
    const journal=new SQLiteExecutionJournal(temporary('agent-studio-qa-malformed-capabilities-'));
    const request=input();
    try{
      assert.throws(()=>journal.begin(request,capabilities as unknown as Capabilities,1000));
      assert.equal(journal.get(request.executionId),undefined);
    }finally{journal.close();}
  }
});

for(const scenario of ['first-message','repeated-start','wrong-execution','bad-sequence'] as const)
test('QA-F03 provider protocol '+scenario+' fails closed before terminal success',async()=>{
  const adapter:ProviderAdapter=new FakeProvider();
  adapter.execute=async function*(request){
    const base={executionId:request.executionId,timestamp:new Date().toISOString()};
    if(scenario==='first-message')yield {...base,sequence:1,type:'message',text:'SYNTHETIC_UNEXPECTED_FIRST_MESSAGE'};
    else{
      yield {...base,sequence:1,type:'started'};
      if(scenario==='repeated-start')yield {...base,sequence:2,type:'started'};
      if(scenario==='wrong-execution')yield {...base,executionId:'another-fixture-run',sequence:2,type:'completed'};
      if(scenario==='bad-sequence')yield {...base,sequence:99,type:'completed'};
    }
    yield {...base,sequence:3,type:'completed'};
  };
  const f=await setup({},adapter),request=input();
  try{
    const result=await collect(f.service.execute(request));
    const last=result.at(-1);assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'INVALID_EVENT');
    assert.equal(result.some(event=>event.type==='completed'),false);
    assert.equal(f.journal.get(request.executionId)?.state,'failed');
    assert.equal(JSON.stringify(f.journal.events(request.executionId)).includes('SYNTHETIC_UNEXPECTED_FIRST_MESSAGE'),false);
  }finally{f.journal.close();}
});

test('QA-F04 capability and external-enforcement assertions must both hold for untrusted input',async()=>{
  const adapter=new FakeProvider();
  adapter.capabilities=()=>({...new FakeProvider().capabilities(),sandbox:true});
  const f=await setup({},adapter),request=input({trust:'untrusted',externalSandboxVerified:false});
  try{
    await assert.rejects(collect(f.service.execute(request)),/SANDBOX_REQUIRED/);
    assert.equal(f.journal.get(request.executionId),undefined);
  }finally{f.journal.close();}
});

test('QA-F05 terminal quota persisted on disk blocks account/provider rebinding after restart',async()=>{
  const f=await setup({scenario:'quota',retryAfterSeconds:0}),request=input();
  await collect(f.service.execute(request));f.journal.close();
  const reopened=new SQLiteExecutionJournal(f.directory);
  try{
    assert.equal(reopened.get(request.executionId)?.state,'paused_quota');
    const next=input({taskId:request.taskId,accountId:'other-account',bindingId:'other-binding',providerId:'other-provider'});
    assert.throws(()=>reopened.begin(next,new FakeProvider().capabilities(),1000),/TASK_PAUSED_QUOTA/);
    assert.equal(reopened.get(next.executionId),undefined);
  }finally{reopened.close();}
});

test('QA-F06 changing task and epoch in a copied lease cannot append to another execution',()=>{
  const journal=new SQLiteExecutionJournal(temporary('agent-studio-qa-forged-lease-'));
  const a=input(),b=input();
  try{
    const caps=new FakeProvider().capabilities();const first=journal.begin(a,caps,1000),second=journal.begin(b,caps,1000);
    assert.throws(()=>journal.append({...first,taskId:second.taskId,epoch:second.epoch},
      {executionId:a.executionId,sequence:1,timestamp:new Date().toISOString(),type:'started'},'running',null),/STALE_EXECUTION_LEASE/);
    assert.equal(journal.events(a.executionId).length,0);assert.equal(journal.events(b.executionId).length,0);
  }finally{journal.close();}
});

test('QA-F07 provider terminal event copied before caller consumption cannot be changed afterwards',async()=>{
  const adapter=new FakeProvider();let emitted:AgentEvent|undefined;
  adapter.execute=async function*(request){
    yield {executionId:request.executionId,sequence:1,timestamp:new Date().toISOString(),type:'started'};
    emitted={executionId:request.executionId,sequence:2,timestamp:new Date().toISOString(),type:'error',code:'RATE_LIMIT',retryAfterSeconds:30};
    yield emitted;
  };
  const f=await setup({},adapter),request=input();
  try{
    const iterator=f.service.execute(request);await iterator.next();const last=(await iterator.next()).value;
    (emitted as unknown as {code:string}).code='CANCELLED';
    assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'RATE_LIMIT');
    assert.equal(f.journal.get(request.executionId)?.state,'paused_quota');await iterator.return(undefined);
  }finally{f.journal.close();}
});
