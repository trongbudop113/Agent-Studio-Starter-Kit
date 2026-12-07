import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {soloFixture} from '../../../tests/solo-helpers.ts';
import {workflowControls} from '../../../tests/workflow-handoff-helpers.ts';
import {collect} from '../../../tests/helpers.ts';
const f=await soloFixture({scenario:'hang'});
try{
 const solo=f.create(),step=f.plan(solo.runId),stream=f.coordinator.execute(step,'Synthetic solo task')[Symbol.asyncIterator]();await stream.next();
 const fence=new SQLiteExecutionJournal(f.directory,{skills:{},solo:{},clock:()=>Date.now()+40000});try{assert.equal(fence.recoverInterrupted(),1);}finally{fence.close();}
 f.coordinator.cancel(step.executionId);try{await stream.return(undefined);}catch(e){assert.match(String(e),/STALE_EXECUTION_LEASE/);}
 assert.equal(f.journal.get(step.executionId)?.state,'interrupted');assert.equal(await f.fake.waitForIdle({providerId:'fake',id:f.registry.getAccount(step.accountId).profileId},1000),true);f.journal.workflows.confirmStepCleanup(step.executionId,'synthetic-solo-stopped');
 const receipt=(plan:ReturnType<typeof f.journal.workflows.planRecovery>)=>({approvalRef:'synthetic-owner',supervisorRef:'synthetic-supervisor',sideEffectsRef:'synthetic-readback',cleanupRef:'synthetic-solo-stopped',readback:plan.readback});
 let plan=f.journal.workflows.planRecovery(step.executionId,'enter');f.coordinator.applyRecovery(plan,receipt(plan));
 const reopen=new SQLiteExecutionJournal(f.directory,{skills:{},solo:{}});let resumed;try{plan=reopen.workflows.planRecovery(step.executionId,'resume');resumed=reopen.workflows.applyRecovery(step.executionId,'resume',plan.planHash,receipt(plan));assert.equal(reopen.solo!.get(solo.runId)?.hash,solo.hash);}finally{reopen.close();}
 const next=f.journal.workflows.planStep(resumed.runId,resumed.revision,{executionId:randomUUID(),agentId:solo.agentId,request:'Synthetic solo task',controls:workflowControls,policy:{trust:'trusted-fixture',externalSandboxVerified:false}});assert.equal(next.recoverySourceId,step.executionId);assert.equal(next.agentId,solo.agentId);assert.equal(next.roleId,solo.roleId);assert.equal(f.journal.skills!.step(next.executionId)?.selected[0]?.hash,f.journal.skills!.step(step.executionId)?.selected[0]?.hash);
 f.fake.execute=async function*(r){yield {executionId:r.executionId,sequence:1,timestamp:new Date().toISOString(),type:'started'};yield {executionId:r.executionId,sequence:2,timestamp:new Date().toISOString(),type:'completed'};};await collect(f.coordinator.execute(next,'Synthetic solo task'));assert.equal(f.finish(next).state.nodeId,'solo-output-complete');console.log('SOLO_RECOVERY_PASS');
}finally{await f.manager.shutdown();f.journal.close();}
