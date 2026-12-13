import {createHash} from 'node:crypto';
import type {SQLiteExecutionJournal,WorkflowStep,WorkflowHandoff,WorkflowRun,UnlaunchedStepPlan,WorkflowRecoveryPlan,WorkflowRecoveryReceipt} from '@agent-studio/database';
import type {AccountManager} from '@agent-studio/account-manager';
import {validId} from '@agent-studio/provider-sdk';
import type {AgentEvent} from '@agent-studio/provider-sdk';
export type UnlaunchedSupervisor=(plan:UnlaunchedStepPlan,signal:AbortSignal)=>Promise<Readonly<{stopped:boolean;evidenceRef:string}>>;
/** Explicit one-step execution. Never schedules a loop, account fallback or merge.
 * Completion requires separate trusted handoff and observed local cleanup.
 */
export class WorkflowCoordinator {
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly manager:AccountManager){if(!manager.usesJournal(journal))throw Error('WORKFLOW_JOURNAL_MISMATCH');}
 usesJournal(journal:SQLiteExecutionJournal):boolean{return this.journal===journal;}
 async *execute(source:WorkflowStep,request:string,signal?:AbortSignal,admissionGuard?:()=>boolean):AsyncGenerator<AgentEvent>{
  const step=this.journal.workflows.step(source.executionId);if(step.stepHash!==source.stepHash||createHash('sha256').update(request).digest('hex')!==step.requestHash)throw Error('WORKFLOW_STEP_MISMATCH');
  this.journal.workflows.assertStepUnreconciled(step.executionId);
  const input=this.journal.workflows.stepInput(step.runId,request,step.executionId);
  for await(const event of this.manager.execute({executionId:step.executionId,taskId:step.taskId,projectId:step.projectId,agentId:step.agentId,input,...(step.skills?{skills:step.skills}:{}),rulePin:step.rulePin,workflowStep:{executionId:step.executionId,stepHash:step.stepHash},controls:step.controls,trust:step.policy.trust,externalSandboxVerified:step.policy.externalSandboxVerified,...(admissionGuard?{admissionGuard}:{}),...(signal?{signal}:{})}))yield event;
  if(await this.manager.confirmExecutionIdle(step.executionId))this.journal.workflows.confirmStepCleanup(step.executionId,'local-'+step.executionId);
 }
 finish(runId:string,revision:number,handoff:Omit<WorkflowHandoff,'cleanupRef'>):WorkflowRun{
  return this.journal.workflows.finishStep(runId,revision,{...handoff,cleanupRef:'local-'+handoff.executionId});
 }
 applyRecovery(plan:WorkflowRecoveryPlan,receipt:WorkflowRecoveryReceipt):WorkflowRun{return this.journal.workflows.applyRecovery(plan.sourceExecutionId,plan.stage,plan.planHash,receipt);}
 cancel(executionId:string):boolean{return this.manager.cancel(executionId);}
 async reconcileUnlaunched(source:UnlaunchedStepPlan,approvalRef:string,confirmStopped:UnlaunchedSupervisor,options:{signal?:AbortSignal;timeoutMs?:number;beforeCommit?:(plan:UnlaunchedStepPlan)=>boolean}={}):Promise<WorkflowRun>{
  if(!source||typeof source!=='object'||Array.isArray(source)||Object.keys(source).some(k=>!['executionId','runId','revision','nodeId','stepHash','planHash'].includes(k))||!validId(approvalRef)||typeof confirmStopped!=='function'||options.signal!==undefined&&!(options.signal instanceof AbortSignal))throw Error('WORKFLOW_RECONCILIATION_INVALID');
  const timeoutMs=options.timeoutMs??5000;if(!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000||options.beforeCommit!==undefined&&typeof options.beforeCommit!=='function')throw Error('WORKFLOW_RECONCILIATION_INVALID');
  const plan=Object.freeze({executionId:source.executionId,runId:source.runId,revision:source.revision,nodeId:source.nodeId,stepHash:source.stepHash,planHash:source.planHash}),approval=approvalRef,supervisor=confirmStopped,signal=options.signal,guard=options.beforeCommit;
  if(signal?.aborted)throw Error('WORKFLOW_RECONCILIATION_CANCELLED');
  const old=this.journal.workflows.reconciliation(plan.executionId);
  if(old){const step=this.journal.workflows.step(plan.executionId);if(old.planHash!==plan.planHash||old.stepHash!==plan.stepHash||old.runId!==plan.runId||old.sourceRevision!==plan.revision||step.nodeId!==plan.nodeId)throw Error('WORKFLOW_RECONCILIATION_CONFLICT');}
  else{const current=this.journal.workflows.planUnlaunchedReconciliation(plan.executionId);if(JSON.stringify(current)!==JSON.stringify(plan))throw Error('WORKFLOW_RECONCILIATION_PLAN_CHANGED');}
  const controller=new AbortController(),release=this.manager.trackPreparation(controller),cancel=()=>controller.abort('caller');signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();
  const deadline=performance.now()+timeoutMs,timer=setTimeout(()=>controller.abort('deadline'),timeoutMs);let settled=false;
  const check=()=>{if(performance.now()>=deadline&&!controller.signal.aborted)controller.abort('deadline');if(controller.signal.aborted)throw Error(controller.signal.reason==='deadline'?'WORKFLOW_RECONCILIATION_DEADLINE':'WORKFLOW_RECONCILIATION_CANCELLED');};
  const pending=Promise.resolve().then(()=>{check();return supervisor(plan,controller.signal);}).then(value=>{settled=true;return value;},()=>{settled=true;throw Error('WORKFLOW_SUPERVISOR_FAILED');});
  const bounded=new Promise<Readonly<{stopped:boolean;evidenceRef:string}>>((resolve,reject)=>{
   const abort=()=>{controller.signal.removeEventListener('abort',abort);reject(Error('WORKFLOW_RECONCILIATION_ABORTED'));};
   pending.then(value=>{controller.signal.removeEventListener('abort',abort);resolve(value);},error=>{controller.signal.removeEventListener('abort',abort);reject(error);});
   if(controller.signal.aborted)abort();else controller.signal.addEventListener('abort',abort,{once:true});
  });
  try{
   const result=await bounded;check();let evidenceRef:string;
   try{if(!result||typeof result!=='object'||Array.isArray(result)||Object.keys(result).some(k=>!['stopped','evidenceRef'].includes(k)))throw Error();const stopped=result.stopped,evidence=result.evidenceRef;if(stopped!==true||!validId(evidence))throw Error();evidenceRef=evidence;}catch{throw Error('WORKFLOW_SUPERVISOR_NOT_STOPPED');}
   if(guard){let accepted:unknown;try{accepted=guard(plan);}catch{throw Error('WORKFLOW_RECONCILIATION_GUARD_REJECTED');}if(accepted!==true){if(accepted instanceof Promise)void accepted.catch(()=>{});throw Error('WORKFLOW_RECONCILIATION_GUARD_REJECTED');}}
   check();
   return this.journal.workflows.reconcileUnlaunched(plan.executionId,plan.planHash,{approvalRef:approval,supervisorRef:evidenceRef,evidenceRef});
  }catch(error){if(controller.signal.aborted)check();throw error;}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);release(settled);if(!settled)void pending.then(()=>release(true),()=>release(true));}
 }
}
