import {createHash} from 'node:crypto';
import type {SQLiteExecutionJournal,WorkflowRunEvent} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {normalizeReviewRequest,normalizeReviewReceipt,normalizeControlView,blockedRecovery} from './review-control.js';
import type {StudioReviewRequest,StudioReviewReceipt,StudioControlView,RecoveryPreview} from './review-control.js';
export interface ReviewAuthorization extends StudioReviewRequest {readonly projectId:string;readonly nodeId:string;readonly planHash:string}
/** Synchronous trusted application contract; not proof of human identity or artifact content. */
export interface StudioReviewHost {readonly authorize:(plan:ReviewAuthorization)=>boolean}
export class StudioReviewService {
 readonly #authorize:StudioReviewHost['authorize']|undefined;#active=false;
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly host:StudioProjectHost,driver?:StudioReviewHost){const authorize=driver?.authorize;if(driver&&typeof authorize!=='function')throw Error('REVIEW_INVALID');this.#authorize=authorize;}
 #event(request:StudioReviewRequest):WorkflowRunEvent{const binding=createHash('sha256').update(JSON.stringify({projectId:this.projectId,request})).digest('hex');return Object.freeze({eventId:'desktop-review-'+createHash('sha256').update(request.requestId).digest('hex'),type:request.decision,proposalHash:request.proposalHash,artifactHash:request.artifactHash,approvalRef:'desktop-review-'+binding});}
 #receipt(request:StudioReviewRequest):StudioReviewReceipt|undefined{const after=this.journal.workflows.analysisDecisionReceipt(this.projectId,request.runId,request.revision,this.#event(request));if(!after)return undefined;const before=this.journal.workflows.get(request.runId,request.revision);return normalizeReviewReceipt({...request,projectId:this.projectId,nodeId:before.state.nodeId,targetRevision:after.revision,ownerVerified:false,artifactsVerified:false,nativeEnabled:false,mergeEnabled:false},this.projectId,request);}
 lookup(raw:StudioReviewRequest){const request=normalizeReviewRequest(raw);this.host.authorize(this.projectId);return this.#receipt(request);}
 view(runId:string):StudioControlView{
  this.host.authorize(this.projectId);const inspected=this.journal.workflows.inspectTask(this.projectId,runId);if(!inspected)throw Error('REVIEW_NOT_FOUND');const {run,review}=inspected;
  let recovery:RecoveryPreview=blockedRecovery();
  if(inspected.stepTotal>50)recovery=blockedRecovery('limits');
  else{const stage=run.state.recovery?'resume':'enter',candidates=inspected.steps.filter(s=>s.executionState==='interrupted'&&s.nodeId===run.state.nodeId&&s.revision===run.revision-(stage==='resume'?1:0));
   if(candidates.length>1)recovery=blockedRecovery('ambiguous-source');
   else if(candidates.length===1){try{const plan=this.journal.workflows.planRecovery(candidates[0]!.executionId,stage);if(plan.runId!==runId||plan.revision!==run.revision)throw Error();recovery=Object.freeze({status:'preview',reason:'supervisor-unavailable',sourceExecutionId:plan.sourceExecutionId,stage,planHash:plan.planHash,contextHash:plan.readback.contextHash,requirementsHash:plan.readback.requirementsHash,effectsHash:plan.readback.effectsHash});}catch{recovery=blockedRecovery('validation-failed');}}
  }
  this.host.authorize(this.projectId);if(this.journal.workflows.get(runId).revision!==run.revision)throw Error('REVIEW_STALE');
  return normalizeControlView({projectId:this.projectId,runId,taskId:run.taskId,revision:run.revision,reviewCapability:this.#authorize?'configured':'unavailable',reviewReason:review?.purpose!=='analysis'||review.decision!=='pending'?'no-pending-analysis':this.#authorize?null:'authority-unavailable',recovery,ownerVerified:false,artifactsVerified:false,nativeEnabled:false,mergeEnabled:false},this.projectId,runId);
 }
 prepare(raw:StudioReviewRequest){
  const request=normalizeReviewRequest(raw);if(!this.#authorize)throw Error('REVIEW_UNAVAILABLE');if(this.#active)throw Error('REVIEW_BUSY');const authority=JSON.stringify(this.host.authorize(this.projectId));
  const check=()=>{if(authority!==JSON.stringify(this.host.authorize(this.projectId)))throw Error('REVIEW_STALE');const task=this.journal.workflows.inspectTask(this.projectId,request.runId),r=task?.review;if(!task||task.run.revision!==request.revision||!r||r.decision!=='pending'||r.purpose!=='analysis'||r.commitHash!==null||r.proposalHash!==request.proposalHash||r.artifactHash!==request.artifactHash)throw Error('REVIEW_STALE');return r;};
  const review=check(),body={...request,projectId:this.projectId,nodeId:review.nodeId},plan:ReviewAuthorization=Object.freeze({...body,planHash:createHash('sha256').update(JSON.stringify(body)).digest('hex')}),authorize=this.#authorize;let consumed=false;
  const detail='Run: '+request.runId+'\nNode: '+review.nodeId+' · Revision: '+request.revision+'\nQuyết định: '+request.decision+'\nProposal SHA256: '+request.proposalHash+'\nArtifact SHA256: '+request.artifactHash+'\nPlan SHA256: '+plan.planHash+'\n\nChỉ ghi quyết định phân tích vào journal, không xác minh nội dung artifact hoặc danh tính owner. Không tự chạy agent, phục hồi hoặc merge.';
  return Object.freeze({detail,commit:(signal:AbortSignal,guard:()=>boolean):StudioReviewReceipt=>{
   if(consumed)throw Error('REVIEW_CONSUMED');consumed=true;if(this.#active)throw Error('REVIEW_BUSY');this.#active=true;
   try{if(signal.aborted||guard()!==true)throw Error('REVIEW_STALE');check();const accepted:unknown=authorize(plan);if(accepted!==true){if(accepted instanceof Promise)void accepted.catch(()=>{});throw Error('REVIEW_UNAVAILABLE');}if(signal.aborted||guard()!==true)throw Error('REVIEW_STALE');check();
    // No await between final current-authority checks and the journal's revision CAS.
    this.journal.workflows.recordAnalysisDecision(this.projectId,request.runId,request.revision,this.#event(request));const receipt=this.#receipt(request);if(!receipt)throw Error('REVIEW_RESULT_UNKNOWN');return receipt;
   }finally{this.#active=false;}
  }});
 }
}
