import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {normalizeCapabilities,normalizeExecutionControls,requireExecutionControls} from '@agent-studio/provider-sdk';
import type {ExecutionControls,ExecutionRequest,AgentEvent} from '@agent-studio/provider-sdk';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {setup,input,collect} from './helpers.ts';
import {readbackFixture,budget} from './readback-helpers.ts';
import {expected,receipt} from './phase3-helpers.ts';
const controls:ExecutionControls={modelId:'synthetic-model',configurationRef:'synthetic-config-v1',maxOutputTokens:32,tools:'none'};
const support={...controls,maxOutputTokens:2048,tools:['none','allowed'] as const};

test('controls strict schema and supported model/config/output/tool mode fail closed',()=>{
  const caps=normalizeCapabilities({authModes:['fake'],executionControls:[support]});
  requireExecutionControls(caps,controls);assert.ok(Object.isFrozen(caps.executionControls?.[0]?.tools));
  for(const bad of [null,{}, {...controls,extra:'ignored'}, {...controls,maxOutputTokens:0},{...controls,maxOutputTokens:NaN},{...controls,tools:'maybe'}])assert.throws(()=>normalizeExecutionControls(bad),/INVALID_EXECUTION_CONTROLS/);
  for(const bad of [{...controls,modelId:'other'},{...controls,configurationRef:'other'},{...controls,maxOutputTokens:2049}])assert.throws(()=>requireExecutionControls(caps,bad),/UNSUPPORTED_EXECUTION_CONTROLS/);
  for(const bad of [null,[],[{...support,tools:[]}],[{...support,tools:['none','none']}],[support,support],[{...support,extra:'private'}],[{...support,maxOutputTokens:-1}]]){
    if(bad===null||Array.isArray(bad)&&bad.length===0)assert.throws(()=>requireExecutionControls(normalizeCapabilities({authModes:['fake'],executionControls:bad}),controls),/UNSUPPORTED/);
    else assert.throws(()=>normalizeCapabilities({authModes:['fake'],executionControls:bad}),/INVALID_CAPABILITIES/);
  }
});

test('unsupported controls never lease or call execute; legacy requests still run',async()=>{
  const f=await setup(),request=input({controls});let launched=0;const execute=f.adapter.execute.bind(f.adapter);f.adapter.execute=r=>{launched++;return execute(r);};
  try{await assert.rejects(collect(f.service.execute(request)),/UNSUPPORTED_EXECUTION_CONTROLS/);assert.equal(f.journal.get(request.executionId),undefined);assert.equal(launched,0);assert.equal((await collect(f.service.execute(input()))).at(-1)?.type,'completed');}finally{f.journal.close();}
});

test('controls pinned before capabilities await reach adapter and persist across schema6 migration/reopen',async()=>{
  const f=await setup({executionControls:[support]}),mutable={...controls},request=input({controls:mutable});
  let release!:()=>void,entered!:()=>void;const start=new Promise<void>(r=>entered=r),held=new Promise<void>(r=>release=r),caps=await f.adapter.capabilities();
  f.adapter.capabilities=async()=>{entered();await held;return caps;};let seen:ExecutionRequest|undefined;const execute=f.adapter.execute.bind(f.adapter);f.adapter.execute=r=>{seen=r;return execute(r);};
  try{
    const pending=collect(f.service.execute(request));await start;mutable.modelId='changed';mutable.maxOutputTokens=999;release();assert.equal((await pending).at(-1)?.type,'completed');
    assert.deepEqual(seen?.controls,controls);assert.equal(Object.isFrozen(seen?.controls),true);assert.deepEqual(f.journal.controls(request.executionId),controls);
  }finally{release?.();f.journal.close();}
  const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('PRAGMA user_version=6');raw.close();
  const reopened=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(reopened.controls(request.executionId),controls);assert.equal(reopened.get(request.executionId)?.state,'completed');assert.ok(Object.isFrozen(reopened.get(request.executionId)?.capabilities.executionControls?.[0]));}finally{reopened.close();}
});

for(const variant of ['tool-request','tool-result','output-overflow'] as const)
test('core rejects controlled stream violation '+variant+' without delivering/persisting payload',async()=>{
  const f=await setup({executionControls:[support]}),request=input({controls});let cancelled=0;
  f.adapter.cancel=async()=>{cancelled++;return {found:true};};
  f.adapter.execute=async function*(r){const base={executionId:r.executionId,timestamp:new Date().toISOString()};yield {...base,sequence:1,type:'started'};
    yield {...base,sequence:2,...(variant==='tool-request'?{type:'tool_request',toolName:'synthetic-tool',arguments:{private:'SYNTHETIC_PRIVATE'}}:variant==='tool-result'?{type:'tool_result',succeeded:true}:{type:'usage',inputTokens:1,outputTokens:33})} as AgentEvent;
  };
  try{const events=await collect(f.service.execute(request));assert.equal(events.length,2);assert.deepEqual(events.map(e=>e.type),['started','error']);const last=events.at(-1);assert.equal(last?.type==='error'&&last.code,'INVALID_EVENT');assert.equal(f.journal.get(request.executionId)?.state,'failed');assert.equal(JSON.stringify(f.journal.events(request.executionId)).includes('SYNTHETIC_PRIVATE'),false);assert.equal(cancelled,1);}finally{f.journal.close();}
});

test('recovery checks controls support before readback/claim and proof fences changed controls at admission',async()=>{
  const f=await readbackFixture(),executionId=randomUUID(),options={executionId,budget,maxContextBytes:4096};const caps=await f.fake.capabilities();
  try{
    f.fake.capabilities=()=>({...caps,executionControls:null});await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,options),/UNSUPPORTED_EXECUTION_CONTROLS/);assert.equal(f.counts.readback,0);assert.equal(f.journal.memory.recoveryAdmission(executionId),undefined);
    f.fake.capabilities=()=>caps;const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,options),proof=prepared.proof;
    const context={...f.s,executionId,bindingId:proof.bindingId,accountId:proof.accountId,providerId:proof.providerId};
    for(const changed of [undefined,{modelId:proof.modelId,configurationRef:proof.counterRef,maxOutputTokens:proof.maxOutputTokens-1,tools:'allowed' as const},{modelId:proof.modelId,configurationRef:proof.counterRef,maxOutputTokens:proof.maxOutputTokens,tools:'none' as const}])assert.throws(()=>f.journal.begin(context,caps,1000,{id:f.account.profileId,providerId:'fake'},proof.inputHash,changed),/RECOVERY_CONTROLS_CHANGED/);
    assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');assert.deepEqual(f.journal.controls(executionId),{modelId:proof.modelId,configurationRef:proof.counterRef,maxOutputTokens:proof.maxOutputTokens,tools:'allowed'});
  }finally{f.journal.close();}
});


test('opt-in fake controls bound deterministic ASCII fixture output without claiming native tokenizer enforcement',async()=>{
  const f=await setup({executionControls:[support]});try{
    const events=await collect(f.service.execute(input({controls:{...controls,maxOutputTokens:1}})));
    assert.equal(events.find(e=>e.type==='message')?.text,'F');assert.equal(events.at(-1)?.type,'completed');
  }finally{f.journal.close();}
});
