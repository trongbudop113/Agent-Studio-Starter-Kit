import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs';
import {SQLiteExecutionJournal} from '@agent-studio/database';import {agentReportsFixture} from '../../../tests/agent-reports-helpers.ts';import {collect} from '../../../tests/helpers.ts';import {taskHash} from '@agent-studio/agent-core/task-skills';
const f=await agentReportsFixture();let journal,approvedHash=null;const plans=[];
try{
 const run=f.create(false);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});const step=f.plan(run.runId,'analyst');await collect(f.coordinator.execute(step,'Synthetic verified handoff request'));const offer=f.offerSource(step);f.journal.handoffs.offer(offer);
 const authorize=plan=>{plans.push({...plan});if(plan.kind==='publish'){if(approvedHash===null)approvedHash=plan.contentHash;else if(plan.contentHash!==approvedHash)return null;}return {approvalRef:'independent-exact-body-grant'};};
 journal=new SQLiteExecutionJournal(f.directory,{...f.options,reports:{...f.options.reports,authorize}});const request=f.request(step.executionId),body=journal.reports.publish(request);const {approvalRef,...base}=body;assert.equal(taskHash(base),approvedHash);
 const replay=journal.reports.publish(Object.fromEntries(Object.entries(request).reverse()));assert.deepEqual(replay,body);
 const ref=offer.artifacts[0].ref;f.artifacts.set(ref,{...f.artifacts.get(ref),text:'Changed after immutable report publication'});
 assert.deepEqual(journal.reports.publish(request),body,'Lost ACK retry returns identical historic receipt, not new verification');
 assert.equal(journal.reports.get(run.projectId,step.executionId,1).currentEvidence,'unavailable');
 const publishHashes=plans.filter(p=>p.kind==='publish').map(p=>p.contentHash);assert.equal(publishHashes.length,3);assert.equal(new Set(publishHashes).size,1);
 const result={status:'PASS',scope:'Exact persisted-body publish grant remains identical across lost-ACK retry and artifact drift; historical receipt is not current verification',publishHashes,grantHash:approvedHash,currentEvidence:'unavailable',runtimeEffects:0};writeFileSync('phase9/reports/results/qa-replay-grant.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}finally{journal?.close();await f.manager.shutdown();f.journal.close();}
