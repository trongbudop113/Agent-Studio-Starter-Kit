import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import type {ExecutionControls,ExecutionRequest,ProviderAdapter} from '@agent-studio/provider-sdk';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {setup,input,collect} from './helpers.ts';
import {readbackFixture,budget} from './readback-helpers.ts';
import {expected,receipt,readback} from './phase3-helpers.ts';
const controls:ExecutionControls={modelId:budget.modelId,configurationRef:budget.counterRef,maxOutputTokens:budget.maxOutputTokens,tools:'allowed'};
const support={...controls,tools:['none','allowed'] as const};

test('QA-EC01 direct fake boundary rejects explicit malformed controls instead of legacy fallback',async()=>{
  const f=await setup({executionControls:[support]});
  try{for(const malformed of [null,false,0,'',{}]){
    const request={...input(),signal:new AbortController().signal,controls:malformed} as unknown as ExecutionRequest;
    await assert.rejects(collect(f.adapter.execute(request)),/INVALID_EXECUTION_CONTROLS/);
  }}finally{f.journal.close();}
});

test('QA-EC02 selection pins caller-owned requested controls before capability await',async()=>{
  const f=await readbackFixture(),mutable={...controls,modelId:'unsupported-original'};let release!:()=>void,entered!:()=>void;
  const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r),caps=f.fake.capabilities();
  (f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};
  try{const pending=f.manager.verifyPreparationSelection(f.agent.id,undefined,mutable);const result=pending.catch(e=>e);await started;mutable.modelId=budget.modelId;release();assert.match(String(await result),/UNSUPPORTED_EXECUTION_CONTROLS/);}finally{release?.();f.journal.close();}
});

test('QA-EC03 genuine schema6 without controls table migrates legacy record and new controls survive reopen',async()=>{
  const f=await setup({executionControls:[support]}),legacy=input();await collect(f.service.execute(legacy));f.journal.close();
  const db=new DatabaseSync(join(f.directory,'execution.sqlite'));db.exec('DROP TABLE execution_controls; PRAGMA user_version=6');db.close();
  const journal=new SQLiteExecutionJournal(f.directory),request=input();
  try{assert.equal(journal.controls(legacy.executionId),undefined);assert.equal(journal.get(legacy.executionId)?.state,'completed');const lease=journal.begin(request,await f.adapter.capabilities(),1000,request.profile,undefined,controls);assert.deepEqual(journal.controls(lease.executionId),controls);}finally{journal.close();}
  const reopened=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(reopened.controls(request.executionId),controls);assert.equal(Object.isFrozen(reopened.controls(request.executionId)),true);}finally{reopened.close();}
});

test('QA-EC04 capability downgrade after proof blocks execution before lease while consumed claim stays fail closed',async()=>{
  const f=await readbackFixture(),id=randomUUID();
  try{const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,{executionId:id,budget,maxContextBytes:4096});const caps=f.fake.capabilities();let launches=0;
    (f.fake as ProviderAdapter).capabilities=()=>({...caps,executionControls:[{...support,maxOutputTokens:1}]});const run=f.fake.execute.bind(f.fake);f.fake.execute=r=>{launches++;return run(r);};
    await assert.rejects(collect(prepared.events),/UNSUPPORTED_EXECUTION_CONTROLS/);assert.equal(launches,0);assert.equal(f.journal.get(id),undefined);
    (f.fake as ProviderAdapter).capabilities=()=>caps;await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,{executionId:id,budget,maxContextBytes:4096}));
  }finally{f.journal.close();}
});

test('QA-EC05 readback receives immutable no-tools controls while durable continuation is allowed',async()=>{
  const f=await readbackFixture(),id=randomUUID();
  try{f.hooks.run=async request=>{assert.deepEqual(request.controls,{...controls,tools:'none'});assert.equal(Object.isFrozen(request.controls),true);assert.equal(Reflect.set(request.controls,'tools','allowed'),false);return readback(f.version);};
    const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,{executionId:id,budget,maxContextBytes:4096});assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');assert.deepEqual(f.journal.controls(id),controls);
  }finally{f.journal.close();}
});

 test('QA-EC06 unsupported prelease controls cannot cancel an adapter execution owned elsewhere',async()=>{
  const f=await setup(),request=input({controls});let cancelled=0,launched=0;f.adapter.cancel=async()=>{cancelled++;return {found:true};};f.adapter.execute=()=>{launched++;throw new Error('unexpected launch');};
  try{await assert.rejects(collect(f.service.execute(request)),/UNSUPPORTED_EXECUTION_CONTROLS/);assert.equal(cancelled,0);assert.equal(launched,0);assert.equal(f.journal.get(request.executionId),undefined);}finally{f.journal.close();}
});

test('QA-EC07 native candidates reject any explicit controls before host open including native resume',async()=>{
  const {CodexAdapter}=await import('@agent-studio/provider-codex');
  const {ClaudeCodeAdapter}=await import('@agent-studio/provider-claude-code');
  const {GeminiAdapter}=await import('@agent-studio/provider-gemini');let opened=0;
  const host={async open(){opened++;throw new Error('must not open');},async status(){return {status:'unknown' as const,authenticated:false,identityVerified:false};}};
  const codex=new CodexAdapter({factory:{protocol:{streaming:true,cancel:true,nativeResume:true},async open(){opened++;throw new Error('must not open');}}});
  const adapters=[codex,new ClaudeCodeAdapter({host,policy:'verified'}),new GeminiAdapter({host,policy:'verified'})];
  for(const adapter of adapters)for(const value of [controls,null]){
    const request={...input(),profile:{id:'synthetic-native-profile',providerId:adapter.providerId},signal:new AbortController().signal,controls:value} as unknown as ExecutionRequest;
    await assert.rejects(collect(adapter.execute(request)),/UNSUPPORTED_EXECUTION_CONTROLS/);
    if(adapter===codex)await assert.rejects(collect(codex.resumeNative('synthetic-session',request)),/UNSUPPORTED_EXECUTION_CONTROLS/);
  }assert.equal(opened,0);
});
