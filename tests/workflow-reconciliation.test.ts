import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import {handoffFixture} from './workflow-handoff-helpers.ts';
import {collect} from './helpers.ts';
const approval='fixture-operator-approval';
const receipt={approvalRef:approval,supervisorRef:'fixture-stopped',evidenceRef:'fixture-stopped'};
const stopped=async()=>({stopped:true,evidenceRef:receipt.evidenceRef});
const tick=()=>new Promise<void>(r=>setTimeout(r,0));

test('operator withdraws stale unlaunched step without launch; explicit new revision plan uses fresh context',async()=>{
 const f=await handoffFixture();let launches=0;const execute=f.fake.execute.bind(f.fake);f.fake.execute=r=>{launches++;return execute(r);};
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst);f.journal.memory.put(f.scope,1,{...f.contextVersion.content,requirements:'Updated authoritative requirements'});const plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId),after=await f.coordinator.reconcileUnlaunched(plan,approval,stopped);assert.equal(after.revision,run.revision+1);assert.deepEqual(after.state,run.state);assert.equal(launches,0);assert.equal(f.journal.get(step.executionId),undefined);assert.equal(f.journal.workflows.step(step.executionId).stepHash,step.stepHash);await assert.rejects(collect(f.coordinator.execute(step,'Synthetic workflow step')),/RECONCILED/);assert.throws(()=>f.journal.workflows.confirmStepCleanup(step.executionId,'fake-cleanup'),/RECONCILED/);const next=f.plan(after,f.agents.analyst);assert.notEqual(next.executionId,step.executionId);assert.notEqual(next.taskId,step.taskId);assert.equal(next.rootTaskId,step.rootTaskId);await collect(f.coordinator.execute(next,'Synthetic workflow step'));assert.equal(launches,1);assert.equal(f.journal.memory.latest({projectId:next.projectId,agentId:next.agentId,taskId:next.taskId})?.content.requirements,'Updated authoritative requirements');}
 finally{await f.manager.shutdown();f.journal.close();}
});

test('plan CAS observes parent changes through supervisor await without modifying cursor or reservation',async()=>{
 const f=await handoffFixture();let release!:()=>void,entered!:()=>void;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r);
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId);const pending=f.coordinator.reconcileUnlaunched(plan,approval,async()=>{entered();await held;return stopped();}).catch(e=>e);await started;f.journal.memory.put(f.scope,1,{...f.contextVersion.content,requirements:'Changed while operator waits'});release();assert.match(String(await pending),/PLAN_CHANGED/);assert.equal(f.journal.workflows.reconciliation(step.executionId),undefined);assert.equal(f.journal.workflows.get(run.runId).revision,run.revision);}
 finally{release?.();await f.manager.shutdown();f.journal.close();}
});

test('admission wins during callback: even completed execution is never reclassified as unlaunched',async()=>{
 const f=await handoffFixture();let release!:()=>void,entered!:()=>void;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r);
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId);const pending=f.coordinator.reconcileUnlaunched(plan,approval,async()=>{entered();await held;return stopped();}).catch(e=>e);await started;await collect(f.coordinator.execute(step,'Synthetic workflow step'));release();assert.match(String(await pending),/ALREADY_LAUNCHED/);assert.equal(f.journal.workflows.reconciliation(step.executionId),undefined);assert.equal(f.finish(step).state.nodeId,'analysis-review');}
 finally{release?.();await f.manager.shutdown();f.journal.close();}
});

test('operator wins while core waits for capabilities: old core cannot acquire lease or launch',async()=>{
 const f=await handoffFixture();let release!:()=>void,entered!:()=>void,launches=0;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r),caps=f.fake.capabilities();
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId);(f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};const execute=f.fake.execute.bind(f.fake);f.fake.execute=r=>{launches++;return execute(r);};const pending=collect(f.coordinator.execute(step,'Synthetic workflow step')).catch(e=>e);await started;const after=await f.coordinator.reconcileUnlaunched(plan,approval,stopped);release();assert.match(String(await pending),/RECONCILED/);assert.equal(launches,0);assert.equal(f.journal.get(step.executionId),undefined);assert.equal(after.revision,run.revision+1);}
 finally{release?.();await f.manager.shutdown();f.journal.close();}
});

test('exact receipt retry returns original revision after later progress; conflicting refs never rewrite audit',async()=>{
 const f=await handoffFixture();try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId),after=await f.coordinator.reconcileUnlaunched(plan,approval,stopped),audit=f.journal.workflows.reconciliation(step.executionId)!;const next=f.plan(after,f.agents.analyst);await collect(f.coordinator.execute(next,'Synthetic workflow step'));const review=f.finish(next);assert.equal(review.revision>after.revision,true);assert.deepEqual(await f.coordinator.reconcileUnlaunched(plan,approval,stopped),after);assert.throws(()=>f.journal.workflows.reconcileUnlaunched(step.executionId,plan.planHash,{...receipt,approvalRef:'different-owner'}),/CONFLICT/);assert.deepEqual(f.journal.workflows.reconciliation(step.executionId),audit);assert.equal(f.journal.workflows.get(run.runId).revision,review.revision);}
 finally{await f.manager.shutdown();f.journal.close();}
});

