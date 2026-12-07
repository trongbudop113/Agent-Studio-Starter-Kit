import type {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {validId,normalizeWorkflowCeiling} from '@agent-studio/provider-sdk';
import {transitionWorkflow} from '@agent-studio/workflow-engine';
import type {WorkflowRepository,WorkflowRun,WorkflowHandoff} from './workflows.js';
import type {MemoryRepository} from './memory.js';
import type {RuleRepository} from './rules.js';
type Row=Record<string,string|number|null>;
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const textHash=(v:string)=>createHash('sha256').update(v).digest('hex');
const digest=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function exact(v:unknown,keys:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||Object.keys(v).some(k=>!keys.includes(k)))throw Error('EVIDENCE_CORRUPT');}
function integer(v:unknown,min=0):asserts v is number{if(!Number.isSafeInteger(v)||Number(v)<min)throw Error('EVIDENCE_CORRUPT');}
export interface EvidenceRefs {readonly total:number;readonly truncated:boolean;readonly items:readonly Readonly<{ref:string;sha256:string}>[]}
export interface EvidenceIds {readonly total:number;readonly truncated:boolean;readonly items:readonly string[]}
export interface WorkflowEvidenceRow {
 readonly executionId:string;readonly nodeId:string;readonly agentId:string;readonly roleId:string;readonly sourceRevision:number;readonly appliedRevision:number;readonly sequence:number;
 readonly receiptHash:string;readonly contextHash:string;readonly requirementsHash:string;readonly executionState:'completed'|'failed'|'cancelled'|'paused_quota'|'paused_auth'|'interrupted';
 readonly requestedDecision:'completed'|'qa-failed'|'requirements-conflict';readonly appliedCondition:'completed'|'qa-failed'|'requirements-conflict'|'quota'|'auth-required'|'cancelled'|'error';
 readonly changes:EvidenceRefs;readonly tests:EvidenceRefs;readonly blockers:EvidenceIds;readonly nextActions:EvidenceIds;
}
export interface WorkflowEvidenceInspection {readonly run:WorkflowRun;readonly handoffTotal:number;readonly recoveryControlTotal:number;readonly handoffs:readonly WorkflowEvidenceRow[]}
/** One transaction owned by caller. Opaque producer references are never filesystem paths. */
export function inspectWorkflowEvidence(db:DatabaseSync,repository:WorkflowRepository,memory:MemoryRepository,rules:RuleRepository,projectId:string,runId:string):WorkflowEvidenceInspection|undefined{
 if(!db.isTransaction)throw Error('EVIDENCE_TRANSACTION_REQUIRED');const run=repository.getProjectRun(projectId,runId);if(!run)return undefined;
 const totals=db.prepare(`SELECT COUNT(*) AS total,COALESCE(SUM(CASE WHEN r.source_execution_id IS NOT NULL THEN 1 ELSE 0 END),0) AS recovery,
 COALESCE(SUM(CASE WHEN r.source_execution_id IS NOT NULL AND (r.run_id IS NOT s.run_id OR r.revision IS NOT f.revision OR r.request_hash IS NOT f.hash) THEN 1 ELSE 0 END),0) AS invalid
 FROM workflow_step_finishes f JOIN workflow_steps s ON s.execution_id=f.execution_id LEFT JOIN workflow_recovery_entries r ON r.source_execution_id=f.execution_id WHERE s.run_id=? AND s.project_id=?`).get(runId,projectId)!;
 const total=Number(totals['total']),recoveryControlTotal=Number(totals['recovery']);integer(total);integer(recoveryControlTotal);if(totals['invalid']!==0||recoveryControlTotal>total)throw Error('EVIDENCE_CORRUPT');
 const rows=db.prepare(`SELECT f.execution_id,f.revision,f.hash,f.node_id,CASE WHEN length(CAST(f.receipt_json AS BLOB))<=131072 THEN f.receipt_json ELSE NULL END AS receipt_json
 FROM workflow_step_finishes f JOIN workflow_steps s ON s.execution_id=f.execution_id LEFT JOIN workflow_recovery_entries r ON r.source_execution_id=f.execution_id
 WHERE s.run_id=? AND s.project_id=? AND r.source_execution_id IS NULL ORDER BY f.revision DESC,f.execution_id DESC LIMIT 10`).all(runId,projectId) as Row[];
 const refs=(raw:unknown):EvidenceRefs=>{if(!Array.isArray(raw)||raw.length>128)throw Error('EVIDENCE_CORRUPT');const all:{ref:string;sha256:string}[]=[];for(let i=0;i<raw.length;i++){const r=raw[i];exact(r,['ref','sha256']);if(!validId(r.ref)||!digest(r.sha256))throw Error('EVIDENCE_CORRUPT');all.push(Object.freeze({ref:r.ref,sha256:r.sha256}));}return Object.freeze({total:all.length,truncated:all.length>10,items:Object.freeze(all.slice(0,10))});};
 const ids=(raw:unknown):EvidenceIds=>{if(!Array.isArray(raw)||raw.length>128)throw Error('EVIDENCE_CORRUPT');const all:string[]=[];for(let i=0;i<raw.length;i++){if(!validId(raw[i]))throw Error('EVIDENCE_CORRUPT');all.push(raw[i]);}return Object.freeze({total:all.length,truncated:all.length>10,items:Object.freeze(all.slice(0,10))});};
 const handoffs=rows.reverse().map(row=>{
  if(typeof row.receipt_json!=='string')throw Error('EVIDENCE_CORRUPT');const source:unknown=JSON.parse(row.receipt_json);exact(source,['executionId','sequence','decision','evidence','cleanupRef']);const receipt=source as unknown as WorkflowHandoff;
  if(!validId(receipt.executionId)||!validId(receipt.cleanupRef)||receipt.executionId!==row.execution_id||!['completed','qa-failed','requirements-conflict'].includes(receipt.decision))throw Error('EVIDENCE_CORRUPT');integer(receipt.sequence,1);
  exact(receipt.evidence,['requirementsHash','changes','tests','blockers','nextActions']);if(!digest(receipt.evidence.requirementsHash))throw Error('EVIDENCE_CORRUPT');
  const changes=refs(receipt.evidence.changes),tests=refs(receipt.evidence.tests),blockers=ids(receipt.evidence.blockers),nextActions=ids(receipt.evidence.nextActions),step=repository.step(receipt.executionId);
  if(step.runId!==runId||step.projectId!==projectId||step.rootTaskId!==run.taskId||step.workflowHash!==run.workflowHash||row.revision!==step.revision+1||Number(row.revision)>run.revision||row.hash!==hash({runId,revision:step.revision,receipt}))throw Error('EVIDENCE_CORRUPT');
  const execution=db.prepare('SELECT * FROM executions WHERE execution_id=?').get(step.executionId),admission=db.prepare('SELECT ceiling_json FROM workflow_step_admissions WHERE execution_id=?').get(step.executionId),cleanup=db.prepare('SELECT cleanup_ref FROM workflow_step_cleanup WHERE execution_id=?').get(step.executionId);
  if(!execution||execution.project_id!==projectId||execution.task_id!==step.taskId||execution.agent_id!==step.agentId||execution.binding_id!==step.bindingId||execution.account_id!==step.accountId||execution.last_sequence!==receipt.sequence||!admission||cleanup?.cleanup_ref!==receipt.cleanupRef)throw Error('EVIDENCE_CORRUPT');
  const state=String(execution.state);if(!['completed','failed','cancelled','paused_quota','paused_auth','interrupted'].includes(state))throw Error('EVIDENCE_CORRUPT');
  const ceiling=normalizeWorkflowCeiling(JSON.parse(String(admission.ceiling_json)));if(JSON.stringify(ceiling)!==JSON.stringify({runId,nodeId:step.nodeId,revision:step.revision,permissions:step.permissions}))throw Error('EVIDENCE_CORRUPT');
  const parent=memory.get({projectId,agentId:run.agentId,taskId:run.taskId},step.parentRevision),child=memory.get({projectId,agentId:step.agentId,taskId:step.taskId},1),input=memory.inputPin(step.executionId),effective=rules.execution(step.executionId);
  if(!parent||!child||parent.hash!==step.parentHash||child.hash!==step.contextHash||parent.content.requirements!==child.content.requirements||textHash(parent.content.requirements)!==receipt.evidence.requirementsHash||input?.inputHash!==step.inputHash||input.revision!==child.revision||input.contextHash!==step.contextHash||effective?.hash!==step.rulePin.effectiveHash||parent.content.workflowVersion!==run.workflowId||child.content.workflowVersion!==run.workflowId||JSON.stringify(child.content.ruleVersionHashes)!==JSON.stringify(effective.ruleVersionHashes)||effective.context.projectId!==projectId||effective.context.taskId!==step.taskId||effective.context.roleId!==step.roleId||effective.context.workflowId!==step.rulePin.workflowId)throw Error('EVIDENCE_CORRUPT');
  const condition=state==='completed'?receipt.decision:state==='paused_quota'?'quota':state==='paused_auth'?'auth-required':state==='cancelled'?'cancelled':'error';
  const before=repository.get(runId,step.revision),after=repository.get(runId,Number(row.revision)),version=repository.version(run.workflowId,run.version),event=db.prepare('SELECT event_id,payload_hash,CASE WHEN length(CAST(event_json AS BLOB))<=1024 THEN event_json ELSE NULL END AS body FROM workflow_run_events WHERE run_id=? AND revision=?').get(runId,Number(row.revision));
  if(before.state.nodeId!==step.nodeId||before.state.recovery||!event||typeof event.body!=='string')throw Error('EVIDENCE_CORRUPT');const applied:unknown=JSON.parse(event.body);exact(applied,['eventId','type']);
  if(event.event_id!=='step-'+step.executionId||applied.eventId!==event.event_id||applied.type!==condition||event.payload_hash!==hash({expectedRevision:step.revision,event:applied})||row.node_id!==after.state.nodeId||JSON.stringify(transitionWorkflow(version,before.state,condition))!==JSON.stringify(after.state))throw Error('EVIDENCE_CORRUPT');
  return Object.freeze({executionId:step.executionId,nodeId:step.nodeId,agentId:step.agentId,roleId:step.roleId,sourceRevision:step.revision,appliedRevision:Number(row.revision),sequence:receipt.sequence,receiptHash:String(row.hash),contextHash:step.contextHash,requirementsHash:receipt.evidence.requirementsHash,executionState:state as WorkflowEvidenceRow['executionState'],requestedDecision:receipt.decision,appliedCondition:condition,changes,tests,blockers,nextActions});
 });
 return Object.freeze({run,handoffTotal:total-recoveryControlTotal,recoveryControlTotal,handoffs:Object.freeze(handoffs)});
}
