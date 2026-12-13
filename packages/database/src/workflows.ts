import type {SkillRepository} from './skills.js';
import type {SkillAdmission} from '@agent-studio/provider-sdk';
import type {DatabaseSync} from 'node:sqlite';
import {inspectWorkflowEvidence} from './evidence.js';
import type {WorkflowEvidenceInspection} from './evidence.js';
import {createHash,randomUUID} from 'node:crypto';
import {putContextInTransaction} from './memory.js';
import {normalizeTaskCreateRequest,normalizeTaskDefinition,canonicalTaskRequirements,exactTaskKeys} from './task-definition.js';
import type {TaskCreateRequest,TaskDefinition} from './task-definition.js';
import {createWorkflowVersion,verifyWorkflowVersion,initialWorkflowSnapshot,transitionWorkflow,verifyWorkflowSnapshot,controlWorkflowRecovery} from '@agent-studio/workflow-engine';
import type {WorkflowInput,WorkflowVersion,WorkflowSnapshot,WorkflowCatalog,Condition} from '@agent-studio/workflow-engine';
import {validId,normalizeWorkflowStepPin,normalizeExecutionControls,normalizeExecutionPolicy} from '@agent-studio/provider-sdk';
import type {ExecutionControls,ExecutionPolicy,WorkflowStepPin,WorkflowExecutionCeiling,FreshContextPin,Capabilities} from '@agent-studio/provider-sdk';
import type {ExecutionContext} from '@agent-studio/agent-core';
import type {MemoryRepository} from './memory.js';
import type {RuleRepository} from './rules.js';
import {buildContext,normalizeContext,contextHash,hash as bytesHash} from '@agent-studio/memory-engine';
import type {Permissions,EffectiveRules,RuleAdmission} from '@agent-studio/rule-engine';
import {resolveRules} from '@agent-studio/rule-engine';
import type {ActionRepository} from './actions.js';
type Row=Record<string,string|number|null>;
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const digest=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function keys(v:unknown,allowed:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw Error('WORKFLOW_SCHEMA_INVALID');}
function frozen<T>(v:T):T{if(v&&typeof v==='object'){Object.values(v).forEach(frozen);Object.freeze(v);}return v;}
export interface WorkflowRunInput {readonly runId:string;readonly projectId:string;readonly taskId:string;readonly agentId:string;readonly workflowId:string;readonly version:number;readonly workflowHash:string}
export interface WorkflowApprovalTarget {readonly proposalHash:string;readonly nodeId:string;readonly revision:number;readonly artifactHash:string;readonly commitHash:string|null}
export interface WorkflowRun extends WorkflowRunInput {readonly revision:number;readonly state:WorkflowSnapshot;readonly approval:WorkflowApprovalTarget|null}
export interface TaskAgentPin {readonly id:string;readonly name:string;readonly revision:number;readonly roleId:string;readonly roleName:string;readonly roleRevision:number}
export interface TaskCatalog {readonly agents:readonly TaskAgentPin[];readonly workflows:readonly Readonly<{workflowId:string;version:number;workflowHash:string}>[]}
export interface TaskCreationPlan {readonly projectId:string;readonly request:TaskCreateRequest;readonly run:WorkflowRunInput;readonly agent:TaskAgentPin;readonly ruleVersionHashes:readonly string[];readonly effectiveRulesHash:string;readonly planHash:string}
export interface TaskCreationRecord {readonly plan:TaskCreationPlan;readonly contextHash:string;readonly requirementsHash:string}
export type WorkflowRunEvent=Readonly<{eventId:string;type:Condition;proposalHash?:string;artifactHash?:string;commitHash?:string;approvalRef?:string}|{eventId:string;type:'propose-approval';artifactHash:string;commitHash?:string}>;
export interface WorkflowStep {
 readonly executionId:string;readonly runId:string;readonly revision:number;readonly nodeId:string;readonly workflowHash:string;readonly projectId:string;readonly taskId:string;readonly rootTaskId:string;readonly agentId:string;
 readonly bindingId:string;readonly accountId:string;readonly accountRevision:number;readonly roleId:string;readonly roleRevision:number;readonly parentHash:string;readonly parentRevision:number;
 readonly contextHash:string;readonly inputHash:string;readonly requestHash:string;readonly rulePin:RuleAdmission;readonly permissions:Permissions;readonly policy:ExecutionPolicy;readonly controls:ExecutionControls;readonly stepHash:string;
 readonly recoverySourceId?:string;readonly skills?:SkillAdmission;
}
export interface WorkflowRecoveryReadback {readonly contextHash:string;readonly requirementsHash:string;readonly approvedDecisionIds:readonly string[];readonly completedSteps:readonly string[];readonly pendingActions:readonly string[];readonly effectsHash:string}
export interface WorkflowRecoveryPlan {readonly sourceExecutionId:string;readonly runId:string;readonly revision:number;readonly nodeId:string;readonly stage:'enter'|'resume';readonly planHash:string;readonly readback:WorkflowRecoveryReadback}
export interface WorkflowRecoveryReceipt {readonly approvalRef:string;readonly supervisorRef:string;readonly sideEffectsRef:string;readonly cleanupRef:string;readonly readback:WorkflowRecoveryReadback}
export interface HandoffEvidence {readonly requirementsHash:string;readonly changes:readonly Readonly<{ref:string;sha256:string}>[];readonly tests:readonly Readonly<{ref:string;sha256:string}>[];readonly blockers:readonly string[];readonly nextActions:readonly string[]}
export interface WorkflowHandoff {readonly executionId:string;readonly sequence:number;readonly decision:'completed'|'qa-failed'|'requirements-conflict';readonly evidence:HandoffEvidence;readonly cleanupRef:string}
export interface UnlaunchedStepPlan {readonly executionId:string;readonly runId:string;readonly revision:number;readonly nodeId:string;readonly stepHash:string;readonly planHash:string}
export interface OperatorStepReceipt {readonly approvalRef:string;readonly supervisorRef:string;readonly evidenceRef:string}
export interface StepReconciliation extends OperatorStepReceipt {readonly executionId:string;readonly runId:string;readonly sourceRevision:number;readonly targetRevision:number;readonly stepHash:string;readonly planHash:string;readonly eventId:string;readonly receiptHash:string}
export interface OperatorInspection {readonly run:WorkflowRun;readonly plan:UnlaunchedStepPlan|null;readonly reason:'not-work-node'|'no-reservation'|'not-unlaunched'|'task-busy'|null;readonly latestAudit:StepReconciliation|null}
export interface WorkflowTaskInspection {
 readonly run:WorkflowRun;readonly eventTotal:number;readonly stepTotal:number;
 readonly events:readonly Readonly<{revision:number;type:string;nodeId:string}>[];
 readonly steps:readonly Readonly<{executionId:string;nodeId:string;revision:number;executionState:string|null;admitted:boolean;cleanupConfirmed:boolean;finished:boolean;reconciled:boolean}>[];
 readonly review:Readonly<{proposalHash:string;artifactHash:string;commitHash:string|null;nodeId:string;revision:number;purpose:'analysis'|'merge';decision:'pending'|'approved'|'rejected'|'unknown'}>|null;
}
export interface WorkflowHandoffHooks {readonly input:(runId:string)=>unknown;readonly finish:(run:WorkflowRun,step:WorkflowStep,receipt:WorkflowHandoff)=>void;readonly event:(run:WorkflowRun,event:WorkflowRunEvent)=>void}
/** Trusted metadata orchestrator. Never invokes providers, commands, Git or merge. */
export class WorkflowRepository {
 constructor(private readonly db:DatabaseSync,private readonly tx:<T>(f:()=>T)=>T,private readonly actions:ActionRepository,private readonly memory:MemoryRepository,private readonly rules:RuleRepository,private readonly skills?:SkillRepository,private readonly soloGuard?:(run:WorkflowRunInput,agentId?:string)=>void,private readonly soloWorkflow?:(workflowId:string)=>boolean,private readonly routeCreate?:()=>boolean,private readonly routeVerify?:(run:WorkflowRunInput,agentId?:string)=>void,private readonly handoffHooks?:WorkflowHandoffHooks){}
 #verified(runId:string):boolean{const run=this.get(runId),v=this.version(run.workflowId,run.version);if(!v.approvalRef.startsWith('team-route-v1-'))return false;const r=this.db.prepare('SELECT body_json FROM team_routes WHERE run_id=?').get(runId);if(!r||typeof r['body_json']!=='string'||Buffer.byteLength(r['body_json'])>262144)throw Error('TEAM_ROUTE_REQUIRED');const verified=Object.hasOwn(JSON.parse(r['body_json']).input,'handoffPolicyHash');if(verified&&!this.handoffHooks)throw Error('HANDOFF_VERIFIER_REQUIRED');return verified;}
 #catalog():WorkflowCatalog{
  return {roles:(this.db.prepare('SELECT id FROM studio_roles WHERE archived=0 ORDER BY id').all() as Row[]).map(r=>String(r['id'])),agents:(this.db.prepare('SELECT a.id FROM studio_agents a JOIN studio_roles r ON r.id=a.role_id WHERE a.archived=0 AND r.archived=0 ORDER BY a.id').all() as Row[]).map(r=>String(r['id']))};
 }
 publish(input:WorkflowInput,expectedVersion:number):WorkflowVersion{
  if(this.soloWorkflow?.(input.id))throw Error('SOLO_WORKFLOW_RESERVED');if(!Number.isSafeInteger(expectedVersion)||expectedVersion<0)throw Error('WORKFLOW_VERSION_CONFLICT');
  return this.tx(()=>{
   const version=createWorkflowVersion(input,this.#catalog());if(version.version!==expectedVersion+1)throw Error('WORKFLOW_VERSION_CONFLICT');
   const latest=this.db.prepare('SELECT version,project_id FROM workflow_versions WHERE workflow_id=? ORDER BY version DESC LIMIT 1').get(version.id) as Row|undefined;
   if(Number(latest?.['version']??0)!==expectedVersion)throw Error('WORKFLOW_VERSION_CONFLICT');if(latest&&latest['project_id']!==version.projectId)throw Error('WORKFLOW_SCOPE_MISMATCH');
   this.db.prepare('INSERT INTO workflow_versions VALUES (?,?,?,?,?)').run(version.id,version.version,version.projectId,version.hash,JSON.stringify(version));return version;
  });
 }
 version(workflowId:string,version:number):WorkflowVersion{
  if(!validId(workflowId)||!Number.isSafeInteger(version)||version<1)throw Error('WORKFLOW_REFERENCE_INVALID');const row=this.db.prepare('SELECT * FROM workflow_versions WHERE workflow_id=? AND version=?').get(workflowId,version) as Row|undefined;if(!row)throw Error('WORKFLOW_NOT_FOUND');
  const v=JSON.parse(String(row['body_json'])) as WorkflowVersion,roles=new Set<string>(),agents=new Set<string>();
  for(const n of v.graph.nodes)if(n.kind==='work'){if(n.selector.kind==='role')roles.add(n.selector.roleId);else agents.add(n.selector.agentId);}
  const clean=verifyWorkflowVersion(v,{roles:[...roles],agents:[...agents]});if(clean.id!==workflowId||clean.version!==version||clean.projectId!==row['project_id']||clean.hash!==row['hash'])throw Error('WORKFLOW_VERSION_CORRUPT');return clean;
 }
 #guard(s:WorkflowRunInput):void{
  const pinned=this.version(s.workflowId,s.version);if(pinned.approvalRef.startsWith('team-route-v1-')){if(!this.routeVerify)throw Error('TEAM_ROUTE_VERIFIER_REQUIRED');this.routeVerify(s);}
  this.soloGuard?.(s);
  const agent=this.db.prepare('SELECT a.id FROM studio_agents a JOIN studio_roles r ON r.id=a.role_id WHERE a.id=? AND a.archived=0 AND r.archived=0').get(s.agentId);if(!agent)throw Error('WORKFLOW_AGENT_UNAVAILABLE');
  const task=this.db.prepare('SELECT * FROM execution_tasks WHERE task_id=?').get(s.taskId) as Row|undefined;
  if(task&&task['project_id']!==s.projectId)throw Error('WORKFLOW_SCOPE_MISMATCH');if(task?.['active_execution_id'])throw Error('WORKFLOW_TASK_NOT_QUIESCENT');
  const latest=this.db.prepare('SELECT * FROM executions WHERE task_id=? ORDER BY rowid DESC LIMIT 1').get(s.taskId) as Row|undefined;
  if(latest&&(latest['agent_id']!==s.agentId||latest['project_id']!==s.projectId))throw Error('WORKFLOW_SCOPE_MISMATCH');
  if(latest&&['running','paused_quota','paused_auth'].includes(String(latest['state'])))throw Error('WORKFLOW_TASK_PAUSED');
  if(this.actions.pending(s.taskId))throw Error('ACTION_RECONCILIATION_REQUIRED');
  const binding=this.db.prepare('SELECT * FROM studio_task_workflows WHERE task_id=?').get(s.taskId) as Row|undefined;
  if(binding&&(binding['project_id']!==s.projectId||binding['agent_id']!==s.agentId||binding['workflow_id']!==s.workflowId))throw Error('WORKFLOW_SCOPE_MISMATCH');
  const memory=this.db.prepare('SELECT content_json FROM memory_contexts WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY revision DESC LIMIT 1').get(s.projectId,s.agentId,s.taskId) as Row|undefined;
  if(memory&&JSON.parse(String(memory['content_json'])).workflowVersion!==s.workflowId)throw Error('WORKFLOW_MEMORY_MISMATCH');
 }
 createRun(source:WorkflowRunInput):WorkflowRun{
  keys(source,['runId','projectId','taskId','agentId','workflowId','version','workflowHash']);if(![source.runId,source.projectId,source.taskId,source.agentId,source.workflowId].every(validId)||!digest(source.workflowHash))throw Error('WORKFLOW_RUN_INVALID');const input=Object.freeze({...source});
  return this.tx(()=>{
   return this.#createRun(input);
  });
 }
 #createRun(input:WorkflowRunInput):WorkflowRun{
   if(!this.db.isTransaction)throw Error('WORKFLOW_TRANSACTION_REQUIRED');
   if(this.version(input.workflowId,input.version).approvalRef.startsWith('team-route-v1-')&&this.routeCreate?.()!==true)throw Error('TEAM_ROUTE_CREATE_REQUIRED');
   if(this.soloWorkflow?.(input.workflowId))throw Error('SOLO_WORKFLOW_RESERVED');this.#guard(input);const version=this.version(input.workflowId,input.version);if(version.projectId!==input.projectId||version.hash!==input.workflowHash)throw Error('WORKFLOW_PIN_MISMATCH');verifyWorkflowVersion(version,this.#catalog());
   if(this.db.prepare('SELECT 1 FROM workflow_runs WHERE run_id=? OR task_id=?').get(input.runId,input.taskId))throw Error('WORKFLOW_RUN_ALREADY_EXISTS');
   this.db.prepare('INSERT INTO workflow_runs VALUES (?,?,?,?,?,?,?)').run(input.runId,input.projectId,input.taskId,input.agentId,input.workflowId,input.version,input.workflowHash);
   this.db.prepare('INSERT INTO studio_task_workflows VALUES (?,?,?,?) ON CONFLICT(task_id) DO NOTHING').run(input.taskId,input.projectId,input.agentId,input.workflowId);
   const run:WorkflowRun={...input,revision:0,state:initialWorkflowSnapshot(version),approval:null};this.#save(run);return frozen(run);
 }
 #save(run:WorkflowRun):void{
  const body=JSON.stringify(run);this.db.prepare('INSERT INTO workflow_run_revisions VALUES (?,?,?,?)').run(run.runId,run.revision,body,hash(run));
 }
 #taskAgent(agentId:string):TaskAgentPin{
  const row=this.db.prepare('SELECT a.id,a.name,a.revision,a.role_id,r.name AS role_name,r.revision AS role_revision FROM studio_agents a JOIN studio_roles r ON r.id=a.role_id WHERE a.id=? AND a.archived=0 AND r.archived=0').get(agentId) as Row|undefined;
  if(!row)throw Error('TASK_AGENT_UNAVAILABLE');return frozen({id:String(row['id']),name:String(row['name']),revision:Number(row['revision']),roleId:String(row['role_id']),roleName:String(row['role_name']),roleRevision:Number(row['role_revision'])});
 }
 taskCatalog(projectId:string):TaskCatalog{
  if(!validId(projectId))throw Error('TASK_SCOPE_INVALID');return this.tx(()=>{
   const agents=this.db.prepare('SELECT a.id FROM studio_agents a JOIN studio_roles r ON r.id=a.role_id WHERE a.archived=0 AND r.archived=0 ORDER BY a.id LIMIT 101').all();
   const soloFilter=this.soloWorkflow?' AND workflow_id NOT IN (SELECT r.workflow_id FROM workflow_runs r JOIN solo_runs s ON s.run_id=r.run_id)':'';const versions=this.db.prepare('SELECT workflow_id,MAX(version) AS version FROM workflow_versions WHERE project_id=?'+soloFilter+' GROUP BY workflow_id ORDER BY workflow_id LIMIT 101').all(projectId);
   if(agents.length>100||versions.length>100)throw Error('TASK_CATALOG_LIMIT');
   return frozen({agents:agents.map(a=>this.#taskAgent(String(a['id']))),workflows:versions.map(row=>{const v=this.version(String(row['workflow_id']),Number(row['version']));verifyWorkflowVersion(v,this.#catalog());return {workflowId:v.id,version:v.version,workflowHash:v.hash};})});
  });
 }
 #taskDefinition(request:TaskCreateRequest):TaskDefinition{return normalizeTaskDefinition({title:request.title,requirements:request.requirements,acceptanceCriteria:request.acceptanceCriteria});}
 #taskPlan(projectId:string,request:TaskCreateRequest,runId:string,taskId:string):TaskCreationPlan{
  if(this.soloWorkflow?.(request.workflowId))throw Error('SOLO_WORKFLOW_RESERVED');if(![projectId,runId,taskId].every(validId))throw Error('TASK_SCOPE_INVALID');
  const version=this.version(request.workflowId,request.version),latest=this.db.prepare('SELECT MAX(version) AS version FROM workflow_versions WHERE workflow_id=? AND project_id=?').get(request.workflowId,projectId);
  if(version.projectId!==projectId||version.hash!==request.workflowHash||latest?.['version']!==request.version)throw Error('TASK_WORKFLOW_CHANGED');verifyWorkflowVersion(version,this.#catalog());
  const agent=this.#taskAgent(request.agentId),run={runId,taskId,projectId,agentId:request.agentId,workflowId:request.workflowId,version:request.version,workflowHash:request.workflowHash};
  const rules=this.rules.preview({projectId,agentId:request.agentId,taskId,workflowId:request.workflowId});
  const body={projectId,request,run,agent,ruleVersionHashes:rules.ruleVersionHashes,effectiveRulesHash:rules.hash};return frozen({...body,planHash:hash(body)});
 }
 prepareTask(projectId:string,source:TaskCreateRequest):TaskCreationPlan{const request=normalizeTaskCreateRequest(source);return this.tx(()=>this.#taskPlan(projectId,request,randomUUID(),randomUUID()));}
 #taskRecord(row:Row):TaskCreationRecord{
  const record=JSON.parse(String(row['body_json'])) as TaskCreationRecord;if(hash(record)!==row['body_hash'])throw Error('TASK_CREATION_CORRUPT');exactTaskKeys(record,['plan','contextHash','requirementsHash']);
  const p=record.plan;exactTaskKeys(p,['projectId','request','run','agent','ruleVersionHashes','effectiveRulesHash','planHash']);const {planHash,...body}=p;
  const request=normalizeTaskCreateRequest(p.request),requirements=canonicalTaskRequirements(this.#taskDefinition(request));
  const live=this.getProjectRun(p.projectId,p.run.runId),initial=this.memory.get({projectId:p.projectId,agentId:p.run.agentId,taskId:p.run.taskId},1);
  if(hash(body)!==planHash||JSON.stringify(request)!==JSON.stringify(p.request)||row['project_id']!==p.projectId||row['task_id']!==p.run.taskId||row['run_id']!==p.run.runId||row['request_id']!==request.requestId||row['request_hash']!==hash({projectId:p.projectId,request})||row['requirements_text']!==requirements||record.requirementsHash!==bytesHash(requirements)||!live||!initial||initial.hash!==record.contextHash||initial.content.requirements!==requirements||['projectId','agentId','taskId','workflowId','version','workflowHash','runId'].some(k=>live[k as keyof WorkflowRun]!==p.run[k as keyof WorkflowRunInput])||request.agentId!==p.run.agentId||request.workflowId!==p.run.workflowId||request.version!==p.run.version||request.workflowHash!==p.run.workflowHash)throw Error('TASK_CREATION_CORRUPT');
  return frozen(record);
 }
 lookupTask(projectId:string,source:TaskCreateRequest):TaskCreationRecord|undefined{
  if(!validId(projectId))throw Error('TASK_SCOPE_INVALID');const request=normalizeTaskCreateRequest(source),row=this.db.prepare('SELECT * FROM studio_task_creations WHERE project_id=? AND request_id=?').get(projectId,request.requestId) as Row|undefined;
  if(!row)return undefined;if(row['request_hash']!==hash({projectId,request}))throw Error('TASK_REQUEST_ID_CONFLICT');return this.#taskRecord(row);
 }
 taskDefinition(projectId:string,runId:string):TaskCreationRecord|undefined{if(!validId(projectId)||!validId(runId))throw Error('TASK_SCOPE_INVALID');const row=this.db.prepare('SELECT * FROM studio_task_creations WHERE project_id=? AND run_id=?').get(projectId,runId) as Row|undefined;return row?this.#taskRecord(row):undefined;}
 commitTask(source:TaskCreationPlan):TaskCreationRecord{
  // Snapshot a bounded request and opaque plan pin before entering the transaction.
  exactTaskKeys(source,['projectId','request','run','agent','ruleVersionHashes','effectiveRulesHash','planHash']);const projectId=source.projectId,request=normalizeTaskCreateRequest(source.request),runId=source.run.runId,taskId=source.run.taskId,planHash=source.planHash;
  if(!digest(planHash))throw Error('TASK_PLAN_INVALID');
  return this.tx(()=>{
   const existing=this.lookupTask(projectId,request);if(existing)return existing;
   const plan=this.#taskPlan(projectId,request,runId,taskId);if(plan.planHash!==planHash)throw Error('TASK_PLAN_CHANGED');
   const scope={projectId,agentId:request.agentId,taskId};if(this.db.prepare('SELECT 1 FROM memory_contexts WHERE task_id=?').get(taskId))throw Error('TASK_CONTEXT_EXISTS');
   const requirements=canonicalTaskRequirements(this.#taskDefinition(request)),context=putContextInTransaction(this.db,this.memory,scope,0,{requirements,decisions:[],ruleVersionHashes:plan.ruleVersionHashes,workflowVersion:request.workflowId,knowledge:[],completedSteps:[],pendingActions:[]});
   this.#createRun(plan.run);
   this.db.prepare('INSERT INTO workflow_controlled_runs VALUES (?)').run(plan.run.runId);
   const record:TaskCreationRecord=frozen({plan,contextHash:context.hash,requirementsHash:bytesHash(requirements)});
   this.db.prepare('INSERT INTO studio_task_creations VALUES (?,?,?,?,?,?,?,?)').run(taskId,runId,projectId,request.requestId,hash({projectId,request}),requirements,JSON.stringify(record),hash(record));
   return record;
  });
 }
 get(runId:string,revision?:number):WorkflowRun{
  if(!validId(runId)||revision!==undefined&&(!Number.isSafeInteger(revision)||revision<0))throw Error('WORKFLOW_REFERENCE_INVALID');
  const row=(revision===undefined?this.db.prepare('SELECT * FROM workflow_run_revisions WHERE run_id=? ORDER BY revision DESC LIMIT 1').get(runId):this.db.prepare('SELECT * FROM workflow_run_revisions WHERE run_id=? AND revision=?').get(runId,revision)) as Row|undefined;if(!row)throw Error('WORKFLOW_RUN_NOT_FOUND');
  const run=JSON.parse(String(row['body_json'])) as WorkflowRun,identity=this.db.prepare('SELECT * FROM workflow_runs WHERE run_id=?').get(runId) as Row|undefined;
  if(hash(run)!==row['hash']||run.runId!==runId||run.revision!==row['revision']||!identity||run.projectId!==identity['project_id']||run.agentId!==identity['agent_id']||run.taskId!==identity['task_id']||run.workflowId!==identity['workflow_id']||run.version!==identity['version']||run.workflowHash!==identity['workflow_hash']||run.state.workflowHash!==run.workflowHash)throw Error('WORKFLOW_RUN_CORRUPT');
  verifyWorkflowSnapshot(this.version(run.workflowId,run.version),run.state);
  return frozen(run);
 }
 listRuns(projectId:string,limit=50):readonly WorkflowRun[]{
  if(!validId(projectId)||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('WORKFLOW_REFERENCE_INVALID');
  const rows=this.db.prepare('SELECT run_id FROM workflow_runs WHERE project_id=? ORDER BY run_id LIMIT ?').all(projectId,limit) as Row[];return Object.freeze(rows.map(r=>this.get(String(r['run_id']))));
 }
 getProjectRun(projectId:string,runId:string):WorkflowRun|undefined{
  if(!validId(projectId)||!validId(runId))throw Error('WORKFLOW_REFERENCE_INVALID');
  if(!this.db.prepare('SELECT 1 FROM workflow_runs WHERE project_id=? AND run_id=?').get(projectId,runId))return undefined;
  return this.get(runId);
 }
 /** Bounded, internally consistent journal projection; no command, payload or repository access. */
 inspectTask(projectId:string,runId:string):WorkflowTaskInspection|undefined{
  if(!validId(projectId)||!validId(runId))throw Error('WORKFLOW_REFERENCE_INVALID');
  return this.tx(()=>{
   const run=this.getProjectRun(projectId,runId);if(!run)return undefined;
   const eventTotal=Number(this.db.prepare('SELECT COUNT(*) AS n FROM workflow_run_events WHERE run_id=?').get(runId)!['n']),stepTotal=Number(this.db.prepare('SELECT COUNT(*) AS n FROM workflow_steps WHERE run_id=? AND project_id=?').get(runId,projectId)!['n']);
   const known=['next','completed','qa-failed','requirements-conflict','error','cancelled','quota','auth-required','approved','rejected','propose-approval'];
   const events=this.db.prepare("SELECT revision,json_extract(event_json,'$.type') AS type,json_extract(event_json,'$.kind') AS kind,json_extract(event_json,'$.stage') AS stage FROM workflow_run_events WHERE run_id=? ORDER BY revision DESC LIMIT 50").all(runId).reverse().map(row=>{
    const revision=Number(row['revision']);if(!Number.isSafeInteger(revision)||revision<1||revision>run.revision)throw Error('WORKFLOW_HISTORY_CORRUPT');const snapshot=this.get(runId,revision);
    const raw=row['type'],type=typeof raw==='string'&&known.includes(raw)?raw:raw==='operator-unlaunched-reconciliation'?'operator-reconciled':row['kind']==='workflow-recovery'&&row['stage']==='enter'?'recovery-enter':row['kind']==='workflow-recovery'&&row['stage']==='resume'?'recovery-resume':'unknown';
    return {revision,type,nodeId:snapshot.state.nodeId};
   });
   const steps=this.db.prepare(`SELECT s.execution_id,s.revision,s.task_id,e.state,e.project_id AS execution_project,e.task_id AS execution_task,a.execution_id AS admitted,c.execution_id AS cleanup,f.execution_id AS finished,r.execution_id AS reconciled FROM workflow_steps s LEFT JOIN executions e ON e.execution_id=s.execution_id LEFT JOIN workflow_step_admissions a ON a.execution_id=s.execution_id LEFT JOIN workflow_step_cleanup c ON c.execution_id=s.execution_id LEFT JOIN workflow_step_finishes f ON f.execution_id=s.execution_id LEFT JOIN workflow_step_reconciliations r ON r.execution_id=s.execution_id WHERE s.run_id=? AND s.project_id=? ORDER BY s.revision DESC,s.execution_id DESC LIMIT 50`).all(runId,projectId).reverse().map(row=>{
    const step=this.step(String(row['execution_id']));if(step.projectId!==projectId||step.runId!==runId||step.revision!==row['revision']||step.taskId!==row['task_id']||step.revision>run.revision||row['state']!==null&&(row['execution_project']!==projectId||row['execution_task']!==step.taskId))throw Error('WORKFLOW_STEP_CORRUPT');
    return {executionId:step.executionId,nodeId:step.nodeId,revision:step.revision,executionState:row['state']===null?null:String(row['state']),admitted:row['admitted']!==null,cleanupConfirmed:row['cleanup']!==null,finished:row['finished']!==null,reconciled:row['reconciled']!==null};
   });
   // Review is independent from the bounded timeline; never use an unrelated historical approval.
   const proposal=this.db.prepare("SELECT revision FROM workflow_run_events WHERE run_id=? AND json_extract(event_json,'$.type')='propose-approval' ORDER BY revision DESC LIMIT 1").get(runId);
   let review:WorkflowTaskInspection['review']=null;
   if(proposal){const revision=Number(proposal['revision']);if(revision>run.revision)throw Error('WORKFLOW_HISTORY_CORRUPT');const target=this.get(runId,revision).approval,node=target&&this.version(run.workflowId,run.version).graph.nodes.find(n=>n.id===target.nodeId);if(!target||target.revision!==revision||node?.kind!=='approval')throw Error('WORKFLOW_APPROVAL_CORRUPT');
    let decision:'pending'|'approved'|'rejected'|'unknown'=revision===run.revision?'pending':'unknown';
    if(revision<run.revision){const next=this.db.prepare("SELECT json_extract(event_json,'$.type') AS type,json_extract(event_json,'$.proposalHash') AS hash,json_extract(event_json,'$.artifactHash') AS artifact,json_extract(event_json,'$.commitHash') AS commit_hash FROM workflow_run_events WHERE run_id=? AND revision=?").get(runId,revision+1);if(next&&next['hash']===target.proposalHash&&next['artifact']===target.artifactHash&&(next['commit_hash']??null)===target.commitHash&&(next['type']==='approved'||next['type']==='rejected'))decision=next['type'];}
    review={proposalHash:target.proposalHash,artifactHash:target.artifactHash,commitHash:target.commitHash,nodeId:target.nodeId,revision,purpose:node.purpose,decision};
   }
   return frozen({run,eventTotal,stepTotal,events,steps,review});
  });
 }
 inspectEvidence(projectId:string,runId:string):WorkflowEvidenceInspection|undefined{if(!validId(projectId)||!validId(runId))throw Error('WORKFLOW_REFERENCE_INVALID');return this.tx(()=>inspectWorkflowEvidence(this.db,this,this.memory,this.rules,projectId,runId));}
 advance(runId:string,expectedRevision:number,source:WorkflowRunEvent):WorkflowRun{
  return this.tx(()=>this.#advance(runId,expectedRevision,source));
 }
 /** Exact analysis-only journal receipt. Does not attest human identity or artifact contents. */
 #analysisReceipt(projectId:string,runId:string,revision:number,event:WorkflowRunEvent):WorkflowRun|undefined{
  keys(event,['eventId','type','proposalHash','artifactHash','approvalRef']);
  if(!validId(projectId)||!validId(runId)||!validId(event.eventId)||!Number.isSafeInteger(revision)||revision<1||!['approved','rejected'].includes(event.type))throw Error('WORKFLOW_ANALYSIS_INVALID');
  if(!this.getProjectRun(projectId,runId))throw Error('WORKFLOW_RUN_NOT_FOUND');
  const old=this.db.prepare('SELECT * FROM workflow_run_events WHERE run_id=? AND event_id=?').get(runId,event.eventId) as Row|undefined;
  if(!old)return undefined;
  if(old['revision']!==revision+1||old['payload_hash']!==hash({expectedRevision:revision,event})||old['event_json']!==JSON.stringify(event))throw Error('WORKFLOW_ANALYSIS_CONFLICT');
  const before=this.get(runId,revision),after=this.get(runId,revision+1),version=this.version(before.workflowId,before.version),node=version.graph.nodes.find(n=>n.id===before.state.nodeId),p=before.approval;
  if(node?.kind!=='approval'||node.purpose!=='analysis'||!p||p.revision!==revision||p.nodeId!==node.id||p.commitHash!==null||p.proposalHash!==('proposalHash' in event?event.proposalHash:null)||p.artifactHash!==event.artifactHash||!('approvalRef' in event)||!validId(event.approvalRef))throw Error('WORKFLOW_ANALYSIS_CONFLICT');
  if(hash({...before,revision:revision+1,state:transitionWorkflow(version,before.state,event.type),approval:null})!==hash(after))throw Error('WORKFLOW_ANALYSIS_CONFLICT');
  return after;
 }
 analysisDecisionReceipt(projectId:string,runId:string,revision:number,event:WorkflowRunEvent):WorkflowRun|undefined{return this.tx(()=>this.#analysisReceipt(projectId,runId,revision,event));}
 recordAnalysisDecision(projectId:string,runId:string,revision:number,event:WorkflowRunEvent):WorkflowRun{
  return this.tx(()=>{
   const existing=this.#analysisReceipt(projectId,runId,revision,event);if(existing)return existing;
   const before=this.getProjectRun(projectId,runId),node=before&&this.version(before.workflowId,before.version).graph.nodes.find(n=>n.id===before.state.nodeId);
   if(!before||before.revision!==revision||node?.kind!=='approval'||node.purpose!=='analysis'||before.approval?.commitHash!==null)throw Error('WORKFLOW_ANALYSIS_STALE');
   return this.#advance(runId,revision,event);
  });
 }
 #advance(runId:string,expectedRevision:number,source:WorkflowRunEvent,authority?:string):WorkflowRun{
  keys(source,['eventId','type','proposalHash','artifactHash','commitHash','approvalRef']);if(!validId(source.eventId)||!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw Error('WORKFLOW_EVENT_INVALID');
  const event=Object.freeze({...source}),payload=hash({expectedRevision,event});if(this.#verified(runId))this.handoffHooks!.event(this.get(runId),event);
  {
   const old=this.db.prepare('SELECT * FROM workflow_run_events WHERE run_id=? AND event_id=?').get(runId,event.eventId) as Row|undefined;
   if(old){if(old['payload_hash']!==payload)throw Error('WORKFLOW_EVENT_ID_CONFLICT');return this.get(runId,Number(old['revision']));}
   const before=this.get(runId);if(before.revision!==expectedRevision)throw Error('WORKFLOW_REVISION_CONFLICT');this.#guard(before);
   if(before.state.recovery)throw Error('WORKFLOW_RECOVERY_ACTIVE');
   const version=this.version(before.workflowId,before.version),node=version.graph.nodes.find(n=>n.id===before.state.nodeId)!;if(node.kind==='pause'||node.kind==='done')throw Error('WORKFLOW_TERMINAL');
   if(this.db.prepare('SELECT 1 FROM workflow_controlled_runs WHERE run_id=?').get(runId)){
    if(node.kind==='work'&&!authority)throw Error('WORKFLOW_HANDOFF_REQUIRED');
    if(this.db.prepare('SELECT 1 FROM workflow_steps s LEFT JOIN workflow_step_finishes f ON f.execution_id=s.execution_id LEFT JOIN workflow_step_reconciliations r ON r.execution_id=s.execution_id WHERE s.run_id=? AND f.execution_id IS NULL AND r.execution_id IS NULL AND s.execution_id<>?').get(runId,authority??''))throw Error('WORKFLOW_STEP_UNRESOLVED');
   }
   let state=before.state,approval:WorkflowApprovalTarget|null=null;
   if(event.type==='propose-approval'){
    keys(event,['eventId','type','artifactHash','commitHash']);if(node.kind!=='approval'||before.approval||!digest(event.artifactHash)||node.purpose==='merge'&&(typeof event.commitHash!=='string'||!/^[a-f0-9]{40}$/.test(event.commitHash))||node.purpose==='analysis'&&event.commitHash!==undefined)throw Error('WORKFLOW_APPROVAL_INVALID');
    const target={nodeId:node.id,revision:before.revision+1,artifactHash:event.artifactHash,commitHash:event.commitHash??null};approval=Object.freeze({...target,proposalHash:hash({runId,workflowHash:version.hash,...target})});
   }else{
    if(node.kind==='approval'){
     keys(event,['eventId','type','proposalHash','artifactHash','commitHash','approvalRef']);const p=before.approval;
     if(!p||!['approved','rejected'].includes(event.type)||!validId(event.approvalRef)||event.proposalHash!==p.proposalHash||event.artifactHash!==p.artifactHash||(event.commitHash??null)!==p.commitHash)throw Error('WORKFLOW_APPROVAL_MISMATCH');
    }else keys(event,['eventId','type']);
    state=transitionWorkflow(version,before.state,event.type);
   }
   const run:WorkflowRun={...before,revision:before.revision+1,state,approval};this.#save(run);
   this.db.prepare('INSERT INTO workflow_run_events VALUES (?,?,?,?,?)').run(runId,event.eventId,payload,run.revision,JSON.stringify(event));return frozen(run);
  }
 }
 enableControlled(runId:string,revision:number):void{
  this.tx(()=>{const run=this.get(runId);if(run.revision!==revision)throw Error('WORKFLOW_REVISION_CONFLICT');this.#guard(run);if(this.db.prepare('SELECT 1 FROM workflow_controlled_runs WHERE run_id=?').get(runId))return;this.db.prepare('INSERT INTO workflow_controlled_runs VALUES (?)').run(runId);});
 }
 step(executionId:string):WorkflowStep{
  if(!validId(executionId))throw Error('WORKFLOW_REFERENCE_INVALID');const row=this.db.prepare('SELECT body_json,hash FROM workflow_steps WHERE execution_id=?').get(executionId) as Row|undefined;if(!row)throw Error('WORKFLOW_STEP_NOT_FOUND');const step=JSON.parse(String(row['body_json'])) as WorkflowStep;const {stepHash,...body}=step;if(hash(body)!==stepHash||stepHash!==row['hash']||step.executionId!==executionId)throw Error('WORKFLOW_STEP_CORRUPT');return frozen(step);
 }
 #worker(agentId:string){
  const r=this.db.prepare(`SELECT a.role_id,r.revision AS role_revision,b.id AS binding_id,c.id AS account_id,c.revision AS account_revision FROM studio_agents a JOIN studio_roles r ON r.id=a.role_id JOIN studio_bindings b ON b.agent_id=a.id AND b.ended_at IS NULL JOIN studio_accounts c ON c.id=b.account_id WHERE a.id=? AND a.archived=0 AND r.archived=0 AND c.archived=0 AND c.authenticated=1 AND c.identity_verified=1 AND c.status='ready'`).get(agentId) as Row|undefined;
  if(!r)throw Error('WORKFLOW_WORKER_UNAVAILABLE');return r;
 }
 stepInput(runId:string,request:string,executionId?:string):string{
  if(!validId(runId)||typeof request!=='string'||Buffer.byteLength(request)>262144)throw Error('WORKFLOW_STEP_INVALID');
  const previous=this.db.prepare('SELECT f.receipt_json FROM workflow_step_finishes f JOIN workflow_steps s ON s.execution_id=f.execution_id WHERE s.run_id=? ORDER BY s.revision DESC LIMIT 1').get(runId) as Row|undefined;
  const recovery=this.db.prepare('SELECT e.body_json,e.body_hash FROM workflow_recovery_entries e JOIN workflow_recovery_resumes r ON r.source_execution_id=e.source_execution_id WHERE e.run_id=? ORDER BY r.revision DESC LIMIT 1').get(runId) as Row|undefined;
  if(recovery&&hash(JSON.parse(String(recovery['body_json'])))!==recovery['body_hash'])throw Error('WORKFLOW_RECOVERY_CORRUPT');
  const verified=this.#verified(runId)?this.handoffHooks!.input(runId):undefined;const base=JSON.stringify({...(verified?{verifiedHandoff:verified}:{}),request,previousHandoff:previous?JSON.parse(String(previous['receipt_json'])) as unknown:null,...(recovery?{workflowRecovery:JSON.parse(String(recovery['body_json'])) as unknown}:{})});
  const pin=executionId?this.skills?.step(executionId):undefined;if(pin&&pin.context.runId!==runId)throw Error('SKILL_RUN_CONTEXT_CHANGED');return pin?this.skills!.compile(base,pin):base;
 }
 planStep(runId:string,revision:number,options:{executionId:string;agentId:string;request:string;controls:ExecutionControls;policy:ExecutionPolicy}):WorkflowStep{
  keys(options,['executionId','agentId','request','controls','policy']);if(!validId(options.executionId)||!validId(options.agentId)||typeof options.request!=='string'||Buffer.byteLength(options.request)>262144)throw Error('WORKFLOW_STEP_INVALID');
  const controls=normalizeExecutionControls(options.controls),policy=normalizeExecutionPolicy(options.policy),executionId=options.executionId,agentId=options.agentId,request=options.request;
  return this.tx(()=>{
   const run=this.get(runId);if(run.revision!==revision)throw Error('WORKFLOW_REVISION_CONFLICT');this.#guard(run);this.soloGuard?.(run,agentId);
   if(run.state.recovery)throw Error('WORKFLOW_RECOVERY_ACTIVE');
   const continuation=this.db.prepare('SELECT e.source_execution_id FROM workflow_recovery_entries e JOIN workflow_recovery_resumes r ON r.source_execution_id=e.source_execution_id WHERE e.run_id=? AND r.revision=?').get(runId,run.revision) as Row|undefined;
   if(continuation)this.#recoverySource(String(continuation['source_execution_id']));
   const sources=this.db.prepare('SELECT source_execution_id FROM workflow_recovery_entries WHERE run_id=?').all(runId) as Row[];
   if(sources.some(s=>this.step(String(s['source_execution_id'])).policy.trust==='untrusted')&&policy.trust!=='untrusted')throw Error('WORKFLOW_RECOVERY_TRUST_UPGRADE');
   if(!this.db.prepare('SELECT 1 FROM workflow_controlled_runs WHERE run_id=?').get(runId))throw Error('WORKFLOW_CONTROL_REQUIRED');
   const node=this.version(run.workflowId,run.version).graph.nodes.find(n=>n.id===run.state.nodeId)!;if(node.kind!=='work')throw Error('WORKFLOW_NOT_WORK_NODE');
   if(this.db.prepare('SELECT 1 FROM workflow_steps WHERE run_id=? AND revision=? OR execution_id=?').get(runId,revision,executionId)||this.db.prepare('SELECT 1 FROM executions WHERE execution_id=?').get(executionId))throw Error('WORKFLOW_STEP_ALREADY_RESERVED');
   const worker=this.#worker(agentId);if(node.selector.kind==='role'?node.selector.roleId!==worker['role_id']:node.selector.agentId!==agentId)throw Error('WORKFLOW_SELECTOR_MISMATCH');
   const parent=this.memory.latest({projectId:run.projectId,agentId:run.agentId,taskId:run.taskId});if(!parent)throw Error('WORKFLOW_PARENT_CONTEXT_REQUIRED');
   const taskId='ws-'+hash({runId,revision}),s={projectId:run.projectId,agentId,taskId};
   const effective=this.rules.preview({...s,workflowId:run.workflowId});const content=normalizeContext({...parent.content,ruleVersionHashes:effective.ruleVersionHashes,workflowVersion:run.workflowId}),digest=contextHash(s,1,content);
   if(this.memory.latest(s))throw Error('WORKFLOW_CHILD_CONTEXT_EXISTS');
   const context=JSON.parse(buildContext({...s,revision:1,hash:digest,content},262144).text) as unknown;
   const skillPin=this.skills?.plan(run,{taskId,agentId,roleId:String(worker['role_id'])});const stepRequest=this.stepInput(runId,request);
   const input=JSON.stringify({schemaVersion:1,kind:'fresh-context',executionId,context,request:skillPin?this.skills!.compile(stepRequest,skillPin):stepRequest});if(Buffer.byteLength(input)>262144)throw Error('MANDATORY_CONTEXT_BUDGET_EXCEEDED');
   this.db.prepare('INSERT INTO memory_contexts VALUES (?,?,?,?,?,?)').run(s.projectId,s.agentId,s.taskId,1,digest,JSON.stringify(content));
   this.db.prepare('INSERT INTO memory_input_preparations VALUES (?,?,?,?,?,?,?)').run(bytesHash(input),executionId,s.projectId,s.agentId,s.taskId,1,digest);
   const permissions:Permissions=Object.freeze({write:node.permissions.write==='allow'&&effective.permissions.write==='allow'?'allow':'deny',commands:node.permissions.commands==='allow'&&effective.permissions.commands==='allow'?'allow':'deny',network:node.permissions.network==='allow'&&effective.permissions.network==='allow'?'allow':'deny',merge:'deny'});
   const body={executionId,runId,revision,nodeId:node.id,workflowHash:run.workflowHash,projectId:run.projectId,taskId,rootTaskId:run.taskId,agentId,bindingId:String(worker['binding_id']),accountId:String(worker['account_id']),accountRevision:Number(worker['account_revision']),roleId:String(worker['role_id']),roleRevision:Number(worker['role_revision']),parentHash:parent.hash,parentRevision:parent.revision,contextHash:digest,inputHash:bytesHash(input),requestHash:bytesHash(request),rulePin:{workflowId:run.workflowId,effectiveHash:effective.hash},permissions,policy,controls,...(skillPin?{skills:{runId,pinHash:skillPin.hash}}:{}),...(continuation?{recoverySourceId:String(continuation['source_execution_id'])}:{})},stepHash=hash(body),step={...body,stepHash};
   this.db.prepare('INSERT INTO workflow_steps VALUES (?,?,?,?,?,?,?,?)').run(executionId,runId,revision,taskId,run.taskId,run.projectId,JSON.stringify(step),stepHash);if(skillPin)this.skills!.reserve(step,skillPin);return frozen(step);
  });
 }
 validateStep(context:ExecutionContext,inputHash:string|undefined,controls:ExecutionControls|undefined,policy:ExecutionPolicy,pin:WorkflowStepPin|undefined,effective:EffectiveRules|undefined,fresh:FreshContextPin|undefined,capabilities:Capabilities):WorkflowExecutionCeiling|undefined{
  if(this.db.prepare('SELECT 1 FROM workflow_controlled_runs c JOIN workflow_runs r ON r.run_id=c.run_id WHERE r.task_id=?').get(context.taskId))throw Error('WORKFLOW_PARENT_EXECUTION_DENIED');
  const row=this.db.prepare('SELECT execution_id FROM workflow_steps WHERE task_id=? OR execution_id=?').get(context.taskId,context.executionId) as Row|undefined;
  if(!row){if(pin)throw Error('WORKFLOW_STEP_NOT_FOUND');return undefined;}
  if(!pin)throw Error('WORKFLOW_STEP_PIN_REQUIRED');const clean=normalizeWorkflowStepPin(pin),step=this.step(String(row['execution_id'])),run=this.get(step.runId);
  this.soloGuard?.(run,context.agentId);
  this.assertStepUnreconciled(step.executionId);
  if(step.recoverySourceId){const source=this.#recoverySource(step.recoverySourceId);if(source.step.policy.trust==='untrusted'&&policy.trust!=='untrusted')throw Error('WORKFLOW_RECOVERY_TRUST_UPGRADE');}
  if(run.state.recovery)throw Error('WORKFLOW_RECOVERY_ACTIVE');
  if(clean.executionId!==context.executionId||clean.stepHash!==step.stepHash||step.executionId!==context.executionId||step.taskId!==context.taskId||step.projectId!==context.projectId||step.agentId!==context.agentId||step.bindingId!==context.bindingId||step.accountId!==context.accountId||step.inputHash!==inputHash||step.rulePin.effectiveHash!==effective?.hash||step.contextHash!==fresh?.contextHash||JSON.stringify(step.controls)!==JSON.stringify(controls)||JSON.stringify(step.policy)!==JSON.stringify(policy))throw Error('WORKFLOW_STEP_MISMATCH');
  if(run.revision!==step.revision||run.state.nodeId!==step.nodeId||run.workflowHash!==step.workflowHash||this.db.prepare('SELECT 1 FROM workflow_step_finishes WHERE execution_id=?').get(step.executionId))throw Error('WORKFLOW_STEP_STALE');this.#guard(run);
  const worker=this.#worker(step.agentId),parent=this.memory.latest({projectId:run.projectId,agentId:run.agentId,taskId:run.taskId});
  if(worker['binding_id']!==step.bindingId||worker['account_revision']!==step.accountRevision||worker['role_id']!==step.roleId||worker['role_revision']!==step.roleRevision||parent?.hash!==step.parentHash)throw Error('WORKFLOW_STEP_AUTHORITY_CHANGED');
  if(capabilities.workflowEnforcement!==true||capabilities.ruleEnforcement!==true)throw Error('WORKFLOW_ENFORCEMENT_UNSUPPORTED');
  return frozen({runId:step.runId,nodeId:step.nodeId,revision:step.revision,permissions:step.permissions});
 }
 finishStep(runId:string,revision:number,source:WorkflowHandoff):WorkflowRun{
  keys(source,['executionId','sequence','decision','evidence','cleanupRef']);if(!validId(source.executionId)||!validId(source.cleanupRef)||!Number.isSafeInteger(source.sequence)||source.sequence<1||!['completed','qa-failed','requirements-conflict'].includes(source.decision))throw Error('WORKFLOW_HANDOFF_INVALID');
  const e=source.evidence;keys(e,['requirementsHash','changes','tests','blockers','nextActions']);if(!digest(e.requirementsHash))throw Error('WORKFLOW_HANDOFF_INVALID');
  const refs=(v:readonly Readonly<{ref:string;sha256:string}>[])=>{if(!Array.isArray(v)||v.length>128)throw Error('WORKFLOW_HANDOFF_INVALID');return v.map(r=>{keys(r,['ref','sha256']);if(!validId(r.ref)||!digest(r.sha256))throw Error('WORKFLOW_HANDOFF_INVALID');return {ref:r.ref,sha256:r.sha256};});};
  const ids=(v:readonly string[])=>{if(!Array.isArray(v)||v.length>128||v.some(x=>!validId(x)))throw Error('WORKFLOW_HANDOFF_INVALID');return [...v];};
  const receipt=frozen({executionId:source.executionId,sequence:source.sequence,decision:source.decision,evidence:{requirementsHash:e.requirementsHash,changes:refs(e.changes),tests:refs(e.tests),blockers:ids(e.blockers),nextActions:ids(e.nextActions)},cleanupRef:source.cleanupRef}),receiptHash=hash({runId,revision,receipt});
  return this.tx(()=>{
   this.assertStepUnreconciled(receipt.executionId);if(this.#verified(runId))this.handoffHooks!.finish(this.get(runId),this.step(receipt.executionId),receipt);
   const old=this.db.prepare('SELECT * FROM workflow_step_finishes WHERE execution_id=?').get(receipt.executionId) as Row|undefined;if(old){if(old['hash']!==receiptHash)throw Error('WORKFLOW_HANDOFF_CONFLICT');return this.get(runId,Number(old['revision']));}
   const step=this.step(receipt.executionId),run=this.get(runId);if(step.runId!==runId||step.revision!==revision||run.revision!==revision||run.state.nodeId!==step.nodeId)throw Error('WORKFLOW_STEP_STALE');
   const execution=this.db.prepare('SELECT * FROM executions WHERE execution_id=?').get(step.executionId) as Row|undefined;
   if(!execution||execution['last_sequence']!==receipt.sequence||['running'].includes(String(execution['state'])))throw Error('WORKFLOW_EXECUTION_NOT_TERMINAL');
   if(!this.db.prepare('SELECT 1 FROM workflow_step_admissions WHERE execution_id=?').get(step.executionId))throw Error('WORKFLOW_STEP_NOT_ADMITTED');
   const proof=this.memory.inputPin(step.executionId),rules=this.rules.execution(step.executionId);if(proof?.inputHash!==step.inputHash||proof.contextHash!==step.contextHash||rules?.hash!==step.rulePin.effectiveHash)throw Error('WORKFLOW_STEP_EVIDENCE_MISMATCH');
   const parent=this.memory.latest({projectId:run.projectId,taskId:run.taskId,agentId:run.agentId});if(parent?.hash!==step.parentHash||bytesHash(parent.content.requirements)!==receipt.evidence.requirementsHash)throw Error('WORKFLOW_HANDOFF_CONTEXT_CHANGED');
   if(this.actions.pending(step.rootTaskId))throw Error('ACTION_RECONCILIATION_REQUIRED');
   if(!this.db.prepare('SELECT 1 FROM workflow_step_cleanup WHERE execution_id=? AND cleanup_ref=?').get(step.executionId,receipt.cleanupRef))throw Error('WORKFLOW_CLEANUP_UNCONFIRMED');
   const type:Condition=execution['state']==='completed'?receipt.decision:execution['state']==='paused_quota'?'quota':execution['state']==='paused_auth'?'auth-required':execution['state']==='cancelled'?'cancelled':'error';
   const after=this.#advance(runId,revision,{eventId:'step-'+step.executionId,type},step.executionId);
   this.db.prepare('INSERT INTO workflow_step_finishes VALUES (?,?,?,?,?)').run(step.executionId,after.revision,receiptHash,JSON.stringify(receipt),after.state.nodeId);return after;
  });
 }
 confirmStepCleanup(executionId:string,cleanupRef:string):void{
  if(!validId(executionId)||!validId(cleanupRef))throw Error('WORKFLOW_HANDOFF_INVALID');this.tx(()=>{this.assertStepUnreconciled(executionId);this.step(executionId);const e=this.db.prepare('SELECT state FROM executions WHERE execution_id=?').get(executionId) as Row|undefined;if(!e||e['state']==='running')throw Error('WORKFLOW_EXECUTION_NOT_TERMINAL');this.db.prepare('INSERT INTO workflow_step_cleanup VALUES (?,?) ON CONFLICT(execution_id) DO NOTHING').run(executionId,cleanupRef);});
 }
 assertStepUnreconciled(executionId:string):void{
  if(!validId(executionId))throw Error('WORKFLOW_REFERENCE_INVALID');if(this.db.prepare('SELECT 1 FROM workflow_step_reconciliations WHERE execution_id=?').get(executionId))throw Error('WORKFLOW_STEP_RECONCILED');
 }
 #unlaunchedState(executionId:string):{run:WorkflowRun;step:WorkflowStep;plan:UnlaunchedStepPlan}{
  const step=this.step(executionId);this.assertStepUnreconciled(executionId);const run=this.get(step.runId);
  if(run.revision!==step.revision||run.state.nodeId!==step.nodeId||run.workflowHash!==step.workflowHash||this.version(run.workflowId,run.version).graph.nodes.find(n=>n.id===run.state.nodeId)?.kind!=='work')throw Error('WORKFLOW_STEP_STALE');
  if(!this.db.prepare('SELECT 1 FROM workflow_controlled_runs WHERE run_id=?').get(run.runId))throw Error('WORKFLOW_CONTROL_REQUIRED');
  // Absence of a live lease is insufficient: any admitted/terminal execution is
  // outside this API, and its history must never be reset into an unlaunched step.
  if(this.db.prepare('SELECT 1 FROM executions WHERE execution_id=? OR task_id=?').get(executionId,step.taskId)||this.db.prepare('SELECT 1 FROM workflow_step_admissions WHERE execution_id=?').get(executionId)||this.db.prepare('SELECT 1 FROM workflow_step_cleanup WHERE execution_id=?').get(executionId)||this.db.prepare('SELECT 1 FROM workflow_step_finishes WHERE execution_id=?').get(executionId)||this.db.prepare('SELECT 1 FROM memory_recovery_claims WHERE execution_id=?').get(executionId)||this.db.prepare('SELECT 1 FROM host_action_intents WHERE execution_id=?').get(executionId))throw Error('WORKFLOW_STEP_ALREADY_LAUNCHED');
  const tasks=this.db.prepare('SELECT * FROM execution_tasks WHERE task_id=? OR task_id IN (SELECT task_id FROM workflow_steps WHERE root_task_id=?) ORDER BY task_id').all(run.taskId,run.taskId) as Row[];
  if(tasks.some(t=>t['active_execution_id']!==null))throw Error('WORKFLOW_TASK_NOT_QUIESCENT');
  const pauses=this.db.prepare("SELECT e.execution_id,e.state FROM executions e WHERE (e.task_id=? OR e.task_id IN (SELECT task_id FROM workflow_steps WHERE root_task_id=?)) AND e.state IN ('running','paused_quota','paused_auth') ORDER BY e.execution_id").all(run.taskId,run.taskId);
  if(pauses.length)throw Error('WORKFLOW_TASK_PAUSED');if(this.actions.pending(run.taskId))throw Error('ACTION_RECONCILIATION_REQUIRED');
  const parent=this.memory.latest({projectId:run.projectId,agentId:run.agentId,taskId:run.taskId}),child=this.memory.latest({projectId:step.projectId,agentId:step.agentId,taskId:step.taskId});
  // Capture nullable current authority, even when the old worker was archived,
  // unbound or changed. Operator withdrawal must not require the stale plan to
  // become valid again. New planning still applies all normal live guards.
  const worker=this.db.prepare(`SELECT a.id,a.revision,a.archived,a.role_id,r.revision AS role_revision,r.archived AS role_archived,b.id AS binding_id,c.id AS account_id,c.revision AS account_revision,c.archived AS account_archived,c.status,c.authenticated,c.identity_verified FROM studio_agents a LEFT JOIN studio_roles r ON r.id=a.role_id LEFT JOIN studio_bindings b ON b.agent_id=a.id AND b.ended_at IS NULL LEFT JOIN studio_accounts c ON c.id=b.account_id WHERE a.id=?`).get(step.agentId)??null;
  const owner=this.db.prepare('SELECT id,revision,archived,role_id FROM studio_agents WHERE id=?').get(run.agentId)??null;
  const catalog=this.db.prepare('SELECT rule_id,version,hash FROM studio_rule_versions ORDER BY rule_id,version').all(),archives=this.db.prepare('SELECT rule_id,version,approval_ref FROM studio_rule_archives ORDER BY rule_id').all();
  const preparation=this.db.prepare('SELECT * FROM memory_input_preparations WHERE execution_id=? ORDER BY input_hash').all(executionId),barriers=this.db.prepare('SELECT * FROM memory_adoption_barriers WHERE project_id=? AND (task_id=? OR task_id=?) ORDER BY task_id,agent_id').all(run.projectId,run.taskId,step.taskId);
  const operations=this.db.prepare('SELECT o.account_id,o.operation_id FROM studio_account_operations o JOIN studio_bindings b ON b.account_id=o.account_id WHERE b.agent_id=? AND b.ended_at IS NULL ORDER BY o.account_id').all(step.agentId);
  const planHash=hash({stepHash:step.stepHash,run,parent:parent?{hash:parent.hash,revision:parent.revision}:null,child:child?{hash:child.hash,revision:child.revision}:null,worker,owner,catalog,archives,preparation,barriers,operations,tasks});
  return {run,step,plan:frozen({executionId,runId:run.runId,revision:run.revision,nodeId:step.nodeId,stepHash:step.stepHash,planHash})};
 }
 planUnlaunchedReconciliation(executionId:string):UnlaunchedStepPlan{return this.tx(()=>this.#unlaunchedState(executionId).plan);}
 getProjectStep(projectId:string,runId:string,executionId:string):WorkflowStep|undefined{
  if(![projectId,runId,executionId].every(validId))throw Error('WORKFLOW_REFERENCE_INVALID');
  if(!this.db.prepare('SELECT 1 FROM workflow_steps WHERE project_id=? AND run_id=? AND execution_id=?').get(projectId,runId,executionId))return undefined;
  const step=this.step(executionId),run=this.getProjectRun(projectId,runId);if(!run||step.projectId!==projectId||step.runId!==runId||step.rootTaskId!==run.taskId)throw Error('WORKFLOW_STEP_CORRUPT');return step;
 }
 operatorReceipt(projectId:string,runId:string,executionId:string):StepReconciliation|undefined{
  const step=this.getProjectStep(projectId,runId,executionId);if(!step)return undefined;
  const row=this.db.prepare('SELECT * FROM workflow_step_reconciliations WHERE execution_id=? AND run_id=?').get(executionId,runId) as Row|undefined;if(!row)return undefined;
  const audit=this.reconciliation(executionId)!;const before=this.get(runId,step.revision),after=this.get(runId,audit.targetRevision);
  const event=this.db.prepare('SELECT event_id,payload_hash,CASE WHEN length(CAST(event_json AS BLOB))<=4096 THEN event_json ELSE NULL END AS body FROM workflow_run_events WHERE run_id=? AND revision=?').get(runId,audit.targetRevision);
  const receipt={approvalRef:audit.approvalRef,supervisorRef:audit.supervisorRef,evidenceRef:audit.evidenceRef};
  if(!event||typeof event.body!=='string')throw Error('WORKFLOW_RECONCILIATION_CORRUPT');const expected={type:'operator-unlaunched-reconciliation',executionId,stepHash:audit.stepHash,planHash:audit.planHash,...receipt};let parsed:Record<string,unknown>;try{const raw:unknown=JSON.parse(event.body);keys(raw,Object.keys(expected));parsed=raw;}catch{throw Error('WORKFLOW_RECONCILIATION_CORRUPT');}if(Object.keys(parsed).length!==Object.keys(expected).length||Object.entries(expected).some(([key,value])=>parsed[key]!==value))throw Error('WORKFLOW_RECONCILIATION_CORRUPT');
  if(audit.runId!==runId||audit.stepHash!==step.stepHash||audit.sourceRevision!==step.revision||audit.targetRevision!==step.revision+1||row['revision']!==audit.targetRevision||!digest(audit.planHash)||![audit.approvalRef,audit.supervisorRef,audit.evidenceRef].every(validId)||JSON.stringify(before.state)!==JSON.stringify(after.state)||JSON.stringify(before.approval)!==JSON.stringify(after.approval)||audit.eventId!=='operator-'+hash({executionId,runId})||event?.event_id!==audit.eventId||event.payload_hash!==row['request_hash']||row['request_hash']!==hash({executionId,expectedPlanHash:audit.planHash,receipt}))throw Error('WORKFLOW_RECONCILIATION_CORRUPT');
  return audit;
 }
 inspectOperator(projectId:string,runId:string):OperatorInspection|undefined{
  if(!validId(projectId)||!validId(runId))throw Error('WORKFLOW_REFERENCE_INVALID');return this.tx(()=>{
   const run=this.getProjectRun(projectId,runId);if(!run)return undefined;
   const last=this.db.prepare('SELECT r.execution_id FROM workflow_step_reconciliations r JOIN workflow_steps s ON s.execution_id=r.execution_id WHERE s.project_id=? AND s.run_id=? AND r.run_id=? ORDER BY r.revision DESC LIMIT 1').get(projectId,runId,runId);
   const latestAudit=last?this.operatorReceipt(projectId,runId,String(last.execution_id))!:null;
   if(this.version(run.workflowId,run.version).graph.nodes.find(n=>n.id===run.state.nodeId)?.kind!=='work')return frozen({run,plan:null,reason:'not-work-node',latestAudit});
   const row=this.db.prepare('SELECT execution_id FROM workflow_steps WHERE project_id=? AND run_id=? AND revision=?').get(projectId,runId,run.revision);
   if(!row)return frozen({run,plan:null,reason:'no-reservation',latestAudit});
   try{const plan=this.#unlaunchedState(String(row.execution_id)).plan;if(plan.runId!==runId||plan.revision!==run.revision)throw Error('WORKFLOW_STEP_CORRUPT');return frozen({run,plan,reason:null,latestAudit});}
   catch(error){const message=error instanceof Error?error.message:'';if(['WORKFLOW_STEP_ALREADY_LAUNCHED','WORKFLOW_STEP_RECONCILED','WORKFLOW_STEP_STALE','WORKFLOW_CONTROL_REQUIRED'].includes(message))return frozen({run,plan:null,reason:'not-unlaunched',latestAudit});if(['WORKFLOW_TASK_NOT_QUIESCENT','WORKFLOW_TASK_PAUSED','ACTION_RECONCILIATION_REQUIRED'].includes(message))return frozen({run,plan:null,reason:'task-busy',latestAudit});throw error;}
  });
 }
 reconciliation(executionId:string):StepReconciliation|undefined{
  if(!validId(executionId))throw Error('WORKFLOW_REFERENCE_INVALID');const row=this.db.prepare('SELECT body_json,body_hash FROM workflow_step_reconciliations WHERE execution_id=?').get(executionId) as Row|undefined;if(!row)return undefined;
  const body=JSON.parse(String(row['body_json'])) as Omit<StepReconciliation,'receiptHash'>;if(body.executionId!==executionId||hash(body)!==row['body_hash'])throw Error('WORKFLOW_RECONCILIATION_CORRUPT');return frozen({...body,receiptHash:String(row['body_hash'])});
 }
 reconcileUnlaunched(executionId:string,expectedPlanHash:string,source:OperatorStepReceipt):WorkflowRun{
  keys(source,['approvalRef','supervisorRef','evidenceRef']);if(!validId(executionId)||!digest(expectedPlanHash)||![source.approvalRef,source.supervisorRef,source.evidenceRef].every(validId))throw Error('WORKFLOW_RECONCILIATION_INVALID');
  const receipt=frozen({approvalRef:source.approvalRef,supervisorRef:source.supervisorRef,evidenceRef:source.evidenceRef}),requestHash=hash({executionId,expectedPlanHash,receipt});
  return this.tx(()=>{
   const old=this.db.prepare('SELECT request_hash,run_id,revision FROM workflow_step_reconciliations WHERE execution_id=?').get(executionId) as Row|undefined;
   if(old){if(old['request_hash']!==requestHash)throw Error('WORKFLOW_RECONCILIATION_CONFLICT');this.reconciliation(executionId);return this.get(String(old['run_id']),Number(old['revision']));}
   const {run,step,plan}=this.#unlaunchedState(executionId);if(plan.planHash!==expectedPlanHash)throw Error('WORKFLOW_RECONCILIATION_PLAN_CHANGED');
   const next:WorkflowRun={...run,revision:run.revision+1};this.#save(next);
   const eventId='operator-'+hash({executionId,runId:run.runId}),body={executionId,runId:run.runId,sourceRevision:run.revision,targetRevision:next.revision,stepHash:step.stepHash,planHash:plan.planHash,eventId,...receipt};
   this.db.prepare('INSERT INTO workflow_run_events VALUES (?,?,?,?,?)').run(run.runId,eventId,requestHash,next.revision,JSON.stringify({type:'operator-unlaunched-reconciliation',executionId,stepHash:step.stepHash,planHash:plan.planHash,...receipt}));
   this.db.prepare('INSERT INTO workflow_step_reconciliations VALUES (?,?,?,?,?,?)').run(executionId,run.runId,next.revision,requestHash,JSON.stringify(body),hash(body));
   return frozen(next);
  });
 }
 #recoverySource(executionId:string){
  const step=this.step(executionId),run=this.get(step.runId);this.assertStepUnreconciled(executionId);
  const execution=this.db.prepare('SELECT * FROM executions WHERE execution_id=?').get(executionId) as Row|undefined,task=this.db.prepare('SELECT * FROM execution_tasks WHERE task_id=?').get(step.taskId) as Row|undefined;
  if(!execution||execution['state']!=='interrupted'||!task||task['active_execution_id']!==null||Number(task['epoch'])<=Number(execution['epoch']))throw Error('WORKFLOW_RECOVERY_SOURCE_NOT_FENCED');
  const active=this.db.prepare("SELECT 1 FROM executions WHERE (task_id=? OR task_id IN (SELECT task_id FROM workflow_steps WHERE root_task_id=?)) AND state IN ('running','paused_quota','paused_auth')").get(run.taskId,run.taskId);
  if(active||this.db.prepare('SELECT 1 FROM execution_tasks WHERE (task_id=? OR task_id IN (SELECT task_id FROM workflow_steps WHERE root_task_id=?)) AND active_execution_id IS NOT NULL').get(run.taskId,run.taskId))throw Error('WORKFLOW_TASK_NOT_QUIESCENT');
  if(this.actions.pending(run.taskId))throw Error('ACTION_RECONCILIATION_REQUIRED');
  const proof=this.memory.inputPin(executionId),rules=this.rules.execution(executionId),parent=this.memory.latest({projectId:run.projectId,taskId:run.taskId,agentId:run.agentId});
  const admitted=this.db.prepare('SELECT * FROM workflow_step_admissions WHERE execution_id=?').get(executionId),cleanup=this.db.prepare('SELECT cleanup_ref FROM workflow_step_cleanup WHERE execution_id=?').get(executionId) as Row|undefined;
  if(!admitted||proof?.contextHash!==step.contextHash||proof.inputHash!==step.inputHash||rules?.hash!==step.rulePin.effectiveHash||parent?.hash!==step.parentHash)throw Error('WORKFLOW_RECOVERY_SOURCE_CHANGED');
  if(!cleanup)throw Error('WORKFLOW_CLEANUP_UNCONFIRMED');
  const context=this.memory.get({projectId:step.projectId,agentId:step.agentId,taskId:step.taskId},proof.revision);if(context?.hash!==step.contextHash)throw Error('WORKFLOW_RECOVERY_CONTEXT_CHANGED');
  const current=this.db.prepare('SELECT rule_id,MAX(version) AS version FROM studio_rule_versions WHERE NOT EXISTS(SELECT 1 FROM studio_rule_archives a WHERE a.rule_id=studio_rule_versions.rule_id) GROUP BY rule_id ORDER BY rule_id').all() as Row[];
  if(resolveRules(current.map(r=>this.rules.get(String(r['rule_id']),Number(r['version']))!),rules.context).hash!==rules.hash)throw Error('WORKFLOW_RECOVERY_RULES_CHANGED');
  const effects=this.db.prepare('SELECT i.execution_id,i.action_id,i.effect_hash,i.intent_hash,i.kind,o.outcome,r.receipt_json FROM host_action_intents i LEFT JOIN host_action_outcomes o ON o.intent_hash=i.intent_hash LEFT JOIN host_action_reconciliations r ON r.intent_hash=i.intent_hash WHERE i.project_id=? AND i.task_id=? ORDER BY i.intent_hash').all(run.projectId,run.taskId);
  const readback:WorkflowRecoveryReadback=frozen({contextHash:context.hash,requirementsHash:bytesHash(context.content.requirements),approvedDecisionIds:context.content.decisions.map(d=>d.id),completedSteps:[...context.content.completedSteps],pendingActions:[...context.content.pendingActions],effectsHash:hash(effects)});
  return {step,run,execution,task,proof,rules,parent,cleanupRef:String(cleanup['cleanup_ref']),readback,effects};
 }
 #recoveryPlan(executionId:string,stage:'enter'|'resume'){
  if(stage!=='enter'&&stage!=='resume')throw Error('WORKFLOW_RECOVERY_STAGE_INVALID');const source=this.#recoverySource(executionId),{step,run}=source;
  const entry=this.db.prepare('SELECT * FROM workflow_recovery_entries WHERE source_execution_id=?').get(executionId) as Row|undefined;
  if(entry&&hash(JSON.parse(String(entry['body_json'])))!==entry['body_hash'])throw Error('WORKFLOW_RECOVERY_CORRUPT');
  if(stage==='enter'){
   if(run.revision!==step.revision||run.state.nodeId!==step.nodeId||run.state.recovery||entry||this.db.prepare('SELECT 1 FROM workflow_step_finishes WHERE execution_id=?').get(executionId))throw Error('WORKFLOW_RECOVERY_STATE_INVALID');
  }else if(!entry||run.revision!==entry['revision']||!run.state.recovery||run.state.nodeId!==step.nodeId||this.db.prepare('SELECT 1 FROM workflow_recovery_resumes WHERE source_execution_id=?').get(executionId))throw Error('WORKFLOW_RECOVERY_STATE_INVALID');
  const catalog=this.db.prepare('SELECT rule_id,version,hash FROM studio_rule_versions ORDER BY rule_id,version').all();
  const worker=this.db.prepare('SELECT a.id,a.revision,a.archived,a.role_id,r.revision AS role_revision,r.archived AS role_archived,b.id AS binding_id,c.id AS account_id,c.revision AS account_revision,c.status,c.archived AS account_archived,c.authenticated,c.identity_verified FROM studio_agents a LEFT JOIN studio_roles r ON r.id=a.role_id LEFT JOIN studio_bindings b ON b.agent_id=a.id AND b.ended_at IS NULL LEFT JOIN studio_accounts c ON c.id=b.account_id WHERE a.id=?').get(step.agentId)??null;
  const owner=this.db.prepare('SELECT a.id,a.revision,a.role_id,a.archived,r.revision AS role_revision,r.archived AS role_archived FROM studio_agents a LEFT JOIN studio_roles r ON r.id=a.role_id WHERE a.id=?').get(run.agentId)??null;
  const operations=this.db.prepare('SELECT o.* FROM studio_account_operations o JOIN studio_bindings b ON b.account_id=o.account_id WHERE b.agent_id IN (?,?) AND b.ended_at IS NULL ORDER BY o.account_id').all(step.agentId,run.agentId);
  const planHash=hash({stage,run,stepHash:step.stepHash,sourceSequence:source.execution['last_sequence'],sourceEpoch:source.execution['epoch'],fencedEpoch:source.task['epoch'],proof:source.proof,parentHash:source.parent.hash,cleanupRef:source.cleanupRef,readback:source.readback,catalog,worker,owner,operations});
  return {...source,plan:frozen({sourceExecutionId:executionId,runId:run.runId,revision:run.revision,nodeId:step.nodeId,stage,planHash,readback:source.readback})};
 }
 planRecovery(executionId:string,stage:'enter'|'resume'):WorkflowRecoveryPlan{return this.tx(()=>this.#recoveryPlan(executionId,stage).plan);}
 applyRecovery(executionId:string,stage:'enter'|'resume',expectedHash:string,input:WorkflowRecoveryReceipt):WorkflowRun{
  keys(input,['approvalRef','supervisorRef','sideEffectsRef','cleanupRef','readback']);if(!validId(executionId)||!digest(expectedHash)||![input.approvalRef,input.supervisorRef,input.sideEffectsRef,input.cleanupRef].every(validId)||!['enter','resume'].includes(stage))throw Error('WORKFLOW_RECOVERY_RECEIPT_INVALID');
  const b=input.readback;keys(b,['contextHash','requirementsHash','approvedDecisionIds','completedSteps','pendingActions','effectsHash']);
  const list=(v:readonly string[])=>{if(!Array.isArray(v)||v.length>1000||v.some(t=>typeof t!=='string'||t.length>131072))throw Error('WORKFLOW_RECOVERY_READBACK_INVALID');return [...v];};
  const receipt=frozen({approvalRef:input.approvalRef,supervisorRef:input.supervisorRef,sideEffectsRef:input.sideEffectsRef,cleanupRef:input.cleanupRef,readback:{contextHash:b.contextHash,requirementsHash:b.requirementsHash,approvedDecisionIds:list(b.approvedDecisionIds),completedSteps:list(b.completedSteps),pendingActions:list(b.pendingActions),effectsHash:b.effectsHash}}),requestHash=hash({executionId,stage,expectedHash,receipt});
  return this.tx(()=>{
   const table=stage==='enter'?'workflow_recovery_entries':'workflow_recovery_resumes',old=this.db.prepare(`SELECT * FROM ${table} WHERE source_execution_id=?`).get(executionId) as Row|undefined;
   if(old){if(old['request_hash']!==requestHash)throw Error('WORKFLOW_RECOVERY_CONFLICT');if(hash(JSON.parse(String(old['body_json'])))!==old['body_hash'])throw Error('WORKFLOW_RECOVERY_CORRUPT');return this.get(String(old['run_id']),Number(old['revision']));}
   const p=this.#recoveryPlan(executionId,stage);if(p.plan.planHash!==expectedHash)throw Error('WORKFLOW_RECOVERY_PLAN_CHANGED');
   if(p.cleanupRef!==receipt.cleanupRef||JSON.stringify(p.readback)!==JSON.stringify(receipt.readback))throw Error('WORKFLOW_RECOVERY_READBACK_MISMATCH');
   const version=this.version(p.run.workflowId,p.run.version),state=controlWorkflowRecovery(version,p.run.state,stage==='enter'?'enter':'resume'),after:WorkflowRun={...p.run,revision:p.run.revision+1,state,approval:null};this.#save(after);
   const body={kind:'workflow-recovery',stage,sourceExecutionId:executionId,sourceSequence:p.execution['last_sequence'],sourceContextHash:p.step.contextHash,sourceInputHash:p.step.inputHash,sourceRuleHash:p.step.rulePin.effectiveHash,sourcePolicy:p.step.policy,readbackHash:hash(p.readback),effectsHash:p.readback.effectsHash,approvalRef:receipt.approvalRef,supervisorRef:receipt.supervisorRef,sideEffectsRef:receipt.sideEffectsRef,cleanupRef:receipt.cleanupRef};
   this.db.prepare(`INSERT INTO ${table} VALUES (?,?,?,?,?,?)`).run(executionId,p.run.runId,after.revision,requestHash,JSON.stringify(body),hash(body));
   this.db.prepare('INSERT INTO workflow_run_events VALUES (?,?,?,?,?)').run(p.run.runId,'recovery-'+hash({executionId,stage}),requestHash,after.revision,JSON.stringify(body));
   if(stage==='enter')this.db.prepare('INSERT INTO workflow_step_finishes VALUES (?,?,?,?,?)').run(executionId,after.revision,requestHash,JSON.stringify(body),state.nodeId);
   return frozen(after);
  });
 }
}
