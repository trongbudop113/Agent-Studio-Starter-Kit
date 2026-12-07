import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {CheckpointEngine,RecoveryCoordinator} from '@agent-studio/checkpoint-engine';
import type {ReadbackDriver} from '@agent-studio/checkpoint-engine';
import type {RuleInput} from '@agent-studio/rule-engine';
import type {ProviderAdapter,ExecutionRequest} from '@agent-studio/provider-sdk';
import {hash} from '@agent-studio/memory-engine';
import {content,expected,readback,receipt} from './phase3-helpers.ts';
import {budget} from './readback-helpers.ts';
import {studio,managedInput} from './phase2-helpers.ts';
import {temporary,collect} from './helpers.ts';
const version=(override:Partial<RuleInput>={}):RuleInput=>({id:'qa-persist-rule',version:1,scope:{type:'global'},kind:'permission',key:'network',value:'deny',mandatory:true,approvalRef:'qa-owner',...override});
const selection=(agentId:string,taskId:string)=>({projectId:'fixture-project',agentId,taskId,workflowId:content.workflowVersion});
async function recoveryFixture(legacy=false){
 const f=await studio({ruleEnforcement:true,executionControls:[{modelId:budget.modelId,configurationRef:budget.counterRef,maxOutputTokens:budget.maxOutputTokens,tools:['none','allowed']}]}),taskId=randomUUID(),s={projectId:'fixture-project',agentId:f.agent.id,taskId};
 if(!legacy)f.journal.rules.publish(version(),0);
 let e=f.journal.rules.preview(selection(f.agent.id,taskId)),rulePin={workflowId:content.workflowVersion,effectiveHash:e.hash};
 const memory=f.journal.memory.put(s,0,{...content,ruleVersionHashes:legacy?[]:e.ruleVersionHashes}),run=managedInput(f.agent.id,{taskId,...(!legacy?{rulePin}:{})}),stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>stream});
 const engine=new CheckpointEngine(f.journal,temporary('qa-rules-recovery-'));const snapshot={executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,gitHead:null,worktreeDiff:'Synthetic',artifacts:{'evidence.txt':'Synthetic'},testEvidence:['fixture'],modelSettings:{model:null}};engine.save(s,snapshot);
 if(legacy){f.journal.rules.publish(version({scope:{type:'project',id:'unrelated-project'}}),0);e=f.journal.rules.preview(selection(f.agent.id,taskId));rulePin={workflowId:content.workflowVersion,effectiveHash:e.hash};}
 const counts={counter:0,driver:0};const driver:ReadbackDriver={providerId:'fake',modelId:budget.modelId,configurationRef:budget.counterRef,ruleEnforcement:true,async run(){counts.driver++;return readback(memory);},async stop(){return true;}};
 const coordinator=new RecoveryCoordinator({journal:f.journal,engine,manager:f.manager,counter:{async count({text,budget}){counts.counter++;return {providerId:budget.providerId,modelId:budget.modelId,counterRef:budget.counterRef,inputHash:hash(text),inputTokens:Buffer.byteLength(text)};}},driver});return {...f,s,memory,run,engine,snapshot,rulePin,counts,coordinator};
}

test('QA-RP01 unsupported continuation rule enforcement blocks before readback or recovery claim',async()=>{
 const f=await recoveryFixture();try{const caps=f.fake.capabilities();f.fake.capabilities=()=>({...caps,ruleEnforcement:false});const id=randomUUID();await assert.rejects(f.coordinator.prepare(f.s,expected(f.memory),receipt,{executionId:id,budget,maxContextBytes:4096,rulePin:f.rulePin}),/RULE_ENFORCEMENT_UNSUPPORTED|RECOVERY_RULES_UNSUPPORTED/);assert.equal(f.counts.counter,0);assert.equal(f.counts.driver,0);assert.equal(f.journal.memory.recoveryAdmission(id),undefined);}finally{f.journal.close();}
});

test('QA-RP02 enabling unrelated rules cannot retroactively qualify legacy checkpoint with no source pin',async()=>{
 const f=await recoveryFixture(true);try{assert.equal(f.journal.rules.execution(f.run.executionId),undefined);const id=randomUUID();await assert.rejects(async()=>collect(f.engine.recover(f.manager,f.s,expected(f.memory),readback(f.memory),receipt,{executionId:id,maxContextBytes:4096,rulePin:f.rulePin})),/RULE.*PIN|SOURCE.*RULE|LEGACY/);assert.equal(f.journal.get(id),undefined);}finally{f.journal.close();}
});

