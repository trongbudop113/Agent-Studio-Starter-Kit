import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {RuleDraftInput} from '@agent-studio/database';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {studio,managedInput} from './phase2-helpers.ts';
import {content,expected,receipt} from './phase3-helpers.ts';
import {collect,temporary} from './helpers.ts';
const draft=(version=1,value='Approved text'):RuleDraftInput=>({id:'language',version,scope:{type:'global'},kind:'instruction',key:'language',value,mandatory:false});
const sel=(agentId:string,taskId=randomUUID())=>({projectId:'fixture-project',agentId,taskId,workflowId:content.workflowVersion});
const pin=(e:ReturnType<SQLiteExecutionJournal['rules']['preview']>)=>({workflowId:e.context.workflowId,effectiveHash:e.hash});
async function migrationFixture(claimId?:string){
 const f=await studio({ruleEnforcement:true}),selection=sel(f.agent.id),s={projectId:selection.projectId,agentId:selection.agentId,taskId:selection.taskId};f.journal.rules.publish({...draft(),approvalRef:'owner-v1'},0);
 const old=f.journal.rules.preview(selection),version=f.journal.memory.put(s,0,{...content,ruleVersionHashes:old.ruleVersionHashes}),run=managedInput(f.agent.id,{taskId:s.taskId,rulePin:pin(old)}),it=f.manager.execute(run)[Symbol.asyncIterator]();await it.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>it});
 const engine=new CheckpointEngine(f.journal,temporary('migration-store-')),snapshot={executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,gitHead:null,worktreeDiff:'fixture',artifacts:{'evidence.txt':'fixture'},testEvidence:['fixture'],modelSettings:{model:null}};engine.save(s,snapshot);if(claimId)f.journal.memory.claimRecovery(f.journal.memory.latestCheckpoint(s)!,claimId,receipt,undefined,run.executionId,pin(old));f.journal.rules.publish({...draft(2,'New approved text'),approvalRef:'owner-v2'},1);return {...f,s,selection,old,version,run,engine,snapshot};
}

test('draft stays inactive, exact-hash approval publishes once and persists decision+version across reopen',async()=>{
 const f=await studio({ruleEnforcement:true}),input={...draft()},d=f.journal.rules.createDraft(input,0);try{
  input.value='mutated';assert.equal(f.journal.rules.required(),false);assert.equal(f.journal.rules.preview(sel(f.agent.id)).versions.length,0);assert.equal(d.body.value,'Approved text');assert.ok(Object.isFrozen(d.body.scope));
  assert.throws(()=>f.journal.rules.approveDraft(d.id,'0'.repeat(64),'owner'),/HASH_MISMATCH/);const r=f.journal.rules.approveDraft(d.id,d.draftHash,'owner');assert.equal(r.value,'Approved text');assert.equal(f.journal.rules.required(),true);assert.throws(()=>f.journal.rules.approveDraft(d.id,d.draftHash,'owner-again'),/DECIDED/);assert.throws(()=>f.journal.rules.discardDraft(d.id,d.draftHash,'owner-discard'),/DECIDED/);
 }finally{f.journal.close();}
 const db=new SQLiteExecutionJournal(f.directory);try{assert.equal(db.rules.draft(d.id).draftHash,d.draftHash);assert.equal(db.rules.get('language',1)?.approvalRef,'owner');}finally{db.close();}
});

test('discarded draft cannot activate; stale competing draft approval has no partial version/decision',async()=>{
 const f=await studio({ruleEnforcement:true});try{
  const a=f.journal.rules.createDraft(draft(),0),b=f.journal.rules.createDraft(draft(1,'alternative'),0);f.journal.rules.discardDraft(a.id,a.draftHash,'owner');assert.throws(()=>f.journal.rules.approveDraft(a.id,a.draftHash,'owner'),/DECIDED/);
  f.journal.rules.publish({...draft(),approvalRef:'direct-owner'},0);assert.throws(()=>f.journal.rules.approveDraft(b.id,b.draftHash,'owner'),/REVISION_CONFLICT/);f.journal.rules.discardDraft(b.id,b.draftHash,'owner');assert.equal(f.journal.rules.get('language',2),undefined);
 }finally{f.journal.close();}
});

