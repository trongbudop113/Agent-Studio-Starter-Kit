import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import {RuleHostGateway} from '@agent-studio/provider-headless';
import {hash} from '@agent-studio/memory-engine';
import {handoffFixture,workflowControls} from './workflow-handoff-helpers.ts';
import {collect,temporary} from './helpers.ts';
import {denyHostPolicy} from './host-rule-helpers.ts';
import {workflowFixture} from './workflow-persistence-helpers.ts';

test('controlled workflow executes role-selected child through core with exact pin/ceiling and durable typed handoff',async()=>{
 const f=await handoffFixture();let seen='';const execute=f.fake.execute.bind(f.fake);f.fake.execute=request=>{seen=request.input;assert.equal(request.workflow?.nodeId,'analysis');assert.equal(request.workflow.permissions.write,'deny');assert.equal(f.journal.rules.execution(request.executionId)?.hash,request.rules?.hash);return execute(request);};
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst);assert.notEqual(step.taskId,run.taskId);assert.equal(step.rootTaskId,run.taskId);await collect(f.coordinator.execute(step,'Synthetic workflow step'));assert.equal(f.journal.workflows.get(run.runId).revision,run.revision);const after=f.finish(step);assert.equal(after.state.nodeId,'analysis-review');const frame=JSON.parse(seen);assert.equal(frame.context.content.requirements,f.contextVersion.content.requirements);assert.deepEqual(frame.context.content.decisions,f.contextVersion.content.decisions);assert.equal(JSON.parse(frame.request).previousHandoff,null);assert.deepEqual(f.finish(step),after);const reopened=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(reopened.workflows.get(run.runId),after);}finally{reopened.close();}}
 finally{await f.manager.shutdown();f.journal.close();}
});

test('next worker receives prior handoff metadata, new role context and mandatory parent decisions',async()=>{
 const f=await handoffFixture();let seen='';const execute=f.fake.execute.bind(f.fake);f.fake.execute=r=>{seen=r.input;return execute(r);};
 try{const analysis=f.advance(f.run,{type:'next'}),first=f.plan(analysis,f.agents.analyst);await collect(f.coordinator.execute(first,'Synthetic workflow step'));let run=f.finish(first);run=f.approved(run);const dev=f.plan(run,f.agents.developer);await collect(f.coordinator.execute(dev,'Synthetic workflow step'));const frame=JSON.parse(seen),incoming=JSON.parse(frame.request).previousHandoff;assert.equal(incoming.executionId,first.executionId);assert.deepEqual(incoming.evidence.tests,f.evidence.tests);assert.equal(frame.context.source.agentId,f.agents.developer);assert.equal(f.finish(dev).state.nodeId,'qa');assert.equal(f.journal.memory.latest(f.scope)?.hash,f.contextVersion.hash);}
 finally{await f.manager.shutdown();f.journal.close();}
});

test('metadata advance, parent execution, wrong selector and direct child execution cannot bypass controlled steps',async()=>{
 const f=await handoffFixture();try{const run=f.advance(f.run,{type:'next'});assert.throws(()=>f.advance(run,{type:'completed'}),/HANDOFF_REQUIRED/);assert.throws(()=>f.plan(run,f.agents.developer),/SELECTOR_MISMATCH/);const step=f.plan(run,f.agents.analyst);await assert.rejects(collect(f.manager.execute({executionId:step.executionId,agentId:step.agentId,projectId:step.projectId,taskId:step.taskId,input:'fake',rulePin:step.rulePin,controls:workflowControls,trust:'trusted-fixture',externalSandboxVerified:false})),/STEP_PIN_REQUIRED/);assert.equal(f.journal.get(step.executionId),undefined);assert.throws(()=>f.plan(run,f.agents.analyst),/ALREADY_RESERVED/);assert.throws(()=>f.coordinator.finish(step.runId,step.revision,{executionId:step.executionId,sequence:1,decision:'completed',evidence:f.evidence}),/NOT_TERMINAL/);}
 finally{await f.manager.shutdown();f.journal.close();}
});

test('parent context mutation during capabilities await fences child before provider launch',async()=>{
 const f=await handoffFixture();let release!:()=>void,entered!:()=>void,launches=0;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r),caps=f.fake.capabilities();
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst);(f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};f.fake.execute=async function*(){launches++;};const pending=collect(f.coordinator.execute(step,'Synthetic workflow step')).catch(e=>e);await started;f.journal.memory.put(f.scope,1,{...f.contextVersion.content,requirements:'New authoritative requirements'});release();assert.match(String(await pending),/AUTHORITY_CHANGED/);assert.equal(launches,0);assert.equal(f.journal.get(step.executionId),undefined);}
 finally{release?.();await f.manager.shutdown();f.journal.close();}
});

test('node ceiling blocks host actions and durable ledger even when global rules and host floor allow',async()=>{
 const f=await handoffFixture();let checked=false;f.fake.execute=async function*(r){const g=new RuleHostGateway({execution:{executionId:r.executionId,projectId:r.projectId,taskId:r.taskId},rules:r.rules!,expectedHash:r.rules!.hash,workflow:r.workflow!,workspace:temporary('workflow-ceiling-'),tools:'allowed',policy:{...denyHostPolicy,write:'allow'},commandIds:[],origins:[],ledger:f.journal.actions,requireDurableLedger:true});await assert.rejects(g.dispatch({executionId:r.executionId,actionId:'denied-write',kind:'write',path:'result.txt',text:'fixture'},r.signal),/PERMISSION_DENIED/);assert.throws(()=>f.journal.actions.reserve({executionId:r.executionId,actionId:'raw-denied',kind:'write',effectiveHash:r.rules!.hash,effectHash:hash('fixture')}),/WORKFLOW_PERMISSION_DENIED/);checked=true;yield {executionId:r.executionId,sequence:1,timestamp:new Date().toISOString(),type:'started'};yield {executionId:r.executionId,sequence:2,timestamp:new Date().toISOString(),type:'completed'};};
 try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst);await collect(f.coordinator.execute(step,'Synthetic workflow step'));assert.equal(checked,true);assert.equal(f.finish(step).state.nodeId,'analysis-review');}
 finally{await f.manager.shutdown();f.journal.close();}
});