test('QA-RP03 first publish while capabilities await makes omitted pin fail before lease/execute',async()=>{
 const f=await studio({ruleEnforcement:true}),run=managedInput(f.agent.id);let release!:()=>void,entered!:()=>void;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r),caps=f.fake.capabilities();let launched=0;(f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};const execute=f.fake.execute.bind(f.fake);f.fake.execute=r=>{launched++;return execute(r);};
 try{const pending=collect(f.manager.execute(run)),outcome=pending.catch(e=>e);await started;f.journal.rules.publish(version(),0);release();assert.match(String(await outcome),/RULE_PIN_REQUIRED/);assert.equal(f.journal.get(run.executionId),undefined);assert.equal(launched,0);assert.equal(f.journal.rules.required(),true);}finally{release?.();f.journal.close();}
});

test('QA-RP04 authoritative role change across capabilities await invalidates old pin; archived scope cannot publish',async()=>{
 const f=await studio({ruleEnforcement:true}),taskId=randomUUID();f.journal.rules.publish(version(),0);const e=f.journal.rules.preview(selection(f.agent.id,taskId)),pin={workflowId:content.workflowVersion,effectiveHash:e.hash};let release!:()=>void,entered!:()=>void;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r),caps=f.fake.capabilities();(f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};
 try{const run=managedInput(f.agent.id,{taskId,rulePin:pin}),pending=collect(f.manager.execute(run)),outcome=pending.catch(e=>e);await started;const role=f.registry.createRole({name:'New authoritative role'});f.registry.updateAgent(f.agent.id,f.agent.revision,{name:f.agent.name,roleId:role.id});f.registry.archiveRole(f.role.id,f.role.revision);release();assert.match(String(await outcome),/RULE_PIN_STALE/);assert.equal(f.journal.get(run.executionId),undefined);assert.equal(f.journal.rules.preview(selection(f.agent.id,taskId)).context.roleId,role.id);assert.throws(()=>f.journal.rules.publish(version({id:'archived-role-rule',scope:{type:'role',id:f.role.id}}),0),/ROLE_UNAVAILABLE/);
 }finally{release?.();f.journal.close();}
});

test('QA-RP05 persisted mandatory permissions cannot be cleared/weakened or moved to a different identity',async()=>{
 const f=await studio();try{for(const key of ['network','write','commands','merge']){const v=version({id:'mandatory-'+key,key});f.journal.rules.publish(v,0);for(const changed of [{...v,version:2,mandatory:false},{...v,version:2,value:key==='merge'?'approval-required':'allow'},{...v,version:2,scope:{type:'project' as const,id:'other-project'}},{...v,version:2,key:'other-key',kind:'instruction' as const}])assert.throws(()=>f.journal.rules.publish(changed,1),/WEAKENED|IDENTITY_CHANGED/);assert.equal(f.journal.rules.get(v.id,2),undefined);}}finally{f.journal.close();}
});

test('QA-RP06 active execution and checkpoint retain admitted version while future stale pins fail',async()=>{
 const f=await studio({ruleEnforcement:true}),taskId=randomUUID(),s={projectId:'fixture-project',agentId:f.agent.id,taskId};try{const v=version();f.journal.rules.publish(v,0);const e=f.journal.rules.preview(selection(f.agent.id,taskId)),pin={workflowId:content.workflowVersion,effectiveHash:e.hash};f.journal.memory.put(s,0,{...content,ruleVersionHashes:e.ruleVersionHashes});let request:ExecutionRequest|undefined;const execute=f.fake.execute.bind(f.fake);f.fake.execute=r=>{request=r;return execute(r);};
 const run=managedInput(f.agent.id,{taskId,rulePin:pin}),stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.journal.rules.publish({...v,version:2},1);await collect({[Symbol.asyncIterator]:()=>stream});assert.equal(f.journal.get(run.executionId)?.state,'completed');assert.equal(f.journal.rules.execution(run.executionId)?.hash,e.hash);assert.equal(request?.rules?.hash,e.hash);assert.equal(Object.isFrozen(request?.rules?.permissions),true);
 const engine=new CheckpointEngine(f.journal,temporary('qa-pinned-checkpoint-'));assert.equal(engine.save(s,{executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,gitHead:null,worktreeDiff:'Synthetic',artifacts:{},testEvidence:['fixture'],modelSettings:{model:null}}).contextRevision,1);
 const next=managedInput(f.agent.id,{taskId,rulePin:pin});await assert.rejects(collect(f.manager.execute(next)),/RULE_PIN_STALE/);assert.equal(f.journal.get(next.executionId),undefined);
 }finally{f.journal.close();}
});

