import {normalizeControlView,blockedRecovery} from './review-control.js';
import type {StudioControlView,StudioControlReader} from './review-control.js';
import {normalizeOperatorView} from './operator.js';
import type {StudioOperatorView,StudioOperatorReader} from './operator.js';
export type {StudioOperatorView} from './operator.js';
import {normalizeTaskEvidence} from './evidence.js';
import type {StudioTaskEvidence} from './evidence.js';
export type {StudioTaskEvidence} from './evidence.js';
import {normalizeStudioTaskDefinition,normalizeStudioTaskCatalog} from './task-creation.js';
import type {StudioTaskDefinition,StudioTaskCatalog} from './task-creation.js';
import {normalizeGitDiff,blockedGitDiff} from './git-diff-contract.js';
import type {StudioGitDiff} from './git-diff-contract.js';
export type {StudioGitDiff,GitDiffLine} from './git-diff-contract.js';
import {safeGitPath} from './git-contract.js';
import {normalizeGitReview,blockedGitReview} from './git-contract.js';
import type {StudioGitReview,StudioGitReviewReader} from './git-contract.js';
export type {StudioGitReview,StudioGitReviewReader,GitReviewBinding,GitTreeChange} from './git-contract.js';
import {normalizeTaskView} from './tasks.js';
import type {StudioTaskView} from './tasks.js';
export type {StudioTaskView,StudioTaskEvent,StudioTaskStep,StudioTaskReview} from './tasks.js';
import type {SQLiteExecutionJournal,WorkflowRun} from '@agent-studio/database';
import {validId} from '@agent-studio/provider-sdk';
export const STUDIO_READ_CHANNEL='studio:read' as const;
export type StudioReadRequest=Readonly<{requestId:string;kind:'task-control';runId:string}|{requestId:string;kind:'task-operator';runId:string}|{requestId:string;kind:'task-evidence';runId:string}|{requestId:string;kind:'task-catalog'}|{requestId:string;kind:'task-definition';runId:string}|{requestId:string;kind:'git-diff';runId:string;path:string}|{requestId:string;kind:'git-review';runId:string}|{requestId:string;kind:'task';runId:string}|{requestId:string;kind:'project'}|{requestId:string;kind:'workflow';runId:string}|{requestId:string;kind:'workflows';limit:number}>;
export interface StudioProjectView {readonly projectId:string;readonly registration:'unregistered'|'registered'|'unavailable';readonly name:string|null;readonly worktrees:readonly Readonly<{id:string;name:string}>[]}
export interface StudioProjectReader {view(projectId:string):StudioProjectView}
export interface StudioWorkflowSummary {readonly runId:string;readonly projectId:string;readonly workflowId:string;readonly version:number;readonly revision:number;readonly nodeId:string;readonly status:'start'|'work'|'approval'|'pause'|'done'|'recovering';readonly pauseReason:'owner'|'failure'|'cancelled'|'quota'|'auth'|null;readonly qaFailures:number;readonly nativeEnabled:false;readonly mergeEnabled:false}
export type StudioReadResponse=Readonly<{requestId:string;ok:true;kind:'task-control';data:StudioControlView}|{requestId:string;ok:true;kind:'task-operator';data:StudioOperatorView}|{requestId:string;ok:true;kind:'task-evidence';data:StudioTaskEvidence}|{requestId:string;ok:true;kind:'task-catalog';data:StudioTaskCatalog}|{requestId:string;ok:true;kind:'task-definition';data:StudioTaskDefinition|null}|{requestId:string;ok:true;kind:'git-diff';data:StudioGitDiff}|{requestId:string;ok:true;kind:'git-review';data:StudioGitReview}|{requestId:string;ok:true;kind:'task';data:StudioTaskView}|{requestId:string;ok:true;kind:'project';data:StudioProjectView}|{requestId:string;ok:true;kind:'workflow';data:StudioWorkflowSummary}|{requestId:string;ok:true;kind:'workflows';data:readonly StudioWorkflowSummary[]}|{requestId:string|null;ok:false;code:'INVALID_REQUEST'|'NOT_FOUND'|'READ_FAILED'}>;
function keys(v:unknown,allowed:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw Error('STUDIO_SCHEMA_INVALID');}
export function normalizeStudioRequest(source:unknown):StudioReadRequest{
 keys(source,['requestId','kind','runId','limit','path']);source={...source};keys(source,['requestId','kind','runId','limit','path']);const requestId=source['requestId'];if(!validId(requestId))throw Error('STUDIO_REQUEST_INVALID');
 if(source['kind']==='task-control'){keys(source,['requestId','kind','runId']);if(!validId(source['runId']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'task-control',runId:source['runId']});}
 if(source['kind']==='task-operator'){keys(source,['requestId','kind','runId']);if(!validId(source['runId']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'task-operator',runId:source['runId']});}
 if(source['kind']==='task-evidence'){keys(source,['requestId','kind','runId']);if(!validId(source['runId']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'task-evidence',runId:source['runId']});}
 if(source['kind']==='task-catalog'){keys(source,['requestId','kind']);return Object.freeze({requestId,kind:'task-catalog'});}
 if(source['kind']==='task-definition'){keys(source,['requestId','kind','runId']);if(!validId(source['runId']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'task-definition',runId:source['runId']});}
 if(source['kind']==='project'){keys(source,['requestId','kind']);return Object.freeze({requestId,kind:'project'});}
 if(source['kind']==='git-diff'){keys(source,['requestId','kind','runId','path']);if(!validId(source['runId'])||!safeGitPath(source['path']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'git-diff',runId:source['runId'],path:source['path']});}
 if(source['kind']==='git-review'){keys(source,['requestId','kind','runId']);if(!validId(source['runId']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'git-review',runId:source['runId']});}
 if(source['kind']==='task'){keys(source,['requestId','kind','runId']);if(!validId(source['runId']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'task',runId:source['runId']});}
 if(source['kind']==='workflow'){keys(source,['requestId','kind','runId']);if(!validId(source['runId']))throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'workflow',runId:source['runId']});}
 if(source['kind']==='workflows'){keys(source,['requestId','kind','limit']);const limit=source['limit'];if(!Number.isSafeInteger(limit)||Number(limit)<1||Number(limit)>100)throw Error('STUDIO_REQUEST_INVALID');return Object.freeze({requestId,kind:'workflows',limit:Number(limit)});}
 throw Error('STUDIO_REQUEST_INVALID');
}
export function decodeStudioRequest(text:string):StudioReadRequest{if(typeof text!=='string'||Buffer.byteLength(text)>2048)throw Error('STUDIO_REQUEST_TOO_LARGE');try{return normalizeStudioRequest(JSON.parse(text) as unknown);}catch{throw Error('STUDIO_REQUEST_INVALID');}}
function summary(source:unknown,projectId:string):StudioWorkflowSummary{
 keys(source,['runId','projectId','workflowId','version','revision','nodeId','status','pauseReason','qaFailures','nativeEnabled','mergeEnabled']);const x={...source};
 if(![x['runId'],x['projectId'],x['workflowId'],x['nodeId']].every(validId)||x['projectId']!==projectId||!Number.isSafeInteger(x['version'])||Number(x['version'])<1||!Number.isSafeInteger(x['revision'])||Number(x['revision'])<0||typeof x['status']!=='string'||!['start','work','approval','pause','done','recovering'].includes(x['status'])||!(x['pauseReason']===null||typeof x['pauseReason']==='string'&&['owner','failure','cancelled','quota','auth'].includes(x['pauseReason']))||!Number.isSafeInteger(x['qaFailures'])||Number(x['qaFailures'])<0||Number(x['qaFailures'])>3||x['nativeEnabled']!==false||x['mergeEnabled']!==false||x['status']==='pause'&&x['pauseReason']===null||x['status']!=='pause'&&x['pauseReason']!==null)throw Error('STUDIO_RESPONSE_INVALID');
 return Object.freeze({runId:x['runId'] as string,projectId,workflowId:x['workflowId'] as string,version:Number(x['version']),revision:Number(x['revision']),nodeId:x['nodeId'] as string,status:x['status'] as StudioWorkflowSummary['status'],pauseReason:x['pauseReason'] as StudioWorkflowSummary['pauseReason'],qaFailures:Number(x['qaFailures']),nativeEnabled:false,mergeEnabled:false});
}
export function normalizeStudioProjectView(value:unknown,projectId:string):StudioProjectView{
 keys(value,['projectId','registration','name','worktrees']);const v={...value};
 if(v['projectId']!==projectId||typeof v['registration']!=='string'||!['registered','unregistered','unavailable'].includes(v['registration'])||!Array.isArray(v['worktrees'])||v['worktrees'].length>100)throw Error('STUDIO_RESPONSE_INVALID');
 const name=(x:unknown):x is string=>typeof x==='string'&&x.length>=1&&x.length<=128&&x.trim()===x&&!/[\x00-\x1f\x7f]/.test(x);
 if(v['registration']==='registered'?!name(v['name']):v['name']!==null||v['worktrees'].length!==0)throw Error('STUDIO_RESPONSE_INVALID');
 const rows=v['worktrees'],count=rows.length,worktrees:{id:string;name:string}[]=[];if(count>100)throw Error('STUDIO_RESPONSE_INVALID');for(let i=0;i<count;i++){const raw:unknown=rows[i];keys(raw,['id','name']);const tree={...raw};if(!validId(tree['id'])||!name(tree['name']))throw Error('STUDIO_RESPONSE_INVALID');worktrees.push(Object.freeze({id:tree['id'],name:tree['name']}));}if(new Set(worktrees.map(t=>t.id)).size!==worktrees.length)throw Error('STUDIO_RESPONSE_INVALID');
 return Object.freeze({projectId,registration:v['registration'] as StudioProjectView['registration'],name:v['name'] as string|null,worktrees:Object.freeze(worktrees)});
}
function response(value:unknown,request:StudioReadRequest,projectId:string):StudioReadResponse{
 keys(value,['requestId','ok','kind','data','code']);value={...value};keys(value,['requestId','ok','kind','data','code']);if(value['requestId']!==request.requestId)throw Error('STUDIO_RESPONSE_INVALID');
 if(value['ok']===false){keys(value,['requestId','ok','code']);if(typeof value['code']!=='string'||!['INVALID_REQUEST','NOT_FOUND','READ_FAILED'].includes(value['code']))throw Error('STUDIO_RESPONSE_INVALID');return Object.freeze({requestId:request.requestId,ok:false,code:value['code'] as 'INVALID_REQUEST'|'NOT_FOUND'|'READ_FAILED'});}
 keys(value,['requestId','ok','kind','data']);if(value['ok']!==true||value['kind']!==request.kind)throw Error('STUDIO_RESPONSE_INVALID');
 if(request.kind==='task-control')return Object.freeze({requestId:request.requestId,ok:true,kind:'task-control',data:normalizeControlView(value['data'],projectId,request.runId)});
 if(request.kind==='task-operator')return Object.freeze({requestId:request.requestId,ok:true,kind:'task-operator',data:normalizeOperatorView(value['data'],projectId,request.runId)});
 if(request.kind==='task-evidence')return Object.freeze({requestId:request.requestId,ok:true,kind:'task-evidence',data:normalizeTaskEvidence(value['data'],projectId,request.runId)});
 if(request.kind==='task-catalog')return Object.freeze({requestId:request.requestId,ok:true,kind:'task-catalog',data:normalizeStudioTaskCatalog(value['data'],projectId)});
 if(request.kind==='task-definition')return Object.freeze({requestId:request.requestId,ok:true,kind:'task-definition',data:value['data']===null?null:normalizeStudioTaskDefinition(value['data'],projectId,request.runId)});
 if(request.kind==='git-diff'){const raw=value['data'] as StudioGitDiff;if(!raw||raw.runId!==request.runId)return failure(request.requestId,'READ_FAILED');return Object.freeze({requestId:request.requestId,ok:true,kind:'git-diff',data:normalizeGitDiff(raw,{projectId,runId:request.runId,proposalHash:raw.proposalHash,commitHash:raw.commitHash},request.path)});}
 if(request.kind==='git-review'){const raw=value['data'] as StudioGitReview;if(!raw||raw.runId!==request.runId)return failure(request.requestId,'READ_FAILED');const data=normalizeGitReview(raw,{projectId,runId:request.runId,proposalHash:raw.proposalHash,commitHash:raw.commitHash});return Object.freeze({requestId:request.requestId,ok:true,kind:'git-review',data});}
 if(request.kind==='task')return Object.freeze({requestId:request.requestId,ok:true,kind:'task',data:normalizeTaskView(value['data'],projectId,request.runId,summary)});
 if(request.kind==='project')return Object.freeze({requestId:request.requestId,ok:true,kind:'project',data:normalizeStudioProjectView(value['data'],projectId)});
 if(request.kind==='workflow'){const data=summary(value['data'],projectId);if(data.runId!==request.runId)throw Error('STUDIO_RESPONSE_INVALID');return Object.freeze({requestId:request.requestId,ok:true,kind:'workflow',data});}
 const rows=value['data'];if(!Array.isArray(rows))throw Error('STUDIO_RESPONSE_INVALID');const count=rows.length;if(count>request.limit)throw Error('STUDIO_RESPONSE_INVALID');const data:StudioWorkflowSummary[]=[];for(let i=0;i<count;i++)data.push(summary(rows[i],projectId));if(new Set(data.map(d=>d.runId)).size!==data.length)throw Error('STUDIO_RESPONSE_INVALID');return Object.freeze({requestId:request.requestId,ok:true,kind:'workflows',data:Object.freeze(data)});
}
const failure=(id:string|null,code:'INVALID_REQUEST'|'NOT_FOUND'|'READ_FAILED'):StudioReadResponse=>Object.freeze({requestId:id,ok:false,code});
/** Main-process service only. Trusted constructor supplies scope, never renderer. */
export class StudioReadService {
 readonly #projectId:string;readonly #journal:SQLiteExecutionJournal;readonly #projectReader:StudioProjectReader|undefined;readonly #gitReader:StudioGitReviewReader|undefined;readonly #operator:StudioOperatorReader|undefined;readonly #control:StudioControlReader|undefined;
 constructor(journal:SQLiteExecutionJournal,projectId:string,projectReader?:StudioProjectReader,gitReader?:StudioGitReviewReader,operator?:StudioOperatorReader,control?:StudioControlReader){if(!validId(projectId))throw Error('STUDIO_PROJECT_INVALID');this.#journal=journal;this.#projectId=projectId;this.#projectReader=projectReader;this.#gitReader=gitReader;this.#operator=operator;this.#control=control;}
 #view(run:WorkflowRun):StudioWorkflowSummary{
  if(run.projectId!==this.#projectId)throw Error('STUDIO_NOT_FOUND');const version=this.#journal.workflows.version(run.workflowId,run.version),node=version.graph.nodes.find(n=>n.id===run.state.nodeId);if(!node)throw Error('STUDIO_READ_FAILED');
  return summary({runId:run.runId,projectId:run.projectId,workflowId:run.workflowId,version:run.version,revision:run.revision,nodeId:run.state.nodeId,status:run.state.recovery?'recovering':node.kind,pauseReason:node.kind==='pause'?node.reason:null,qaFailures:run.state.counters.qaFailures,nativeEnabled:false,mergeEnabled:false},this.#projectId);
 }
 handle(raw:unknown):StudioReadResponse{
  let request:StudioReadRequest;try{request=normalizeStudioRequest(raw);}catch{return failure(null,'INVALID_REQUEST');}
  try{
   const view=normalizeStudioProjectView(this.#projectReader?this.#projectReader.view(this.#projectId):{projectId:this.#projectId,registration:this.#journal.projects.get(this.#projectId)?'unavailable':'unregistered',name:null,worktrees:[]},this.#projectId);
   if(request.kind==='project')return Object.freeze({requestId:request.requestId,ok:true,kind:'project',data:view});
   if(view.registration==='unavailable')return failure(request.requestId,'READ_FAILED');
   if(request.kind==='task-control'){
    const run=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!run)return failure(request.requestId,'NOT_FOUND');
    const data=normalizeControlView(view.registration==='registered'&&this.#control?this.#control.view(request.runId):{projectId:this.#projectId,runId:request.runId,taskId:run.taskId,revision:run.revision,reviewCapability:'unavailable',reviewReason:'authority-unavailable',recovery:blockedRecovery(),ownerVerified:false,artifactsVerified:false,nativeEnabled:false,mergeEnabled:false},this.#projectId,request.runId);
    const after=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!after||after.revision!==run.revision||data.revision!==run.revision||data.taskId!==run.taskId||this.#projectReader?.view(this.#projectId).registration==='unavailable')return failure(request.requestId,'READ_FAILED');
    return Object.freeze({requestId:request.requestId,ok:true,kind:'task-control',data});
   }
   if(request.kind==='task-operator'){
    const run=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!run)return failure(request.requestId,'NOT_FOUND');
    const data=normalizeOperatorView(view.registration==='registered'&&this.#operator?this.#operator.view(request.runId):{projectId:this.#projectId,runId:request.runId,taskId:run.taskId,revision:run.revision,nodeId:run.state.nodeId,capability:'unavailable',status:'blocked',reason:view.registration==='registered'?'supervisor-unavailable':'project-unregistered',plan:null,latestAudit:null,nativeEnabled:false,mergeEnabled:false},this.#projectId,request.runId);
    const after=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!after||after.revision!==run.revision||data.revision!==run.revision||data.taskId!==run.taskId||data.nodeId!==run.state.nodeId||this.#projectReader?.view(this.#projectId).registration==='unavailable')return failure(request.requestId,'READ_FAILED');
    return Object.freeze({requestId:request.requestId,ok:true,kind:'task-operator',data});
   }
   if(request.kind==='task-evidence'){
    const inspected=this.#journal.workflows.inspectEvidence(this.#projectId,request.runId);if(!inspected)return failure(request.requestId,'NOT_FOUND');
    const data=normalizeTaskEvidence({projectId:this.#projectId,runId:request.runId,taskId:inspected.run.taskId,revision:inspected.run.revision,handoffTotal:inspected.handoffTotal,handoffsTruncated:inspected.handoffTotal>10,recoveryControlTotal:inspected.recoveryControlTotal,handoffs:inspected.handoffs,source:'journal',validation:'journal-links-checked',artifactsVerified:false,testResultsVerified:false,ownerVerified:false,mergeEnabled:false},this.#projectId,request.runId);
    const after=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!after||after.revision!==inspected.run.revision||this.#projectReader?.view(this.#projectId).registration==='unavailable')return failure(request.requestId,'READ_FAILED');
    return Object.freeze({requestId:request.requestId,ok:true,kind:'task-evidence',data});
   }
   if(request.kind==='task-catalog'){if(view.registration!=='registered')return failure(request.requestId,'READ_FAILED');return Object.freeze({requestId:request.requestId,ok:true,kind:'task-catalog',data:normalizeStudioTaskCatalog({projectId:this.#projectId,...this.#journal.workflows.taskCatalog(this.#projectId)},this.#projectId)});}
   if(request.kind==='task-definition'){
    if(!this.#journal.workflows.getProjectRun(this.#projectId,request.runId))return failure(request.requestId,'NOT_FOUND');
    if(view.registration!=='registered')return failure(request.requestId,'READ_FAILED');const record=this.#journal.workflows.taskDefinition(this.#projectId,request.runId);let data:StudioTaskDefinition|null=null;
    if(record){const r=record.plan.request;data=normalizeStudioTaskDefinition({projectId:this.#projectId,runId:request.runId,taskId:record.plan.run.taskId,agentId:r.agentId,workflowId:r.workflowId,version:r.version,workflowHash:r.workflowHash,title:r.title,requirements:r.requirements,acceptanceCriteria:r.acceptanceCriteria,requirementsHash:record.requirementsHash,contextHash:record.contextHash},this.#projectId,request.runId);}
    return Object.freeze({requestId:request.requestId,ok:true,kind:'task-definition',data});
   }
   if(request.kind==='git-diff'){const task=this.#journal.workflows.inspectTask(this.#projectId,request.runId);if(!task)return failure(request.requestId,'NOT_FOUND');const proposal=task.review?.purpose==='merge'?task.review:null,binding={projectId:this.#projectId,runId:request.runId,proposalHash:proposal?.proposalHash??null,commitHash:proposal?.commitHash??null};const data=normalizeGitDiff(!proposal?blockedGitDiff(binding,request.path,'no-merge-proposal'):view.registration!=='registered'||!this.#gitReader?.diff?blockedGitDiff(binding,request.path,'unavailable'):this.#gitReader.diff(binding,request.path),binding,request.path);const after=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!after||after.revision!==task.run.revision||this.#projectReader?.view(this.#projectId).registration==='unavailable')return failure(request.requestId,'READ_FAILED');return Object.freeze({requestId:request.requestId,ok:true,kind:'git-diff',data});}
   if(request.kind==='git-review'){const task=this.#journal.workflows.inspectTask(this.#projectId,request.runId);if(!task)return failure(request.requestId,'NOT_FOUND');const proposal=task.review?.purpose==='merge'?task.review:null,binding={projectId:this.#projectId,runId:request.runId,proposalHash:proposal?.proposalHash??null,commitHash:proposal?.commitHash??null};const data=normalizeGitReview(!proposal?blockedGitReview(binding,'no-merge-proposal'):view.registration!=='registered'||!this.#gitReader?blockedGitReview(binding,'sandbox-unverified'):this.#gitReader.review(binding),binding);const after=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!after||after.revision!==task.run.revision||this.#projectReader?.view(this.#projectId).registration==='unavailable')return failure(request.requestId,'READ_FAILED');return Object.freeze({requestId:request.requestId,ok:true,kind:'git-review',data});}
   if(request.kind==='task'){const task=this.#journal.workflows.inspectTask(this.#projectId,request.runId);if(!task)return failure(request.requestId,'NOT_FOUND');const data=normalizeTaskView({workflow:this.#view(task.run),taskId:task.run.taskId,agentId:task.run.agentId,eventTotal:task.eventTotal,stepTotal:task.stepTotal,eventsTruncated:task.eventTotal>50,stepsTruncated:task.stepTotal>50,events:task.events,steps:task.steps,review:task.review,repositoryVerification:'not-checked'},this.#projectId,request.runId,summary);return Object.freeze({requestId:request.requestId,ok:true,kind:'task',data});}
   if(request.kind==='workflow'){const run=this.#journal.workflows.getProjectRun(this.#projectId,request.runId);if(!run)return failure(request.requestId,'NOT_FOUND');return Object.freeze({requestId:request.requestId,ok:true,kind:'workflow',data:this.#view(run)});}
   return Object.freeze({requestId:request.requestId,ok:true,kind:'workflows',data:Object.freeze(this.#journal.workflows.listRuns(this.#projectId,request.limit).map(r=>this.#view(r)))});
  }catch(error){return failure(request.requestId,error instanceof Error&&['WORKFLOW_RUN_NOT_FOUND','STUDIO_NOT_FOUND'].includes(error.message)?'NOT_FOUND':'READ_FAILED');}
 }
}
export interface StudioBridge {read(request:StudioReadRequest):Promise<StudioReadResponse>}
/** Only fixed read channel; no Node, journal or generic invoke exposed. */
export function createStudioBridge(projectId:string,send:(channel:typeof STUDIO_READ_CHANNEL,request:StudioReadRequest)=>Promise<unknown>):StudioBridge{
 if(!validId(projectId)||typeof send!=='function')throw Error('STUDIO_BRIDGE_INVALID');const transport=send;
 return Object.freeze({async read(raw:StudioReadRequest){let request:StudioReadRequest;try{request=normalizeStudioRequest(raw);}catch{return failure(null,'INVALID_REQUEST');}try{return response(await transport(STUDIO_READ_CHANNEL,request),request,projectId);}catch{return failure(request.requestId,'READ_FAILED');}}});
}
