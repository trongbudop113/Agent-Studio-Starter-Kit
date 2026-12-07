import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {CheckpointEngine,RecoveryCoordinator} from '@agent-studio/checkpoint-engine';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import type {RuleInput} from '@agent-studio/rule-engine';
import {studio,managedInput} from './phase2-helpers.ts';
import {temporary,collect} from './helpers.ts';
import {content,expected,readback,receipt} from './phase3-helpers.ts';
import {hash} from '@agent-studio/memory-engine';
const instruction=(version=1,value='Approved instruction'):RuleInput=>({id:'language',version,scope:{type:'global'},kind:'instruction',key:'language',value,mandatory:false,approvalRef:'owner-v'+version});
const selection=(agentId:string,taskId=randomUUID())=>({projectId:'fixture-project',agentId,taskId,workflowId:'fixture-workflow-v1'});
const pin=(e:ReturnType<SQLiteExecutionJournal['rules']['preview']>)=>({workflowId:e.context.workflowId,effectiveHash:e.hash});

test('rule versions persist, CAS across connections, immutable SQL and schema9 migration preserve legacy',async()=>{
 const f=await studio({ruleEnforcement:true}),r=f.journal.rules.publish(instruction(),0),other=new SQLiteExecutionJournal(f.directory);try{
  assert.deepEqual(other.rules.get(r.id,1),r);assert.throws(()=>other.rules.publish(instruction(2),0),/REVISION_CONFLICT/);f.journal.rules.publish(instruction(2),1);assert.equal(other.rules.get(r.id,1)?.value,'Approved instruction');assert.equal(other.rules.get(r.id,2)?.version,2);
 }finally{other.close();f.journal.close();}
 const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.throws(()=>raw.exec('DELETE FROM studio_rule_versions'),/IMMUTABLE_RULE/);assert.throws(()=>raw.exec("UPDATE studio_rule_versions SET body_json='{}'"),/IMMUTABLE_RULE/);raw.exec('PRAGMA user_version=9');}finally{raw.close();}
 const db=new SQLiteExecutionJournal(f.directory);try{assert.equal(db.rules.required(),true);assert.equal(db.rules.get(r.id,2)?.version,2);}finally{db.close();}
});

test('authoritative preview derives agent role and admission persists frozen rules before adapter events',async()=>{
 const f=await studio({ruleEnforcement:true}),s=selection(f.agent.id);let seen:unknown;const execute=f.fake.execute.bind(f.fake);f.fake.execute=r=>{seen=r.rules;return execute(r);};
 try{
  const global=f.journal.rules.publish(instruction(),0);f.journal.rules.publish({id:'role-network',version:1,scope:{type:'role',id:f.role.id},kind:'permission',key:'network',value:'deny',mandatory:true,approvalRef:'owner'},0);
  const e=f.journal.rules.preview(s),run=managedInput(f.agent.id,{taskId:s.taskId,rulePin:pin(e)}),stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();assert.deepEqual(f.journal.rules.execution(run.executionId),e);assert.equal((seen as typeof e).hash,e.hash);assert.ok(Object.isFrozen((seen as typeof e).permissions));assert.equal(e.context.roleId,f.role.id);assert.ok(e.ruleVersionHashes.includes(global.hash));await stream.return?.();
 }finally{f.journal.close();}
});

test('sticky required and stale/forged pins fail before lease or launch; mandatory weakening rejected',async()=>{
 const f=await studio({ruleEnforcement:true}),s=selection(f.agent.id);let launches=0;const exec=f.fake.execute.bind(f.fake);f.fake.execute=r=>{launches++;return exec(r);};
 try{
  f.journal.rules.publish(instruction(),0);const e=f.journal.rules.preview(s);await assert.rejects(collect(f.manager.execute(managedInput(f.agent.id,{taskId:s.taskId}))),/RULE_PIN_REQUIRED/);
  f.journal.rules.publish(instruction(2,'new approved'),1);const id=randomUUID();await assert.rejects(collect(f.manager.execute(managedInput(f.agent.id,{executionId:id,taskId:s.taskId,rulePin:pin(e)}))),/RULE_PIN_STALE/);assert.equal(f.journal.get(id),undefined);assert.equal(launches,0);
  const deny:RuleInput={id:'mandatory-deny',version:1,scope:{type:'global'},kind:'permission',key:'write',value:'deny',mandatory:true,approvalRef:'owner'};f.journal.rules.publish(deny,0);assert.throws(()=>f.journal.rules.publish({...deny,version:2,value:'allow'},1),/WEAKENED/);assert.throws(()=>f.journal.rules.publish({...deny,version:2,mandatory:false},1),/WEAKENED/);
 }finally{f.journal.close();}
});

