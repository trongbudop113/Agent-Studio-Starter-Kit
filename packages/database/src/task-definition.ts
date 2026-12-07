// Pure shared contract. This subpath deliberately imports no SQLite/filesystem modules.
import {validId} from '@agent-studio/provider-sdk';
export interface TaskDefinition {readonly title:string;readonly requirements:string;readonly acceptanceCriteria:readonly string[]}
export interface TaskCreateRequest extends TaskDefinition {readonly requestId:string;readonly agentId:string;readonly workflowId:string;readonly version:number;readonly workflowHash:string}
export function exactTaskKeys(v:unknown,keys:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||Object.keys(v).some(k=>!keys.includes(k)))throw Error('TASK_SCHEMA_INVALID');}
const bytes=(s:string)=>new TextEncoder().encode(s).length;
function text(v:unknown,max:number,multiline=false):asserts v is string{if(typeof v!=='string'||!v.trim()||bytes(v)>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(v)||!multiline&&/[\t\r\n\u0085\u2028\u2029]/.test(v)||Array.from(v).some(c=>{const n=c.codePointAt(0)!;return n>=0xd800&&n<=0xdfff;}))throw Error('TASK_TEXT_INVALID');}
export function normalizeTaskDefinition(raw:unknown):TaskDefinition{
 exactTaskKeys(raw,['title','requirements','acceptanceCriteria']);const v={...raw};text(v.title,512);text(v.requirements,8192,true);
 if(!Array.isArray(v.acceptanceCriteria)||v.acceptanceCriteria.length<1||v.acceptanceCriteria.length>16)throw Error('TASK_CRITERIA_INVALID');
 const criteria:string[]=[];for(let i=0;i<v.acceptanceCriteria.length;i++){const c:unknown=v.acceptanceCriteria[i];text(c,512,true);criteria.push(c);}
 const result=Object.freeze({title:v.title,requirements:v.requirements,acceptanceCriteria:Object.freeze(criteria)});if(bytes(JSON.stringify(result))>12288)throw Error('TASK_CONTENT_LIMIT');return result;
}
export function canonicalTaskRequirements(raw:TaskDefinition):string{return JSON.stringify({schemaVersion:1,...normalizeTaskDefinition(raw)});}
export function normalizeTaskCreateRequest(raw:unknown):TaskCreateRequest{
 exactTaskKeys(raw,['requestId','title','requirements','acceptanceCriteria','agentId','workflowId','version','workflowHash']);const v={...raw};
 if(!validId(v.requestId)||!validId(v.agentId)||!validId(v.workflowId)||!Number.isSafeInteger(v.version)||Number(v.version)<1||typeof v.workflowHash!=='string'||!/^[a-f0-9]{64}$/.test(v.workflowHash))throw Error('TASK_REQUEST_INVALID');
 const definition=normalizeTaskDefinition({title:v.title,requirements:v.requirements,acceptanceCriteria:v.acceptanceCriteria});return Object.freeze({requestId:v.requestId,agentId:v.agentId,workflowId:v.workflowId,version:Number(v.version),workflowHash:v.workflowHash,...definition});
}