test('archive excludes optional rule only for future admissions and never clears mandatory or resurrects identity',async()=>{
 const f=await studio({ruleEnforcement:true}),s=sel(f.agent.id);try{
  const r=f.journal.rules.publish({...draft(),approvalRef:'owner'},0),old=f.journal.rules.preview(s),run=managedInput(f.agent.id,{taskId:s.taskId,rulePin:pin(old)}),it=f.manager.execute(run)[Symbol.asyncIterator]();await it.next();f.journal.rules.archive(r.id,1,'archive-owner');await collect({[Symbol.asyncIterator]:()=>it});assert.equal(f.journal.rules.execution(run.executionId)?.hash,old.hash);assert.equal(f.journal.rules.preview(s).versions.length,0);assert.equal(f.journal.rules.required(),true);assert.throws(()=>f.journal.rules.publish({...draft(2),approvalRef:'owner'},1),/ARCHIVED/);
  f.journal.rules.publish({id:'network',version:1,scope:{type:'global'},kind:'permission',key:'network',value:'deny',mandatory:true,approvalRef:'owner'},0);assert.throws(()=>f.journal.rules.archive('network',1,'owner'),/MANDATORY/);
 }finally{f.journal.close();}
});

test('approved migration preserves all non-rule memory and old pins/claims, requires fresh execution checkpoint',async()=>{
 const claim=randomUUID(),f=await migrationFixture(claim);try{
  const plan=f.journal.rules.planContextMigration(f.s),result=f.journal.rules.migrateContext(f.s,plan.hash,receipt);assert.equal(result.context.revision,2);assert.equal(result.requiresFreshExecution,true);
  const {ruleVersionHashes:before,...oldContent}=f.version.content,{ruleVersionHashes:after,...newContent}=result.context.content;assert.deepEqual(newContent,oldContent);assert.notDeepEqual(after,before);assert.equal(f.journal.rules.execution(f.run.executionId)?.hash,f.old.hash);assert.equal(f.journal.get(claim),undefined);
  assert.throws(()=>f.engine.restore(f.s,expected(f.version)),/CONTEXT_MISMATCH/);assert.throws(()=>f.engine.save(f.s,f.snapshot),/RULE_CONTEXT_MISMATCH|PREADOPTION/);assert.throws(()=>f.journal.rules.planContextMigration(f.s),/NOT_NEEDED/);
  const fresh=managedInput(f.agent.id,{taskId:f.s.taskId,rulePin:plan.targetPin});await collect(f.manager.execute(fresh));assert.equal(f.engine.save(f.s,{...f.snapshot,executionId:fresh.executionId,sequence:f.journal.get(fresh.executionId)!.lastSequence}).contextRevision,2);
 }finally{f.journal.close();}
});

test('migration plan is stale after rule/context changes and refuses running tasks',async()=>{
 const f=await migrationFixture();try{
  const plan=f.journal.rules.planContextMigration(f.s);f.journal.rules.publish({...draft(3,'Third version'),approvalRef:'owner-v3'},2);assert.throws(()=>f.journal.rules.migrateContext(f.s,plan.hash,receipt),/PLAN_CHANGED/);assert.equal(f.journal.memory.latest(f.s)?.revision,1);
  const newer=f.journal.rules.planContextMigration(f.s);f.journal.memory.put(f.s,1,{...f.version.content,knowledge:['changed']});assert.throws(()=>f.journal.rules.migrateContext(f.s,newer.hash,receipt),/PLAN_CHANGED/);
 }finally{f.journal.close();}
 const g=await migrationFixture();try{
  // A live source using its old admitted rules can exist before the next publication.
  const e=g.journal.rules.preview(g.selection);g.journal.memory.put(g.s,1,{...g.version.content,ruleVersionHashes:e.ruleVersionHashes});const run=managedInput(g.agent.id,{taskId:g.s.taskId,rulePin:pin(e)}),it=g.manager.execute(run)[Symbol.asyncIterator]();await it.next();g.journal.rules.publish({...draft(3,'future'),approvalRef:'owner-v3'},2);assert.throws(()=>g.journal.rules.planContextMigration(g.s),/NOT_QUIESCENT/);await it.return?.();
 }finally{g.journal.close();}
});

test('schema10 migration and immutable lifecycle audit/barrier survive reopen',async()=>{
 const f=await migrationFixture(),plan=f.journal.rules.planContextMigration(f.s);f.journal.rules.migrateContext(f.s,plan.hash,receipt);f.journal.close();const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.throws(()=>raw.exec('DELETE FROM studio_rule_migrations'),/IMMUTABLE_RULE_MIGRATION/);assert.throws(()=>raw.exec('DELETE FROM memory_adoption_barriers'),/IMMUTABLE_ADOPTION_BARRIER/);raw.exec('PRAGMA user_version=10');}finally{raw.close();}
 const db=new SQLiteExecutionJournal(f.directory);try{assert.equal(db.memory.latest(f.s)?.revision,2);assert.throws(()=>db.memory.publish(f.s,f.run.executionId,f.snapshot.sequence,2,'a'.repeat(64)),/PREADOPTION/);}finally{db.close();}
});
