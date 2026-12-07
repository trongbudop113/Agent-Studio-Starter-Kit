import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {completionFixture,interruptedWorkflowFixture,recoveryReceipt} from './workflow-completion-helpers.ts';
import {workflowControls} from './workflow-handoff-helpers.ts';
import {collect} from './helpers.ts';

test('full controlled analysis/review/development/QA/exact-commit approval/done through actual fake core executions',async()=>{
 const f=await completionFixture();try{
  let run=f.advance(f.run,{type:'next'});const executions:string[]=[];
  for(const agent of [f.agents.analyst,f.agents.developer,f.agents.tester]){const result=await f.work(run,agent);executions.push(result.step.executionId);run=result.run;const db=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(db.workflows.get(run.runId),run);assert.equal(db.get(result.step.executionId)?.state,'completed');assert.equal(db.memory.inputPin(result.step.executionId)?.inputHash,result.step.inputHash);}finally{db.close();}if(run.state.nodeId==='analysis-review')run=f.approved(run);}
  assert.equal(run.state.nodeId,'approval');assert.throws(()=>f.advance(run,{type:'approved',artifactHash:'a'.repeat(64),commitHash:'b'.repeat(40),approvalRef:'fixture-owner'}),/MISMATCH/);
  run=f.approved(run);assert.equal(run.state.nodeId,'done');assert.equal(executions.length,3);assert.throws(()=>f.plan(run,f.agents.developer),/NOT_WORK/);assert.equal((await f.manager.shutdown()).canCloseJournal,true);
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('three controlled development/QA failure loops survive reopen and cannot launch a fourth fix attempt',async()=>{
 const f=await completionFixture();let launches=0;const execute=f.fake.execute.bind(f.fake);f.fake.execute=r=>{launches++;return execute(r);};
 try{let run=f.advance(f.run,{type:'next'});run=f.approved((await f.work(run,f.agents.analyst)).run);
  for(let attempt=1;attempt<=3;attempt++){run=(await f.work(run,f.agents.developer)).run;run=(await f.work(run,f.agents.tester,'qa-failed')).run;assert.equal(run.state.counters.qaFailures,attempt);assert.equal(run.state.nodeId,attempt===3?'paused-owner':'development');const db=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(db.workflows.get(run.runId).state.counters,run.state.counters);}finally{db.close();}}
  assert.equal(launches,7);assert.throws(()=>f.plan(run,f.agents.developer),/NOT_WORK/);assert.throws(()=>f.advance(run,{type:'completed'}),/TERMINAL/);assert.equal(launches,7);
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('actual SIGKILL enters explicit persisted recovery, validates readback then separately continues same work node',async()=>{
 const f=await completionFixture(),run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),child=fork(fileURLToPath(new URL('./workflow-handoff-worker.mjs',import.meta.url)),[f.directory,step.executionId],{execArgv:[],env:{PATH:'/usr/bin:/bin',TMPDIR:'/private/tmp'},stdio:['ignore','ignore','ignore','ipc']});
 try{
  await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('RECOVERY_CHILD_TIMEOUT')),5000);child.once('message',()=>{clearTimeout(timer);resolve();});child.once('error',reject);child.once('exit',()=>{clearTimeout(timer);reject(Error('RECOVERY_CHILD_EARLY_EXIT'));});});const exit=once(child,'exit');child.kill('SIGKILL');await exit;
  assert.throws(()=>f.journal.workflows.planRecovery(step.executionId,'enter'),/NOT_FENCED/);const fence=new SQLiteExecutionJournal(f.directory,{clock:()=>Date.now()+40000});try{assert.equal(fence.recoverInterrupted(),1);}finally{fence.close();}
  f.journal.workflows.confirmStepCleanup(step.executionId,'fixture-recovery-cleanup');const enter=f.journal.workflows.planRecovery(step.executionId,'enter'),recovering=f.coordinator.applyRecovery(enter,recoveryReceipt(enter));assert.equal(recovering.state.recovery,true);assert.equal(recovering.state.nodeId,'analysis');assert.deepEqual(recovering.state.counters,run.state.counters);assert.throws(()=>f.plan(recovering,f.agents.analyst),/RECOVERY_ACTIVE/);assert.throws(()=>f.advance(recovering,{type:'completed'}),/RECOVERY_ACTIVE/);
  const db=new SQLiteExecutionJournal(f.directory);let resumed;try{assert.equal(db.workflows.get(run.runId).state.recovery,true);const plan=db.workflows.planRecovery(step.executionId,'resume');assert.throws(()=>db.workflows.applyRecovery(step.executionId,'resume',plan.planHash,{...recoveryReceipt(plan),readback:{...plan.readback,requirementsHash:'0'.repeat(64)}}),/READBACK_MISMATCH/);resumed=db.workflows.applyRecovery(step.executionId,'resume',plan.planHash,recoveryReceipt(plan));assert.deepEqual(db.workflows.applyRecovery(step.executionId,'resume',plan.planHash,recoveryReceipt(plan)),resumed);}finally{db.close();}
  assert.equal(resumed.state.recovery,undefined);assert.equal(resumed.state.nodeId,'analysis');const next=f.plan(resumed,f.agents.analyst);assert.equal(next.recoverySourceId,step.executionId);assert.notEqual(next.taskId,step.taskId);await collect(f.coordinator.execute(next,'Synthetic workflow step'));assert.equal(f.finish(next).state.nodeId,'analysis-review');assert.equal(f.journal.get(step.executionId)?.state,'interrupted');
 }finally{if(child.exitCode===null&&child.signalCode===null){const exit=once(child,'exit');child.kill('SIGKILL');await exit;}await f.manager.shutdown();f.journal.close();}
});

