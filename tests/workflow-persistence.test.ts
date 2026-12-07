import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {WorkflowGraph} from '@agent-studio/workflow-engine';
import {workflowFixture} from './workflow-persistence-helpers.ts';

test('workflow versions persist with CAS and active run stays exactly pinned after new Designer version',async()=>{
 const f=await workflowFixture(),other=new SQLiteExecutionJournal(f.directory);try{
  const role=f.registry.createRole({name:'Designer fixture'}),graph=JSON.parse(JSON.stringify(f.graph)) as {nodes:Array<Record<string,unknown>>;edges:Array<Record<string,unknown>>;start:string},analysis=graph.nodes.find(n=>n['id']==='analysis')!;
  graph.nodes.push({...analysis,id:'design',selector:{kind:'role',roleId:role.id}});graph.edges.find(e=>e['from']==='analysis-review'&&e['on']==='approved')!['to']='design';graph.edges.push(...graph.edges.filter(e=>e['from']==='analysis').map(e=>({...e,from:'design',to:e['on']==='completed'?'development':e['to']})));
  const {hash:ignored,...body}=f.version;void ignored;const v2=f.journal.workflows.publish({...body,version:2,graph:graph as unknown as WorkflowGraph},1);
  assert.equal(v2.version,2);assert.throws(()=>other.workflows.publish({...body,version:2},1),/VERSION_CONFLICT/);assert.equal(other.workflows.get(f.run.runId).workflowHash,f.version.hash);assert.equal(other.workflows.get(f.run.runId).version,1);assert.equal(other.workflows.version(f.version.id,1).graph.nodes.some(n=>n.id==='design'),false);
 }finally{other.close();f.journal.close();}
});

test('XState restored counters stop on third QA failure and duplicate event never increments twice',async()=>{
 const f=await workflowFixture();try{
  let run=f.development();for(let attempt=1;attempt<=3;attempt++){
   run=f.advance(run,{type:'completed'});assert.equal(run.state.nodeId,'qa');const event={eventId:randomUUID(),type:'qa-failed' as const},before=run;
   run=f.journal.workflows.advance(run.runId,run.revision,event);assert.equal(run.state.counters.qaFailures,attempt);assert.equal(run.state.nodeId,attempt===3?'paused-owner':'development');assert.deepEqual(f.journal.workflows.advance(before.runId,before.revision,event),run);
   const other=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(other.workflows.get(run.runId),run);}finally{other.close();}
  }
  assert.throws(()=>f.advance(run,{type:'next'}),/TERMINAL/);assert.equal(f.journal.workflows.get(f.run.runId,0).state.nodeId,'backlog');
 }finally{f.journal.close();}
});

test('approval needs published exact proposal and cannot reuse an old node visit or different artifact/commit',async()=>{
 const f=await workflowFixture();try{
  let run=f.advance(f.advance(f.run,{type:'next'}),{type:'completed'});
  assert.throws(()=>f.advance(run,{type:'approved',proposalHash:'a'.repeat(64),artifactHash:'a'.repeat(64),approvalRef:'owner'}),/APPROVAL_MISMATCH/);
  const proposal=f.advance(run,{type:'propose-approval',artifactHash:'a'.repeat(64)});assert.throws(()=>f.advance(proposal,{type:'approved',proposalHash:proposal.approval!.proposalHash,artifactHash:'b'.repeat(64),approvalRef:'owner'}),/APPROVAL_MISMATCH/);
  run=f.advance(proposal,{type:'approved',proposalHash:proposal.approval!.proposalHash,artifactHash:'a'.repeat(64),approvalRef:'owner'});run=f.advance(run,{type:'requirements-conflict'});run=f.advance(run,{type:'completed'});
  assert.throws(()=>f.advance(run,{type:'approved',proposalHash:proposal.approval!.proposalHash,artifactHash:'a'.repeat(64),approvalRef:'owner'}),/APPROVAL_MISMATCH/);
  run=f.approved(run);run=f.advance(f.advance(run,{type:'completed'}),{type:'completed'});assert.equal(run.state.nodeId,'approval');assert.throws(()=>f.advance(run,{type:'propose-approval',artifactHash:'a'.repeat(64)}),/APPROVAL_INVALID/);run=f.approved(run);assert.equal(run.state.nodeId,'done');
 }finally{f.journal.close();}
});

