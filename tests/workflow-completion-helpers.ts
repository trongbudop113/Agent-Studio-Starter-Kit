import {randomUUID} from 'node:crypto';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {hash} from '@agent-studio/memory-engine';
import {handoffFixture,workflowControls} from './workflow-handoff-helpers.ts';
import {collect} from './helpers.ts';
import type {WorkflowRun,WorkflowRecoveryPlan} from '@agent-studio/database';
export const recoveryReceipt=(plan:WorkflowRecoveryPlan)=>({approvalRef:'fixture-owner-recovery',supervisorRef:'fixture-worker-stopped',sideEffectsRef:'fixture-effects-reviewed',cleanupRef:'fixture-recovery-cleanup',readback:plan.readback});
export async function completionFixture(){
 const f=await handoffFixture();
 const work=async(run:WorkflowRun,agentId:string,decision:'completed'|'qa-failed'|'requirements-conflict'='completed')=>{const step=f.plan(run,agentId);await collect(f.coordinator.execute(step,'Synthetic workflow step'));return {step,run:f.finish(step,decision)};};
 return {...f,work};
}
/** Admitted metadata fixture; the real SIGKILL path is tested separately. */
export async function interruptedWorkflowFixture(untrusted=false){
 const f=await handoffFixture(),run=f.advance(f.run,{type:'next'}),step=f.journal.workflows.planStep(run.runId,run.revision,{executionId:randomUUID(),agentId:f.agents.analyst,request:'Synthetic workflow step',controls:workflowControls,policy:{trust:untrusted?'untrusted':'trusted-fixture',externalSandboxVerified:untrusted}}),selection=f.registry.selection(step.agentId),context={executionId:step.executionId,projectId:step.projectId,taskId:step.taskId,agentId:step.agentId,bindingId:selection.binding.id,accountId:selection.account.id,providerId:selection.account.providerId},profile={id:selection.account.profileId,providerId:'fake'},input=f.journal.prepareInput(context,f.journal.workflows.stepInput(run.runId,'Synthetic workflow step'));
 const lease=f.journal.begin(context,{...f.fake.capabilities(),sandbox:untrusted},5000,profile,hash(input.input),step.controls,step.policy,step.rulePin,input.freshContext,{executionId:step.executionId,stepHash:step.stepHash});
 f.journal.append(lease,{executionId:step.executionId,sequence:1,timestamp:new Date().toISOString(),type:'started'},'running',null);
 const fence=new SQLiteExecutionJournal(f.directory,{clock:()=>Date.now()+40000});try{fence.recoverInterrupted();}finally{fence.close();}
 f.journal.workflows.confirmStepCleanup(step.executionId,'fixture-recovery-cleanup');
 return {...f,current:run,step,context,profile,lease};
}
