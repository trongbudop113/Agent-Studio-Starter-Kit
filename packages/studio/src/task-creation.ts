import {validId} from '@agent-studio/provider-sdk';
import {normalizeTaskCreateRequest,normalizeTaskDefinition,exactTaskKeys} from '@agent-studio/database/task-definition';
export {normalizeTaskCreateRequest} from '@agent-studio/database/task-definition';
export type {TaskCreateRequest} from '@agent-studio/database/task-definition';
import type {TaskCreateRequest,TaskDefinition} from '@agent-studio/database/task-definition';
export const STUDIO_CREATE_TASK_CHANNEL='studio:create-task' as const;
export interface StudioTaskDefinition extends TaskDefinition {readonly projectId:string;readonly runId:string;readonly taskId:string;readonly agentId:string;readonly workflowId:string;readonly version:number;readonly workflowHash:string;readonly contextHash:string;readonly requirementsHash:string}
export interface StudioTaskCatalog {readonly projectId:string;readonly agents:readonly Readonly<{id:string;name:string;revision:number;roleId:string;roleName:string;roleRevision:number}>[];readonly workflows:readonly Readonly<{workflowId:string;version:number;workflowHash:string}>[]}
const digest=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const revision=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>0;
export function normalizeStudioTaskDefinition(raw:unknown,projectId:string,runId?:string):StudioTaskDefinition{
 exactTaskKeys(raw,['projectId','runId','taskId','agentId','workflowId','version','workflowHash','contextHash','requirementsHash','title','requirements','acceptanceCriteria']);const v={...raw};
 if(v.projectId!==projectId||![v.projectId,v.runId,v.taskId,v.agentId,v.workflowId].every(validId)||runId!==undefined&&v.runId!==runId||!revision(v.version)||![v.workflowHash,v.contextHash,v.requirementsHash].every(digest))throw Error('TASK_RESPONSE_INVALID');
 const definition=normalizeTaskDefinition({title:v.title,requirements:v.requirements,acceptanceCriteria:v.acceptanceCriteria});return Object.freeze({projectId,runId:v.runId as string,taskId:v.taskId as string,agentId:v.agentId as string,workflowId:v.workflowId as string,version:v.version,workflowHash:v.workflowHash as string,contextHash:v.contextHash as string,requirementsHash:v.requirementsHash as string,...definition});
}
export function normalizeStudioTaskCatalog(raw:unknown,projectId:string):StudioTaskCatalog{
 exactTaskKeys(raw,['projectId','agents','workflows']);const v={...raw};if(v.projectId!==projectId||!Array.isArray(v.agents)||v.agents.length>100||!Array.isArray(v.workflows)||v.workflows.length>100)throw Error('TASK_CATALOG_INVALID');
 const name=(x:unknown):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=80&&!/[\x00-\x1f\x7f]/.test(x);
 const agents:StudioTaskCatalog['agents'][number][]=[],workflows:StudioTaskCatalog['workflows'][number][]=[];
 for(let i=0;i<v.agents.length;i++){const a=v.agents[i];exactTaskKeys(a,['id','name','revision','roleId','roleName','roleRevision']);if(!validId(a.id)||!validId(a.roleId)||!name(a.name)||!name(a.roleName)||!revision(a.revision)||!revision(a.roleRevision))throw Error('TASK_CATALOG_INVALID');agents.push(Object.freeze({id:a.id,name:a.name,revision:a.revision,roleId:a.roleId,roleName:a.roleName,roleRevision:a.roleRevision}));}
 for(let i=0;i<v.workflows.length;i++){const w=v.workflows[i];exactTaskKeys(w,['workflowId','version','workflowHash']);if(!validId(w.workflowId)||!revision(w.version)||!digest(w.workflowHash))throw Error('TASK_CATALOG_INVALID');workflows.push(Object.freeze({workflowId:w.workflowId,version:w.version,workflowHash:w.workflowHash}));}
 if(new Set(agents.map(a=>a.id)).size!==agents.length||new Set(workflows.map(w=>w.workflowId)).size!==workflows.length)throw Error('TASK_CATALOG_INVALID');return Object.freeze({projectId,agents:Object.freeze(agents),workflows:Object.freeze(workflows)});
}
export const TASK_CREATION_ERRORS=['INVALID_REQUEST','UNAVAILABLE','BUSY','CANCELLED','STALE','CONFLICT','CREATE_FAILED'] as const;
export type TaskCreationError=typeof TASK_CREATION_ERRORS[number];
export type StudioCreateTaskResponse=Readonly<{requestId:string;ok:true;data:StudioTaskDefinition}|{requestId:string|null;ok:false;code:TaskCreationError}>;
export const taskCreationFailure=(requestId:string|null,code:TaskCreationError):StudioCreateTaskResponse=>Object.freeze({requestId,ok:false,code});
export function decodeTaskCreateRequest(wire:unknown):TaskCreateRequest{if(typeof wire!=='string'||Buffer.byteLength(wire)>16384)throw Error('TASK_REQUEST_INVALID');return normalizeTaskCreateRequest(JSON.parse(wire));}
export function createTaskCreationBridge(projectId:string,send:(channel:typeof STUDIO_CREATE_TASK_CHANNEL,request:TaskCreateRequest)=>Promise<unknown>){
 if(!validId(projectId)||typeof send!=='function')throw Error('TASK_BRIDGE_INVALID');return Object.freeze({async createTask(raw:TaskCreateRequest):Promise<StudioCreateTaskResponse>{
  let request:TaskCreateRequest;try{request=normalizeTaskCreateRequest(raw);}catch{return taskCreationFailure(null,'INVALID_REQUEST');}
  try{const result=await send(STUDIO_CREATE_TASK_CHANNEL,request);if(!result||typeof result!=='object')throw Error();const v={...result} as Record<string,unknown>;if(v.requestId!==request.requestId)throw Error();
   if(v.ok===false){exactTaskKeys(v,['requestId','ok','code']);if(!TASK_CREATION_ERRORS.includes(v.code as TaskCreationError))throw Error();return taskCreationFailure(request.requestId,v.code as TaskCreationError);}
   exactTaskKeys(v,['requestId','ok','data']);if(v.ok!==true)throw Error();const data=normalizeStudioTaskDefinition(v.data,projectId);if(['title','requirements','agentId','workflowId','version','workflowHash'].some(k=>data[k as keyof StudioTaskDefinition]!==request[k as keyof TaskCreateRequest])||JSON.stringify(data.acceptanceCriteria)!==JSON.stringify(request.acceptanceCriteria))throw Error();return Object.freeze({requestId:request.requestId,ok:true,data});
  }catch{return taskCreationFailure(request.requestId,'CREATE_FAILED');}
 }});
}
