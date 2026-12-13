import {DatabaseSync} from 'node:sqlite';import {randomUUID} from 'node:crypto';import {join} from 'node:path';import {writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
import {agentReportsFixture} from '../../../tests/agent-reports-helpers.ts';import {collect} from '../../../tests/helpers.ts';import {taskHash} from '@agent-studio/agent-core/task-skills';
const records=[];
for(const field of ['project','agent','childTask','id','digest']){
 const f=await agentReportsFixture();let db;
 try{
  const run=f.create(false);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});const step=f.plan(run.runId,'analyst');await collect(f.coordinator.execute(step,'Synthetic verified handoff request'));f.journal.handoffs.offer(f.offerSource(step));
  db=new DatabaseSync(join(f.directory,'execution.sqlite'));
  const values=[randomUUID(),step.projectId,step.agentId,step.taskId,step.executionId,1,taskHash('synthetic-checkpoint'),1,step.contextHash];
  if(field==='project')values[1]=randomUUID();if(field==='agent')values[2]=randomUUID();if(field==='childTask')values[3]=run.taskId;if(field==='id')values[0]='invalid checkpoint id';if(field==='digest')values[6]='not-a-digest';
  assert.notEqual(step.taskId,run.taskId,'Fixture must distinguish actual child task from root task');
  db.prepare('INSERT INTO memory_checkpoints VALUES (?,?,?,?,?,?,?,?,?)').run(...values);
  let denied=false,reason='';try{f.reports.publish(f.request(step.executionId));}catch(error){denied=true;reason=error.message;}
  assert.equal(denied,true,field);if(['project','agent','childTask'].includes(field))assert.equal(reason,'REPORT_CHECKPOINT_SCOPE');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM agent_reports').get().n,0);
  records.push({field,status:'PASS',denied,reason});
 }finally{db?.close();await f.manager.shutdown();f.journal.close();}
}
const report={status:'PASS',scope:'Synthetic manual checkpoint-row corruption integrity probes; no external SQL/OS authority claim',records};writeFileSync('phase9/reports/results/qa-checkpoint-scope.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