test('QA-RP07 source pin and sticky required survive schema10 reopen; schema9 legacy remains compatible until publish',async()=>{
 const {DatabaseSync}=await import('node:sqlite'),{join}=await import('node:path'),{SQLiteExecutionJournal}=await import('@agent-studio/database');const f=await recoveryFixture();const id=f.run.executionId,hash=f.journal.rules.execution(id)!.hash;f.journal.close();let journal=new SQLiteExecutionJournal(f.directory);try{assert.equal(journal.rules.required(),true);assert.equal(journal.rules.execution(id)?.hash,hash);}finally{journal.close();}
 const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec("DROP TABLE execution_rules; DROP TABLE studio_task_workflows; DROP TABLE studio_rule_versions; DELETE FROM studio_settings WHERE key='rules_required'; PRAGMA user_version=9");raw.close();journal=new SQLiteExecutionJournal(f.directory);try{assert.equal(journal.get(id)?.state,'cancelled');assert.equal(journal.rules.required(),false);assert.equal(journal.rules.execution(id),undefined);journal.rules.publish(version(),0);assert.equal(journal.rules.required(),true);assert.equal(journal.rules.execution(id),undefined);}finally{journal.close();}
});

test('QA-RP08 native direct rules never launch hosts and execution pin writer is not exposed',async()=>{
 const f=await studio({ruleEnforcement:true});try{assert.equal(typeof (f.journal.rules as unknown as Record<string,unknown>)['record'],'undefined');const e=f.journal.rules.preview(selection(f.agent.id,randomUUID()));const {CodexAdapter}=await import('@agent-studio/provider-codex'),{ClaudeCodeAdapter}=await import('@agent-studio/provider-claude-code'),{GeminiAdapter}=await import('@agent-studio/provider-gemini');let opened=0;const host={async open(){opened++;throw Error('must not launch');}},codex=new CodexAdapter({factory:{protocol:{streaming:true,cancel:true,nativeResume:true},async open(){opened++;throw Error('must not launch');}}});
 for(const adapter of [codex,new ClaudeCodeAdapter({host,policy:'verified'}),new GeminiAdapter({host,policy:'verified'})])for(const rules of [e,null]){const request={...managedInput(f.agent.id),bindingId:'synthetic-binding',profile:{id:'synthetic-profile',providerId:adapter.providerId},signal:new AbortController().signal,rules} as unknown as ExecutionRequest;await assert.rejects(collect(adapter.execute(request)),/RULE_ENFORCEMENT_UNSUPPORTED/);if(adapter===codex)await assert.rejects(collect(codex.resumeNative('synthetic-session',request)),/RULE_ENFORCEMENT_UNSUPPORTED/);}assert.equal(opened,0);
 }finally{f.journal.close();}
});

test('QA-RP09 manager pins caller admission before iteration and capability await',async()=>{
 const f=await studio({ruleEnforcement:true}),taskId=randomUUID();let release!:()=>void,entered!:()=>void;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r),caps=f.fake.capabilities();try{f.journal.rules.publish(version(),0);const e=f.journal.rules.preview(selection(f.agent.id,taskId)),pin={workflowId:content.workflowVersion,effectiveHash:e.hash},run=managedInput(f.agent.id,{taskId,rulePin:pin});(f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};const stream=f.manager.execute(run);pin.effectiveHash='0'.repeat(64);const pending=collect(stream);await started;pin.workflowId='different-workflow';release();assert.equal((await pending).at(-1)?.type,'completed');assert.equal(f.journal.rules.execution(run.executionId)?.hash,e.hash);}finally{release?.();f.journal.close();}
});

test('QA-RP10 unknown driver support and rule publication during counting stop before readback/claim',async()=>{
 const f=await recoveryFixture();try{let counters=0,drivers=0;const driver={providerId:'fake',modelId:budget.modelId,configurationRef:budget.counterRef,async run(){drivers++;return readback(f.memory);},async stop(){return true;}};
 const unknown=new RecoveryCoordinator({journal:f.journal,engine:f.engine,manager:f.manager,counter:{async count(){counters++;throw Error('must not count');}},driver});await assert.rejects(unknown.prepare(f.s,expected(f.memory),receipt,{executionId:randomUUID(),budget,maxContextBytes:4096,rulePin:f.rulePin}),/RECOVERY_RULES_UNSUPPORTED/);assert.equal(counters,0);assert.equal(drivers,0);
 const changing=new RecoveryCoordinator({journal:f.journal,engine:f.engine,manager:f.manager,counter:{async count({text,budget}){counters++;f.journal.rules.publish(version({version:2}),1);return {providerId:budget.providerId,modelId:budget.modelId,counterRef:budget.counterRef,inputHash:hash(text),inputTokens:Buffer.byteLength(text)};}},driver:{...driver,ruleEnforcement:true}}),id=randomUUID();await assert.rejects(changing.prepare(f.s,expected(f.memory),receipt,{executionId:id,budget,maxContextBytes:4096,rulePin:f.rulePin}),/RULE_PIN_STALE/);assert.equal(counters,1);assert.equal(drivers,0);assert.equal(f.journal.memory.recoveryAdmission(id),undefined);
 }finally{f.journal.close();}
});
