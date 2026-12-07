import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioReadService,createStudioBridge} from '@agent-studio/studio';
import type {StudioTaskView,StudioReadRequest} from '@agent-studio/studio';
import {workflowFixture} from './workflow-persistence-helpers.ts';
import {interruptedWorkflowFixture,recoveryReceipt} from './workflow-completion-helpers.ts';
const request=(runId:string)=>({requestId:'task-view',kind:'task' as const,runId});
function detail(service:StudioReadService,runId:string):StudioTaskView{const response=service.handle(request(runId));assert.equal(response.ok,true);if(!response.ok||response.kind!=='task')throw Error('EXPECTED_TASK');return response.data;}

test('task detail persists task and agent identities after reopen without exposing actor/context or mutating history',async()=>{
 const f=await workflowFixture(),run=f.advance(f.run,{type:'next'});await f.manager.shutdown();f.journal.close();const journal=new SQLiteExecutionJournal(f.directory);try{const service=new StudioReadService(journal,run.projectId),view=detail(service,run.runId);assert.equal(view.taskId,run.taskId);assert.equal(view.agentId,run.agentId);assert.equal(view.eventTotal,1);assert.deepEqual(view.events,[{revision:1,type:'next',nodeId:'analysis'}]);assert.deepEqual(view.steps,[]);assert.equal(view.review,null);assert.equal(view.repositoryVerification,'not-checked');assert.equal(Object.isFrozen(view.events[0]),true);assert.deepEqual(journal.workflows.get(run.runId),run);for(const key of ['actor','context','bindingId','accountId','approvalRef','requirements','permissions'])assert.equal(JSON.stringify(view).includes('"'+key+'"'),false);}finally{journal.close();}
});

test('merge review records exact approved commit while native/merge gates and repository verification remain disabled',async()=>{
 const f=await workflowFixture();try{let run=f.development();run=f.advance(f.advance(run,{type:'completed'}),{type:'completed'});const pending=f.advance(run,{type:'propose-approval',artifactHash:'b'.repeat(64),commitHash:'c'.repeat(40)});const done=f.advance(pending,{type:'approved',proposalHash:pending.approval!.proposalHash,artifactHash:pending.approval!.artifactHash,commitHash:pending.approval!.commitHash!,approvalRef:'PRIVATE_OWNER_REFERENCE'});const view=detail(new StudioReadService(f.journal,done.projectId),done.runId);assert.equal(view.workflow.status,'done');assert.equal(view.review?.decision,'approved');assert.equal(view.review?.purpose,'merge');assert.equal(view.review?.commitHash,'c'.repeat(40));assert.equal(view.review?.proposalHash,pending.approval!.proposalHash);assert.equal(view.workflow.nativeEnabled,false);assert.equal(view.workflow.mergeEnabled,false);assert.equal(view.repositoryVerification,'not-checked');assert.equal(JSON.stringify(view).includes('PRIVATE_OWNER_REFERENCE'),false);}finally{await f.manager.shutdown();f.journal.close();}
});

test('interrupted source and recovery entry show fixed timeline type and closed step without claiming successful execution',async()=>{
 const f=await interruptedWorkflowFixture();try{const plan=f.journal.workflows.planRecovery(f.step.executionId,'enter'),run=f.coordinator.applyRecovery(plan,recoveryReceipt(plan)),view=detail(new StudioReadService(f.journal,run.projectId),run.runId);assert.equal(view.workflow.status,'recovering');assert.equal(view.events.at(-1)?.type,'recovery-enter');assert.equal(view.steps[0]?.executionState,'interrupted');assert.equal(view.steps[0]?.finished,true);assert.equal(view.steps[0]?.cleanupConfirmed,true);assert.equal(view.steps[0]?.reconciled,false);assert.equal(JSON.stringify(view).includes('fixture-worker-stopped'),false);}finally{await f.manager.shutdown();f.journal.close();}
});

test('unknown persisted event type is a fixed marker with no arbitrary event payload reflected',async()=>{
 const f=await workflowFixture(),raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const run=f.advance(f.run,{type:'next'});raw.exec('DROP TRIGGER workflow_events_no_update');raw.prepare('UPDATE workflow_run_events SET event_json=? WHERE run_id=?').run(JSON.stringify({type:'PRIVATE_UNRECOGNIZED_EVENT',diagnostic:'PRIVATE_PAYLOAD'}),run.runId);const view=detail(new StudioReadService(f.journal,run.projectId),run.runId);assert.equal(view.events[0]?.type,'unknown');assert.equal(JSON.stringify(view).includes('PRIVATE_'),false);}finally{raw.close();await f.manager.shutdown();f.journal.close();}
});

test('task inspection holds one transaction snapshot across cursor/history/counts and releases it on success/error',async()=>{
 const f=await workflowFixture(),other=new DatabaseSync(join(f.directory,'execution.sqlite'));other.exec('PRAGMA busy_timeout=0');const original=f.journal.workflows.getProjectRun.bind(f.journal.workflows);let checks=0;try{f.journal.workflows.getProjectRun=(project,run)=>{assert.throws(()=>other.exec('BEGIN IMMEDIATE'),/locked/);checks++;return original(project,run);};detail(new StudioReadService(f.journal,f.run.projectId),f.run.runId);assert.equal(checks,1);other.exec('BEGIN IMMEDIATE;ROLLBACK');f.journal.workflows.getProjectRun=()=>{throw Error('PRIVATE_READ_FAILURE');};assert.deepEqual(new StudioReadService(f.journal,f.run.projectId).handle(request(f.run.runId)),{requestId:'task-view',ok:false,code:'READ_FAILED'});other.exec('BEGIN IMMEDIATE;ROLLBACK');}finally{other.close();await f.manager.shutdown();f.journal.close();}
});

test('task bridge snapshots request, freezes nested data and refuses authority fields before transport',async()=>{
 const f=await workflowFixture();try{const service=new StudioReadService(f.journal,f.run.projectId);let captured:StudioReadRequest|undefined,release!:(v:unknown)=>void;const bridge=createStudioBridge(f.run.projectId,async(_c,r)=>{captured=r;return new Promise(resolve=>release=resolve);}),source=request(f.run.runId),pending=bridge.read(source);source.runId='foreign';assert.equal((captured as {runId:string}).runId,f.run.runId);release(service.handle(captured));const result=await pending;assert.equal(result.ok,true);if(result.ok&&result.kind==='task'){assert.equal(Object.isFrozen(result.data.workflow),true);assert.equal(Object.isFrozen(result.data.steps),true);}let calls=0;const invalid=createStudioBridge(f.run.projectId,async()=>{calls++;});assert.deepEqual(await invalid.read({...request(f.run.runId),command:'git merge'} as unknown as StudioReadRequest),{requestId:null,ok:false,code:'INVALID_REQUEST'});assert.equal(calls,0);}finally{await f.manager.shutdown();f.journal.close();}
});