test('publish during capabilities await invalidates preview while active execution retains original pin',async()=>{
 const f=await studio({ruleEnforcement:true}),s=selection(f.agent.id);let release!:()=>void,entered!:()=>void;const started=new Promise<void>(r=>entered=r),held=new Promise<void>(r=>release=r),caps=f.fake.capabilities();
 try{
  f.journal.rules.publish(instruction(),0);const e=f.journal.rules.preview(s),id=randomUUID();(f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};const pending=collect(f.manager.execute(managedInput(f.agent.id,{executionId:id,taskId:s.taskId,rulePin:pin(e)})));const outcome=pending.catch(e=>e);await started;f.journal.rules.publish(instruction(2,'updated'),1);release();assert.match(String(await outcome),/RULE_PIN_STALE/);assert.equal(f.journal.get(id),undefined);
  f.fake.capabilities=()=>caps;const fresh=f.journal.rules.preview(s),run=managedInput(f.agent.id,{taskId:s.taskId,rulePin:pin(fresh)}),stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.journal.rules.publish(instruction(3,'future'),2);await collect({[Symbol.asyncIterator]:()=>stream});assert.equal(f.journal.rules.execution(run.executionId)?.hash,fresh.hash);
 }finally{release?.();f.journal.close();}
});

test('unknown adapter rule enforcement and workflow switch fail closed',async()=>{
 const f=await studio(),s=selection(f.agent.id);try{
  f.journal.rules.publish(instruction(),0);const e=f.journal.rules.preview(s),run=managedInput(f.agent.id,{taskId:s.taskId,rulePin:pin(e)});await assert.rejects(collect(f.manager.execute(run)),/ENFORCEMENT_UNSUPPORTED/);assert.equal(f.journal.get(run.executionId),undefined);
 }finally{f.journal.close();}
 const g=await studio({ruleEnforcement:true}),t=selection(g.agent.id);try{g.journal.rules.publish(instruction(),0);const e=g.journal.rules.preview(t);await collect(g.manager.execute(managedInput(g.agent.id,{taskId:t.taskId,rulePin:pin(e)})));assert.throws(()=>g.journal.rules.preview({...t,workflowId:'different'}),/WORKFLOW_MISMATCH/);}finally{g.journal.close();}
});

test('checkpoint and portable recovery enforce context rule hashes and current admission before readback',async()=>{
 const f=await studio({ruleEnforcement:true,executionControls:[{modelId:'synthetic-model',configurationRef:'synthetic-config-v1',maxOutputTokens:2048,tools:['none','allowed']}]}),s=selection(f.agent.id),scope={projectId:s.projectId,agentId:s.agentId,taskId:s.taskId};
 try{
  f.journal.rules.publish(instruction(),0);const e=f.journal.rules.preview(s),version=f.journal.memory.put(scope,0,{...content,ruleVersionHashes:e.ruleVersionHashes}),source=managedInput(f.agent.id,{taskId:s.taskId,rulePin:pin(e)}),it=f.manager.execute(source)[Symbol.asyncIterator]();await it.next();f.manager.cancel(source.executionId);await collect({[Symbol.asyncIterator]:()=>it});
  const engine=new CheckpointEngine(f.journal,temporary('rules-checkpoint-'));engine.save(scope,{executionId:source.executionId,sequence:f.journal.get(source.executionId)!.lastSequence,gitHead:null,worktreeDiff:'fixture',artifacts:{'evidence.txt':'fixture'},testEvidence:['fixture'],modelSettings:{model:null}});
  let readbacks=0;const coordinator=new RecoveryCoordinator({journal:f.journal,engine,manager:f.manager,counter:{async count({text,budget}){return {providerId:budget.providerId,modelId:budget.modelId,counterRef:budget.counterRef,inputHash:hash(text),inputTokens:Buffer.byteLength(text)};}},driver:{providerId:'fake',modelId:'synthetic-model',configurationRef:'synthetic-config-v1',ruleEnforcement:true,async run(r){readbacks++;assert.equal(r.rules?.hash,e.hash);return readback(version);},async stop(){return true;}}});
  const options={executionId:randomUUID(),maxContextBytes:4096,budget:{providerId:'fake',modelId:'synthetic-model',counterRef:'synthetic-config-v1',windowTokens:100000,maxOutputTokens:2048,overheadTokens:100}};
  await assert.rejects(coordinator.prepare(scope,expected(version),receipt,options),/RULE_PIN_REQUIRED/);assert.equal(readbacks,0);
  const prepared=await coordinator.prepare(scope,expected(version),receipt,{...options,rulePin:pin(e)});assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');assert.equal(f.journal.rules.execution(options.executionId)?.hash,e.hash);
 }finally{f.journal.close();}
});