test('false, rejected or malformed supervisor results have fixed errors and zero reconciliation',async()=>{
 const f=await handoffFixture();try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId);
  await assert.rejects(f.coordinator.reconcileUnlaunched(plan,approval,async()=>({stopped:false,evidenceRef:'not-stopped'})),/^Error: WORKFLOW_SUPERVISOR_NOT_STOPPED$/);
  await assert.rejects(f.coordinator.reconcileUnlaunched(plan,approval,async()=>{throw Error('SYNTHETIC_PRIVATE_CALLBACK');}),/^Error: WORKFLOW_SUPERVISOR_FAILED$/);
  await assert.rejects(f.coordinator.reconcileUnlaunched(plan,approval,async()=>({stopped:true,get evidenceRef():string{throw Error('SYNTHETIC_PRIVATE_GETTER');}})),/^Error: WORKFLOW_SUPERVISOR_NOT_STOPPED$/);
  assert.equal(f.journal.workflows.reconciliation(step.executionId),undefined);assert.equal(f.journal.workflows.get(run.runId).revision,run.revision);
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('timed out callback holds shutdown cleanup pending; late settlement never mutates DB',async()=>{
 const f=await handoffFixture();let release!:(v:{stopped:boolean;evidenceRef:string})=>void;
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId);await assert.rejects(f.coordinator.reconcileUnlaunched(plan,approval,()=>new Promise(r=>release=r),{timeoutMs:10}),/DEADLINE/);const shutdown=await f.manager.shutdown(10);assert.equal(shutdown.canCloseJournal,false);assert.equal(shutdown.pendingLocalOperations,1);release({stopped:true,evidenceRef:'late-stop'});await tick();assert.equal((await f.manager.shutdown()).canCloseJournal,true);assert.equal(f.journal.workflows.reconciliation(step.executionId),undefined);assert.equal(f.journal.workflows.get(run.runId).revision,run.revision);}
 finally{release?.({stopped:true,evidenceRef:'late-stop'});await f.manager.shutdown();f.journal.close();}
});

test('receipt insert fault rolls back revision/event/tombstone together and permits exact retry',async()=>{
 const f=await handoffFixture(),raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId);raw.exec("CREATE TRIGGER fixture_reconciliation_failure BEFORE INSERT ON workflow_step_reconciliations BEGIN SELECT RAISE(ABORT,'SYNTHETIC_RECONCILIATION_FAILURE'); END;");assert.throws(()=>f.journal.workflows.reconcileUnlaunched(step.executionId,plan.planHash,receipt),/SYNTHETIC_RECONCILIATION_FAILURE/);assert.equal(f.journal.workflows.get(run.runId).revision,run.revision);assert.equal(f.journal.workflows.reconciliation(step.executionId),undefined);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM workflow_run_events WHERE run_id=? AND revision=?').get(run.runId,run.revision+1)!['n'],0);raw.exec('DROP TRIGGER fixture_reconciliation_failure');assert.equal(f.journal.workflows.reconcileUnlaunched(step.executionId,plan.planHash,receipt).revision,run.revision+1);assert.throws(()=>raw.exec('DELETE FROM workflow_step_reconciliations'),/IMMUTABLE/);}
 finally{raw.close();await f.manager.shutdown();f.journal.close();}
});

test('archived/unbound stale worker remains eligible for withdrawal without becoming launchable',async()=>{
 const f=await handoffFixture();try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),binding=f.registry.activeBinding(step.agentId)!;f.registry.unbind(step.agentId,binding.id);const agent=f.registry.getAgent(step.agentId);f.registry.archiveAgent(agent.id,agent.revision);const plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId),after=await f.coordinator.reconcileUnlaunched(plan,approval,stopped);assert.deepEqual(after.state,run.state);assert.throws(()=>f.plan(after,step.agentId),/UNAVAILABLE/);await assert.rejects(collect(f.coordinator.execute(step,'Synthetic workflow step')),/RECONCILED/);}
 finally{await f.manager.shutdown();f.journal.close();}
});

test('genuine schema15 migration retains existing reservation and adds immutable operator audit without backfill',async()=>{
 const f=await handoffFixture(),run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst);await f.manager.shutdown();f.journal.close();const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('DROP TABLE workflow_step_reconciliations; PRAGMA user_version=15');raw.close();const db=new SQLiteExecutionJournal(f.directory);try{assert.equal(db.workflows.reconciliation(step.executionId),undefined);assert.equal(db.workflows.step(step.executionId).stepHash,step.stepHash);const plan=db.workflows.planUnlaunchedReconciliation(step.executionId),after=db.workflows.reconcileUnlaunched(step.executionId,plan.planHash,receipt);assert.equal(after.revision,run.revision+1);assert.equal(db.get(step.executionId),undefined);assert.deepEqual(after.state,run.state);}finally{db.close();}
});