test('untrusted recovery cannot upgrade trust and new execution needs fresh explicit sandbox assertion',async()=>{
 const f=await interruptedWorkflowFixture(true);try{let plan=f.journal.workflows.planRecovery(f.step.executionId,'enter');f.coordinator.applyRecovery(plan,recoveryReceipt(plan));plan=f.journal.workflows.planRecovery(f.step.executionId,'resume');const resumed=f.coordinator.applyRecovery(plan,recoveryReceipt(plan));assert.throws(()=>f.plan(resumed,f.agents.analyst),/TRUST_UPGRADE/);const next=f.journal.workflows.planStep(resumed.runId,resumed.revision,{executionId:randomUUID(),agentId:f.agents.analyst,request:'Synthetic workflow step',controls:workflowControls,policy:{trust:'untrusted',externalSandboxVerified:false}});await assert.rejects(collect(f.coordinator.execute(next,'Synthetic workflow step')),/SANDBOX_REQUIRED/);assert.equal(f.journal.get(next.executionId),undefined);}finally{await f.manager.shutdown();f.journal.close();}
});

test('recovery entry SQL failure rolls back source consumption/cursor and source/readback changes fence resume',async()=>{
 const f=await interruptedWorkflowFixture(),db=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const plan=f.journal.workflows.planRecovery(f.step.executionId,'enter');db.exec("CREATE TRIGGER fixture_recovery_failure BEFORE INSERT ON workflow_recovery_entries BEGIN SELECT RAISE(ABORT,'SYNTHETIC_RECOVERY_FAILURE'); END;");assert.throws(()=>f.coordinator.applyRecovery(plan,recoveryReceipt(plan)),/SYNTHETIC_RECOVERY_FAILURE/);assert.equal(f.journal.workflows.get(f.current.runId).revision,f.current.revision);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM workflow_step_finishes WHERE execution_id=?').get(f.step.executionId)!['n'],0);db.exec('DROP TRIGGER fixture_recovery_failure');f.coordinator.applyRecovery(plan,recoveryReceipt(plan));f.journal.memory.put(f.scope,1,{...f.contextVersion.content,requirements:'Changed approved source'});assert.throws(()=>f.journal.workflows.planRecovery(f.step.executionId,'resume'),/SOURCE_CHANGED/);}finally{db.close();await f.manager.shutdown();f.journal.close();}
});

test('genuine schema16 upgrade preserves legacy snapshots and creates no recovery history retroactively',async()=>{
 const f=await completionFixture();await f.manager.shutdown();f.journal.close();const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('DROP TABLE workflow_recovery_resumes; DROP TABLE workflow_recovery_entries; PRAGMA user_version=16');raw.close();const db=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(db.workflows.get(f.run.runId),f.run);const sql=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM workflow_recovery_entries').get()!['n'],0);}finally{sql.close();}}finally{db.close();}
});