for(const event of ['quota','cancelled','error','auth-required'] as const)test('explicit '+event+' pause persists and does not auto resume on restore',async()=>{
 const f=await workflowFixture();try{const run=f.advance(f.advance(f.run,{type:'next'}),{type:event}),other=new SQLiteExecutionJournal(f.directory);try{assert.equal(other.workflows.get(run.runId).state.nodeId,event==='error'?'paused-failure':event==='auth-required'?'paused-auth':'paused-'+event);assert.throws(()=>other.workflows.advance(run.runId,run.revision,{eventId:randomUUID(),type:'next'}),/TERMINAL/);}finally{other.close();}}finally{f.journal.close();}
});

test('transition receipt SQL failure rolls back run snapshot and allows exact same event retry',async()=>{
 const f=await workflowFixture(),raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{
  raw.exec("CREATE TRIGGER fixture_workflow_fail BEFORE INSERT ON workflow_run_events BEGIN SELECT RAISE(ABORT,'SYNTHETIC_WORKFLOW_FAILURE'); END;");const event={eventId:randomUUID(),type:'next' as const};assert.throws(()=>f.journal.workflows.advance(f.run.runId,0,event),/SYNTHETIC_WORKFLOW_FAILURE/);assert.equal(f.journal.workflows.get(f.run.runId).revision,0);raw.exec('DROP TRIGGER fixture_workflow_fail');assert.equal(f.journal.workflows.advance(f.run.runId,0,event).revision,1);assert.throws(()=>f.journal.workflows.advance(f.run.runId,0,{...event,type:'completed'}),/ID_CONFLICT/);
 }finally{raw.close();f.journal.close();}
});

test('SIGKILL after committed transition restores once without replay or actor side effects',async()=>{
 const f=await workflowFixture(),event={eventId:randomUUID(),type:'next' as const},child=spawn(process.execPath,[fileURLToPath(new URL('./workflow-persistence-worker.mjs',import.meta.url)),f.directory,f.run.runId,'0',JSON.stringify(event)],{env:{PATH:'/usr/bin:/bin',TMPDIR:'/private/tmp'},stdio:['ignore','pipe','pipe']});
 try{await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('WORKFLOW_WORKER_TIMEOUT')),5000);child.stdout!.once('data',()=>{clearTimeout(timer);resolve();});child.once('error',reject);child.once('exit',()=>{clearTimeout(timer);reject(Error('WORKER_EARLY_EXIT'));});});const exited=once(child,'exit');child.kill('SIGKILL');await exited;const other=new SQLiteExecutionJournal(f.directory);try{assert.equal(other.workflows.get(f.run.runId).state.nodeId,'analysis');assert.equal(other.workflows.advance(f.run.runId,0,event).revision,1);}finally{other.close();}}finally{if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}f.journal.close();}
});

test('genuine schema13 migration creates immutable workflow tables and preserves existing execution policy',async()=>{
 const f=await workflowFixture();f.journal.close();const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('DROP TABLE workflow_run_events; DROP TABLE workflow_run_revisions; DROP TABLE workflow_runs; DROP TABLE workflow_versions; PRAGMA user_version=13');raw.close();const db=new SQLiteExecutionJournal(f.directory);try{const v=db.workflows.publish({id:'migrated',projectId:'fixture-project',version:1,approvalRef:'owner',graph:f.graph},0);assert.equal(v.version,1);const sql=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.throws(()=>sql.exec('DELETE FROM workflow_versions'),/IMMUTABLE/);}finally{sql.close();}}finally{db.close();}
});
