import {createHash} from 'node:crypto';
import type {SQLiteExecutionJournal,StepReconciliation} from '@agent-studio/database';
import type {WorkflowCoordinator,UnlaunchedSupervisor} from '@agent-studio/runtime';
import type {StudioProjectHost} from './projects.js';
import {normalizeReconcileRequest,normalizeOperatorReceipt,normalizeOperatorView} from './operator.js';
import type {StudioReconcileRequest,StudioOperatorReceipt,StudioOperatorView} from './operator.js';
export interface StudioOperatorHost {readonly coordinator:WorkflowCoordinator;readonly confirmStopped:UnlaunchedSupervisor;readonly timeoutMs?:number}
/** Trusted main-only composition. A configured hook is not evidence of OS stop/owner identity. */
export class StudioOperatorService {
 readonly #driver:StudioOperatorHost|undefined;#active=false;#pending=0;
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly host:StudioProjectHost,driver?:StudioOperatorHost){
  if(driver){if(!driver.coordinator.usesJournal(journal)||typeof driver.confirmStopped!=='function'||driver.timeoutMs!==undefined&&(!Number.isSafeInteger(driver.timeoutMs)||driver.timeoutMs<1||driver.timeoutMs>60000))throw Error('OPERATOR_HOST_INVALID');this.#driver=Object.freeze({coordinator:driver.coordinator,confirmStopped:driver.confirmStopped,timeoutMs:driver.timeoutMs??5000});}
 }
 #approval(request:StudioReconcileRequest):string{return 'desktop-op-'+createHash('sha256').update(JSON.stringify({projectId:this.projectId,request})).digest('hex');}
 #receipt(audit:StepReconciliation):StudioOperatorReceipt{const step=this.journal.workflows.getProjectStep(this.projectId,audit.runId,audit.executionId);if(!step)throw Error('OPERATOR_NOT_FOUND');return normalizeOperatorReceipt({projectId:this.projectId,runId:audit.runId,executionId:audit.executionId,nodeId:step.nodeId,sourceRevision:audit.sourceRevision,targetRevision:audit.targetRevision,stepHash:audit.stepHash,planHash:audit.planHash,receiptHash:audit.receiptHash,ownerVerified:false,externalStopVerified:false,nativeEnabled:false,mergeEnabled:false},this.projectId,audit.runId);}
 lookup(raw:StudioReconcileRequest):StudioOperatorReceipt|undefined{
  const request=normalizeReconcileRequest(raw);this.host.authorize(this.projectId);const audit=this.journal.workflows.operatorReceipt(this.projectId,request.runId,request.executionId);if(!audit)return undefined;
  if(audit.planHash!==request.planHash||audit.stepHash!==request.stepHash||audit.sourceRevision!==request.revision||audit.approvalRef!==this.#approval(request))throw Error('OPERATOR_CONFLICT');return this.#receipt(audit);
 }
 view(runId:string):StudioOperatorView{
  this.host.authorize(this.projectId);const snapshot=this.journal.workflows.inspectOperator(this.projectId,runId);if(!snapshot)throw Error('OPERATOR_NOT_FOUND');
  const plan=snapshot.plan?{executionId:snapshot.plan.executionId,revision:snapshot.plan.revision,nodeId:snapshot.plan.nodeId,stepHash:snapshot.plan.stepHash,planHash:snapshot.plan.planHash}:null;
  const reason=snapshot.reason??(!this.#driver?'supervisor-unavailable':this.#active||this.#pending?'operation-pending':null);
  return normalizeOperatorView({projectId:this.projectId,runId,taskId:snapshot.run.taskId,revision:snapshot.run.revision,nodeId:snapshot.run.state.nodeId,capability:this.#driver?'configured':'unavailable',status:reason===null?'eligible':'blocked',reason,plan,latestAudit:snapshot.latestAudit?this.#receipt(snapshot.latestAudit):null,nativeEnabled:false,mergeEnabled:false},this.projectId,runId);
 }
 prepare(raw:StudioReconcileRequest){
  const request=normalizeReconcileRequest(raw);if(!this.#driver)throw Error('OPERATOR_UNAVAILABLE');if(this.#active||this.#pending)throw Error('OPERATOR_BUSY');const authority=JSON.stringify(this.host.authorize(this.projectId));
  const step=this.journal.workflows.getProjectStep(this.projectId,request.runId,request.executionId);if(!step)throw Error('OPERATOR_NOT_FOUND');const plan=this.journal.workflows.planUnlaunchedReconciliation(step.executionId);
  if(plan.runId!==request.runId||plan.revision!==request.revision||plan.stepHash!==request.stepHash||plan.planHash!==request.planHash)throw Error('OPERATOR_STALE');
  const driver=this.#driver,approval=this.#approval(request);let consumed=false;
  const detail='Mã yêu cầu: '+request.requestId+'\nRun: '+request.runId+'\nExecution reservation: '+plan.executionId+'\nNode: '+plan.nodeId+' · Revision: '+plan.revision+'\nStep SHA256: '+plan.stepHash+'\nPlan SHA256: '+plan.planHash+'\n\nThu hồi reservation chưa launch và fence ID cũ vĩnh viễn. Giữ nguyên node, counters, context và quyền. Cần plan mới riêng để chạy lại. Không tự launch, reset quota, phê duyệt hoặc merge.\n\nXác nhận này không thay cho supervisor. Host phải xác nhận worker đã dừng trước commit.';
  return Object.freeze({detail,commit:async(signal:AbortSignal,guard:()=>boolean):Promise<StudioOperatorReceipt>=>{
   if(consumed)throw Error('OPERATOR_CONSUMED');consumed=true;try{if(signal.aborted||guard()!==true||authority!==JSON.stringify(this.host.authorize(this.projectId)))throw Error();}catch{throw Error('OPERATOR_STALE');}if(this.#active||this.#pending)throw Error('OPERATOR_BUSY');this.#active=true;
   const confirm:UnlaunchedSupervisor=async(p,s)=>{this.#pending++;try{return await driver.confirmStopped(p,s);}finally{this.#pending--;}};
   try{await driver.coordinator.reconcileUnlaunched(plan,approval,confirm,{signal,timeoutMs:driver.timeoutMs!,beforeCommit:()=>{if(signal.aborted||guard()!==true||authority!==JSON.stringify(this.host.authorize(this.projectId)))return false;return true;}});const audit=this.journal.workflows.operatorReceipt(this.projectId,request.runId,request.executionId);if(!audit)throw Error('OPERATOR_RESULT_UNKNOWN');return this.#receipt(audit);}finally{this.#active=false;}
  }});
 }
}