for(const scenario of ['quota','hang','error'] as const)test('journal '+scenario+' outcome routes controlled workflow and never accepts caller success',async()=>{
 const f=await handoffFixture({scenario});try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst);if(scenario==='hang'){const stream=f.coordinator.execute(step,'Synthetic workflow step')[Symbol.asyncIterator]();await stream.next();assert.equal(f.coordinator.cancel(step.executionId),true);await collect({[Symbol.asyncIterator]:()=>stream});}else await collect(f.coordinator.execute(step,'Synthetic workflow step'));const after=f.finish(step);assert.equal(after.state.nodeId,scenario==='quota'?'paused-quota':scenario==='hang'?'paused-cancelled':'paused-failure');assert.throws(()=>f.advance(after,{type:'next'}),/TERMINAL/);assert.equal(f.journal.get(step.executionId)?.state,scenario==='quota'?'paused_quota':scenario==='hang'?'cancelled':'failed');}
 finally{await f.manager.shutdown();f.journal.close();}
});

test('handoff requires matching artifact evidence/context and confirmed local cleanup, SQL fault rolls back all cursor changes',async()=>{
 const f=await handoffFixture(),raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst);await collect(f.coordinator.execute(step,'Synthetic workflow step'));assert.throws(()=>f.coordinator.finish(run.runId,run.revision,{executionId:step.executionId,sequence:f.journal.get(step.executionId)!.lastSequence,decision:'completed',evidence:{...f.evidence,requirementsHash:'0'.repeat(64)}}),/CONTEXT_CHANGED/);raw.exec("CREATE TRIGGER fixture_finish_failure BEFORE INSERT ON workflow_step_finishes BEGIN SELECT RAISE(ABORT,'SYNTHETIC_FINISH_FAILURE'); END;");assert.throws(()=>f.finish(step),/SYNTHETIC_FINISH_FAILURE/);assert.equal(f.journal.workflows.get(run.runId).revision,run.revision);raw.exec('DROP TRIGGER fixture_finish_failure');assert.equal(f.finish(step).state.nodeId,'analysis-review');}
 finally{raw.close();await f.manager.shutdown();f.journal.close();}
});

test('actual child SIGKILL leaves workflow cursor unchanged until source fence and explicit supervisor cleanup',async()=>{
 const f=await handoffFixture(),run=f.advance(f.run,{type:'next'}),step=f.plan(run,f.agents.analyst),child=fork(fileURLToPath(new URL('./workflow-handoff-worker.mjs',import.meta.url)),[f.directory,step.executionId],{execArgv:[],env:{PATH:'/usr/bin:/bin',TMPDIR:'/private/tmp'},stdio:['ignore','ignore','ignore','ipc']});
 try{
  await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('WORKFLOW_CHILD_TIMEOUT')),5000);child.once('message',()=>{clearTimeout(timer);resolve();});child.once('error',reject);child.once('exit',()=>{clearTimeout(timer);reject(Error('WORKFLOW_CHILD_EARLY_EXIT'));});});const exit=once(child,'exit');child.kill('SIGKILL');await exit;
  assert.equal(f.journal.workflows.get(run.runId).revision,run.revision);assert.throws(()=>f.plan(run,f.agents.analyst),/RESERVED/);assert.throws(()=>f.finish(step),/NOT_TERMINAL/);
  const recovered=new SQLiteExecutionJournal(f.directory,{clock:()=>Date.now()+40000});try{assert.equal(recovered.recoverInterrupted(),1);assert.equal(recovered.get(step.executionId)?.state,'interrupted');assert.throws(()=>f.finish(step),/CLEANUP_UNCONFIRMED/);recovered.workflows.confirmStepCleanup(step.executionId,'fixture-supervisor-stopped');const after=recovered.workflows.finishStep(run.runId,run.revision,{executionId:step.executionId,sequence:1,decision:'completed',evidence:f.evidence,cleanupRef:'fixture-supervisor-stopped'});assert.equal(after.state.nodeId,'paused-failure');assert.equal(after.revision,run.revision+1);}finally{recovered.close();}
 }finally{if(child.exitCode===null&&child.signalCode===null){const exit=once(child,'exit');child.kill('SIGKILL');await exit;}await f.manager.shutdown();f.journal.close();}
});

test('genuine schema14 absence migrates15 without silently controlling existing metadata runs',async()=>{
 const f=await workflowFixture();await f.manager.shutdown();f.journal.close();const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('DROP TABLE workflow_step_finishes; DROP TABLE workflow_step_cleanup; DROP TABLE workflow_step_admissions; DROP TABLE workflow_steps; DROP TABLE workflow_controlled_runs; PRAGMA user_version=14');raw.close();
 const db=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(db.workflows.get(f.run.runId),f.run);const next=db.workflows.advance(f.run.runId,0,{eventId:randomUUID(),type:'next'});assert.equal(next.state.nodeId,'analysis');db.workflows.enableControlled(next.runId,next.revision);assert.throws(()=>db.workflows.advance(next.runId,next.revision,{eventId:randomUUID(),type:'completed'}),/HANDOFF_REQUIRED/);const sql=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.throws(()=>sql.exec('DELETE FROM workflow_controlled_runs'),/IMMUTABLE/);}finally{sql.close();}}finally{db.close();}
});
