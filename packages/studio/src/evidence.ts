import {validId} from '@agent-studio/provider-sdk';
import type {WorkflowEvidenceRow,EvidenceRefs,EvidenceIds} from '@agent-studio/database';
export type {WorkflowEvidenceRow,EvidenceRefs,EvidenceIds} from '@agent-studio/database';
export interface StudioTaskEvidence {
 readonly projectId:string;readonly runId:string;readonly taskId:string;readonly revision:number;readonly handoffTotal:number;readonly handoffsTruncated:boolean;readonly recoveryControlTotal:number;readonly handoffs:readonly WorkflowEvidenceRow[];
 readonly source:'journal';readonly validation:'journal-links-checked';readonly artifactsVerified:false;readonly testResultsVerified:false;readonly ownerVerified:false;readonly mergeEnabled:false;
}
function exact(v:unknown,keys:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||Object.keys(v).some(k=>!keys.includes(k)))throw Error('STUDIO_EVIDENCE_INVALID');}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):asserts v is number{if(!Number.isSafeInteger(v)||Number(v)<min||Number(v)>max)throw Error('STUDIO_EVIDENCE_INVALID');}
const digest=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function list(raw:unknown,withDigest:true):EvidenceRefs;
function list(raw:unknown,withDigest:false):EvidenceIds;
function list(raw:unknown,withDigest:boolean):EvidenceRefs|EvidenceIds{
 exact(raw,['total','truncated','items']);const v={...raw};integer(v.total,0,128);if(!Array.isArray(v.items)||v.items.length!==Math.min(v.total,10)||v.truncated!==(v.total>10))throw Error('STUDIO_EVIDENCE_INVALID');
 const refs:{ref:string;sha256:string}[]=[],ids:string[]=[];
 for(let i=0;i<v.items.length;i++){const item=v.items[i];if(withDigest){exact(item,['ref','sha256']);const r={...item};if(!validId(r.ref)||!digest(r.sha256))throw Error('STUDIO_EVIDENCE_INVALID');refs.push(Object.freeze({ref:r.ref,sha256:r.sha256}));}else{if(!validId(item))throw Error('STUDIO_EVIDENCE_INVALID');ids.push(item);}}
 return withDigest?Object.freeze({total:v.total,truncated:v.total>10,items:Object.freeze(refs)}):Object.freeze({total:v.total,truncated:v.total>10,items:Object.freeze(ids)});
}
export function normalizeTaskEvidence(raw:unknown,projectId:string,runId:string):StudioTaskEvidence{
 exact(raw,['projectId','runId','taskId','revision','handoffTotal','handoffsTruncated','recoveryControlTotal','handoffs','source','validation','artifactsVerified','testResultsVerified','ownerVerified','mergeEnabled']);const v={...raw};
 if(v.projectId!==projectId||v.runId!==runId||![projectId,runId,v.taskId].every(validId)||v.source!=='journal'||v.validation!=='journal-links-checked'||['artifactsVerified','testResultsVerified','ownerVerified','mergeEnabled'].some(k=>v[k]!==false))throw Error('STUDIO_EVIDENCE_INVALID');
 integer(v.revision);integer(v.handoffTotal);integer(v.recoveryControlTotal);if(v.handoffTotal+v.recoveryControlTotal>v.revision||!Array.isArray(v.handoffs)||v.handoffs.length!==Math.min(v.handoffTotal,10)||v.handoffsTruncated!==(v.handoffTotal>10))throw Error('STUDIO_EVIDENCE_INVALID');
 const rows:WorkflowEvidenceRow[]=[];
 for(let i=0;i<v.handoffs.length;i++){
  const source=v.handoffs[i];exact(source,['executionId','nodeId','agentId','roleId','sourceRevision','appliedRevision','sequence','receiptHash','contextHash','requirementsHash','executionState','requestedDecision','appliedCondition','changes','tests','blockers','nextActions']);const r={...source};
  if(![r.executionId,r.nodeId,r.agentId,r.roleId].every(validId)||![r.receiptHash,r.contextHash,r.requirementsHash].every(digest)||typeof r.executionState!=='string'||!['completed','failed','cancelled','paused_quota','paused_auth','interrupted'].includes(r.executionState)||typeof r.requestedDecision!=='string'||!['completed','qa-failed','requirements-conflict'].includes(r.requestedDecision))throw Error('STUDIO_EVIDENCE_INVALID');
  integer(r.sourceRevision);integer(r.appliedRevision,1,v.revision);integer(r.sequence,1);
  const condition=r.executionState==='completed'?r.requestedDecision:r.executionState==='paused_quota'?'quota':r.executionState==='paused_auth'?'auth-required':r.executionState==='cancelled'?'cancelled':'error';
  if(r.appliedRevision!==r.sourceRevision+1||r.appliedCondition!==condition||i>0&&r.appliedRevision<=rows[i-1]!.appliedRevision)throw Error('STUDIO_EVIDENCE_INVALID');
  rows.push(Object.freeze({executionId:r.executionId as string,nodeId:r.nodeId as string,agentId:r.agentId as string,roleId:r.roleId as string,sourceRevision:r.sourceRevision,appliedRevision:r.appliedRevision,sequence:r.sequence,receiptHash:r.receiptHash as string,contextHash:r.contextHash as string,requirementsHash:r.requirementsHash as string,executionState:r.executionState as WorkflowEvidenceRow['executionState'],requestedDecision:r.requestedDecision as WorkflowEvidenceRow['requestedDecision'],appliedCondition:condition as WorkflowEvidenceRow['appliedCondition'],changes:list(r.changes,true),tests:list(r.tests,true),blockers:list(r.blockers,false),nextActions:list(r.nextActions,false)}));
 }
 if(new Set(rows.map(r=>r.executionId)).size!==rows.length)throw Error('STUDIO_EVIDENCE_INVALID');
 const result:StudioTaskEvidence=Object.freeze({projectId,runId,taskId:v.taskId as string,revision:v.revision,handoffTotal:v.handoffTotal,handoffsTruncated:v.handoffTotal>10,recoveryControlTotal:v.recoveryControlTotal,handoffs:Object.freeze(rows),source:'journal',validation:'journal-links-checked',artifactsVerified:false,testResultsVerified:false,ownerVerified:false,mergeEnabled:false});
 if(new TextEncoder().encode(JSON.stringify(result)).length>131072)throw Error('STUDIO_EVIDENCE_TOO_LARGE');return result;
}
