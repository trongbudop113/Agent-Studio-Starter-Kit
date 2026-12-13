import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {agentReportsFixture} from '../../../tests/agent-reports-helpers.ts';
import {collect} from '../../../tests/helpers.ts';
const f=await agentReportsFixture();let j;
try{
 const run=f.create(false);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});
 const step=f.plan(run.runId,'analyst');await collect(f.coordinator.execute(step,'Synthetic verified handoff request'));f.journal.handoffs.offer(f.offerSource(step));
 const hashes=[];let grant=null;
 j=new SQLiteExecutionJournal(f.directory,{...f.options,reports:{...f.options.reports,authorize:plan=>{if(plan.kind==='publish'){hashes.push(plan.contentHash);if(grant===null)grant=plan.contentHash;if(grant!==plan.contentHash)return null;}return {approvalRef:'strict-exact-report-grant'};}}});
 const request=f.request(step.executionId),first=j.reports.publish(request);let second=null,error=null;
 try{second=j.reports.publish(request);}catch(e){error=e.message;}
 const result={scenario:'same report exact retry with unchanged source and exact content-bound approval',returnedSame:JSON.stringify(first)===JSON.stringify(second),error,hashes,sourceUnchanged:true};
 console.log(JSON.stringify(result,null,2));
 if(process.argv.includes('--expect-pass')){assert.equal(result.returnedSame,true);assert.equal(new Set(hashes).size,1);}else{assert.equal(result.returnedSame,false);assert.equal(new Set(hashes).size,2);}
}finally{j?.close();await f.manager.shutdown();f.journal.close();}
