import {SourceBundleRepository,SOURCE_BUNDLE_DDL,verifySourceBundleSchema} from './source-bundles.js';
import type {SourceBundleAuthority,SourceFileReader} from './source-bundles.js';
export {SourceBundleRepository,normalizeSourceBundleInput} from './source-bundles.js';
export type {SourceDraftArchive,SourceUiMarker,SourceBundleInput,WorkspaceSource,SourceFile,SourceBundleAuthority,SourceFileReader} from './source-bundles.js';
import {TeamGateRepository,TEAM_GATE_DDL,verifyTeamGateSchema} from './team-gates.js';
import type {TeamGateAuthority} from './team-gates.js';
export {TeamGateRepository} from './team-gates.js';
export type {TeamGateAuthority,HandoffResolutionRequest,HandoffResolutionReceipt} from './team-gates.js';
import {AgentReportRepository,REPORT_DDL,verifyReportSchema} from './agent-reports.js';
import type {ReportAuthority,ReportTestVerifier} from './agent-reports.js';
export {AgentReportRepository} from './agent-reports.js';
export type {AgentReportRequest,AgentReportRecord,ReportSource,ReportSummaryItem,ReportTest,ReportKind,ReportRoleDetails,ReportAuthority,ReportTestVerifier} from './agent-reports.js';
import {VerifiedHandoffRepository,HANDOFF_DDL,verifyHandoffSchema} from './verified-handoff.js';
import type {HandoffAuthority,HandoffArtifactReader,HandoffCriterionVerifier} from './verified-handoff.js';
export {VerifiedHandoffRepository} from './verified-handoff.js';
export type {HandoffPolicy,HandoffArtifact,HandoffCriterion,HandoffOfferRequest,HandoffAuthority,HandoffArtifactReader,HandoffCriterionVerifier,HandoffReadback,HandoffDecision} from './verified-handoff.js';
import {TeamRouteRepository,TEAM_ROUTE_DDL,verifyTeamRouteSchema} from './team-routing.js';
import type {TeamRouteAuthority} from './team-routing.js';
export {TeamRouteRepository} from './team-routing.js';
export type {TeamRouteAuthority,TeamRouteRequest,TeamMember,DesignAssessment} from './team-routing.js';
import {TaskSkillRepository,TASK_SKILL_DDL,verifyTaskSkillSchema} from './task-skills.js';
import type {TaskSkillAuthority,TaskContextReader} from './task-skills.js';
export {TaskSkillRepository} from './task-skills.js';
export type {TaskSkillAuthority,TaskContextReader,TaskSkillEnrollment} from './task-skills.js';
import {OfficeRepository} from './office.js';
export type {OfficePage,OfficeAgent,OfficeActivity,OfficeAssignment} from './office.js';
import {SoloRepository,SOLO_DDL,verifySoloSchema} from './solo.js';
import type {SoloAuthority} from './solo.js';
export {SoloRepository} from './solo.js';
export type {SoloAuthority,SoloProfile,SoloAssignment,SoloCreate,SoloTransfer} from './solo.js';
import {EvaluationRepository,EVALUATION_DDL,verifyEvaluationSchema} from './evaluation.js';
export {EvaluationRepository} from './evaluation.js';
import type {EvaluationAuthority} from './evaluation.js';
export type {EvaluationAuthority,EvaluationBenchmark,LevelPolicy,EvaluationProgress,EvaluationAttempt} from './evaluation.js';
import {types as skillTypes} from 'node:util';
import {SkillRepository,SKILL_DDL,verifySkillSchema} from './skills.js';
import type {SkillAuthority} from './skills.js';
import type {SkillAdmission} from '@agent-studio/provider-sdk';
export type {SkillAuthority,SkillMutation,CatalogRecord,ProfileRecord,Enrollment,Selection} from './skills.js';
import {StudioCompletionRepository} from './studio-completion.js';
export type {PublishWorkflow,CompletionRead} from './studio-completion-contract.js';
import {RuleManagementRepository} from './rule-management.js';
export type {RulePlan} from './rule-management.js';
export type {RuleMutation,RuleReceipt,RuleResult} from './rule-management-contract.js';
import {RulesViewRepository} from './rules-view.js';
export {RulesViewRepository} from './rules-view.js';
import {AccountViewRepository} from './accounts-view.js';
export {AccountViewRepository} from './accounts-view.js';
import {RegistryManagementRepository} from './registry-management.js';
export {RegistryManagementRepository} from './registry-management.js';
export type {RegistryMutation,RegistryEntity,RegistryPlan,RegistryReceipt} from './registry-management-contract.js';
import {ProjectRepository} from './projects.js';
export {ProjectRepository} from './projects.js';
export type {ProjectRegistration,WorktreeRegistration,DirectoryIdentity} from './projects.js';
import {RuleRepository} from './rules.js';
import {WorkflowRepository} from './workflows.js';
export {WorkflowRepository} from './workflows.js';
export type {WorkflowEvidenceInspection,WorkflowEvidenceRow,EvidenceRefs,EvidenceIds} from './evidence.js';
export type {TaskAgentPin,TaskCatalog,TaskCreationPlan,TaskCreationRecord} from './workflows.js';
export type {OperatorInspection} from './workflows.js';
export type {WorkflowTaskInspection,WorkflowRun,WorkflowRunInput,WorkflowRunEvent,WorkflowApprovalTarget,WorkflowStep,WorkflowHandoff,HandoffEvidence,UnlaunchedStepPlan,OperatorStepReceipt,StepReconciliation,WorkflowRecoveryPlan,WorkflowRecoveryReceipt,WorkflowRecoveryReadback} from './workflows.js';
import {ActionRepository} from './actions.js';
export {ActionRepository} from './actions.js';
export type {ActionRecord,ActionReconciliation} from './actions.js';
export {RuleRepository} from './rules.js';
export type {RuleDraft,RuleDraftInput} from './rules.js';
import type {RuleAdmission} from '@agent-studio/rule-engine';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {normalizeExecutionPolicy,normalizeExecutionControls,requireExecutionControls,validId,sanitizeAuditEvent,normalizeCapabilities} from '@agent-studio/provider-sdk';
import type {WorkflowStepPin,FreshContextPin,PreparedExecutionInput,ExecutionPolicy,ExecutionControls,ProfileReference,AuditEvent,Capabilities} from '@agent-studio/provider-sdk';
import type {ExecutionContext,ExecutionJournal,ExecutionRecord,ExecutionState,Lease} from '@agent-studio/agent-core';
import {MemoryRepository} from './memory.js';
export {MemoryRepository} from './memory.js';
export type {CheckpointIndex} from './memory.js';
import {StudioRegistry} from './registry.js';
export {StudioRegistry} from './registry.js';
export type {Role,Agent,Account,Binding,BindingApproval,ExecutionIdentity} from './registry.js';
type Row=Record<string,string|number|null>;
export class SQLiteExecutionJournal implements ExecutionJournal {
  readonly sourceBundles:SourceBundleRepository|undefined;readonly teamGates:TeamGateRepository|undefined;readonly reports:AgentReportRepository|undefined;readonly handoffs:VerifiedHandoffRepository|undefined;readonly teamRoutes:TeamRouteRepository|undefined;readonly taskSkills:TaskSkillRepository|undefined;readonly office:OfficeRepository;readonly solo:SoloRepository|undefined;readonly evaluations:EvaluationRepository|undefined;readonly skills:SkillRepository|undefined;readonly skillAdmissionSupported:boolean;
  readonly #db:DatabaseSync; readonly #clock:()=>number; readonly registry:StudioRegistry;readonly memory:MemoryRepository;readonly rules:RuleRepository;readonly actions:ActionRepository;readonly workflows:WorkflowRepository;readonly projects:ProjectRepository;readonly registryManagement:RegistryManagementRepository;readonly accountsView:AccountViewRepository;readonly rulesView:RulesViewRepository;readonly ruleManagement:RuleManagementRepository;readonly studioCompletion:StudioCompletionRepository;
  constructor(directory:string,options:{clock?:()=>number;requireBindings?:boolean;skills?:{authorize?:SkillAuthority};evaluation?:{authorize?:EvaluationAuthority};solo?:{authorize?:SoloAuthority};taskSkills?:{authorize?:TaskSkillAuthority;readContext?:TaskContextReader};teamRoutes?:{authorize?:TeamRouteAuthority};handoffs?:{authorize?:HandoffAuthority;readArtifact?:HandoffArtifactReader;verifyCriterion?:HandoffCriterionVerifier};reports?:{authorize?:ReportAuthority;verifyTest?:ReportTestVerifier};teamGates?:{authorize?:TeamGateAuthority};sourceBundles?:{authorize?:SourceBundleAuthority;readFile?:SourceFileReader}}={}) {
    const skillOptions=options.skills;this.skillAdmissionSupported=skillOptions!==undefined;
    let skillAuthority:SkillAuthority|undefined;
    if(skillOptions!==undefined){
      if(skillTypes.isProxy(skillOptions)||!skillOptions||typeof skillOptions!=='object'||Array.isArray(skillOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(skillOptions)))throw Error('SKILL_OPTIONS_INVALID');
      for(const key of Reflect.ownKeys(skillOptions)){const descriptor=Object.getOwnPropertyDescriptor(skillOptions,key)!;if(key!=='authorize'||!('value'in descriptor)||!descriptor.enumerable||descriptor.value!==undefined&&typeof descriptor.value!=='function')throw Error('SKILL_OPTIONS_INVALID');skillAuthority=descriptor.value as SkillAuthority|undefined;}
    }
    const evaluationOptions=options.evaluation;let evaluationAuthority:EvaluationAuthority|undefined;
    if(evaluationOptions!==undefined){
      if(!this.skillAdmissionSupported||skillTypes.isProxy(evaluationOptions)||!evaluationOptions||typeof evaluationOptions!=='object'||Array.isArray(evaluationOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(evaluationOptions)))throw Error('EVALUATION_OPTIONS_INVALID');
      for(const key of Reflect.ownKeys(evaluationOptions)){const d=Object.getOwnPropertyDescriptor(evaluationOptions,key)!;if(key!=='authorize'||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('EVALUATION_OPTIONS_INVALID');evaluationAuthority=d.value as EvaluationAuthority|undefined;}
    }
    const soloOptions=options.solo;let soloAuthority:SoloAuthority|undefined;
    if(soloOptions!==undefined){if(!this.skillAdmissionSupported||skillTypes.isProxy(soloOptions)||!soloOptions||typeof soloOptions!=='object'||Array.isArray(soloOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(soloOptions)))throw Error('SOLO_OPTIONS_INVALID');for(const key of Reflect.ownKeys(soloOptions)){const d=Object.getOwnPropertyDescriptor(soloOptions,key)!;if(key!=='authorize'||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('SOLO_OPTIONS_INVALID');soloAuthority=d.value as SoloAuthority|undefined;}}
    const taskOptions=options.taskSkills;let taskAuthority:TaskSkillAuthority|undefined,taskReader:TaskContextReader|undefined;
    if(taskOptions!==undefined){if(!skillOptions||!evaluationOptions||!soloOptions||skillTypes.isProxy(taskOptions)||!taskOptions||typeof taskOptions!=='object'||Array.isArray(taskOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(taskOptions)))throw Error('TASK_SKILL_OPTIONS_INVALID');for(const key of Reflect.ownKeys(taskOptions)){const d=Object.getOwnPropertyDescriptor(taskOptions,key)!;if(!['authorize','readContext'].includes(String(key))||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('TASK_SKILL_OPTIONS_INVALID');if(key==='authorize')taskAuthority=d.value as TaskSkillAuthority|undefined;else taskReader=d.value as TaskContextReader|undefined;}}
    const routeOptions=options.teamRoutes;let routeAuthority:TeamRouteAuthority|undefined;
    if(routeOptions!==undefined){if(!taskOptions||skillTypes.isProxy(routeOptions)||!routeOptions||typeof routeOptions!=='object'||Array.isArray(routeOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(routeOptions)))throw Error('TEAM_ROUTE_OPTIONS_INVALID');for(const k of Reflect.ownKeys(routeOptions)){const d=Object.getOwnPropertyDescriptor(routeOptions,k)!;if(k!=='authorize'||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('TEAM_ROUTE_OPTIONS_INVALID');routeAuthority=d.value as TeamRouteAuthority|undefined;}}
    const handoffOptions=options.handoffs;let handoffAuthority:HandoffAuthority|undefined,handoffReader:HandoffArtifactReader|undefined,handoffVerifier:HandoffCriterionVerifier|undefined;
    if(handoffOptions!==undefined){if(!routeOptions||skillTypes.isProxy(handoffOptions)||!handoffOptions||typeof handoffOptions!=='object'||Array.isArray(handoffOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(handoffOptions)))throw Error('HANDOFF_OPTIONS_INVALID');for(const k of Reflect.ownKeys(handoffOptions)){const d=Object.getOwnPropertyDescriptor(handoffOptions,k)!;if(!['authorize','readArtifact','verifyCriterion'].includes(String(k))||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('HANDOFF_OPTIONS_INVALID');if(k==='authorize')handoffAuthority=d.value as HandoffAuthority|undefined;else if(k==='readArtifact')handoffReader=d.value as HandoffArtifactReader|undefined;else handoffVerifier=d.value as HandoffCriterionVerifier|undefined;}}
    const reportOptions=options.reports;let reportAuthority:ReportAuthority|undefined,reportVerifier:ReportTestVerifier|undefined;
    const gateOptions=options.teamGates;let gateAuthority:TeamGateAuthority|undefined;
    if(gateOptions!==undefined){if(!reportOptions||skillTypes.isProxy(gateOptions)||!gateOptions||typeof gateOptions!=='object'||Array.isArray(gateOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(gateOptions)))throw Error('TEAM_GATE_OPTIONS_INVALID');for(const k of Reflect.ownKeys(gateOptions)){const d=Object.getOwnPropertyDescriptor(gateOptions,k)!;if(k!=='authorize'||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('TEAM_GATE_OPTIONS_INVALID');gateAuthority=d.value as TeamGateAuthority|undefined;}}
    if(reportOptions!==undefined){if(!handoffOptions||skillTypes.isProxy(reportOptions)||!reportOptions||typeof reportOptions!=='object'||Array.isArray(reportOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(reportOptions)))throw Error('REPORT_OPTIONS_INVALID');for(const k of Reflect.ownKeys(reportOptions)){const d=Object.getOwnPropertyDescriptor(reportOptions,k)!;if(!['authorize','verifyTest'].includes(String(k))||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('REPORT_OPTIONS_INVALID');if(k==='authorize')reportAuthority=d.value as ReportAuthority|undefined;else reportVerifier=d.value as ReportTestVerifier|undefined;}}
    const sourceOptions=options.sourceBundles;let sourceAuthority:SourceBundleAuthority|undefined,sourceReader:SourceFileReader|undefined;
    if(sourceOptions!==undefined){if(!gateOptions||skillTypes.isProxy(sourceOptions)||!sourceOptions||typeof sourceOptions!=='object'||Array.isArray(sourceOptions)||![Object.prototype,null].includes(Object.getPrototypeOf(sourceOptions)))throw Error('SOURCE_OPTIONS_INVALID');for(const key of Reflect.ownKeys(sourceOptions)){const d=Object.getOwnPropertyDescriptor(sourceOptions,key)!;if(!['authorize','readFile'].includes(String(key))||!('value'in d)||!d.enumerable||d.value!==undefined&&typeof d.value!=='function')throw Error('SOURCE_OPTIONS_INVALID');if(key==='authorize')sourceAuthority=d.value as SourceBundleAuthority|undefined;else sourceReader=d.value as SourceFileReader|undefined;}}
    const baseTaskReader=taskReader;
    if(sourceOptions!==undefined)taskReader=q=>q.ref.startsWith('source-bundle-')?this.sourceBundles!.context(q.projectId,q.ref.slice('source-bundle-'.length),q.revision):baseTaskReader?.(q)??null;
    const owner=process.getuid?.();if(owner===undefined)throw new Error('JOURNAL_POSIX_PERMISSIONS_UNAVAILABLE');
    const absolute=resolve(directory),missing:string[]=[];
    // Check every existing ancestor before creating anything through a path alias.
    for(let cursor=absolute;;cursor=dirname(cursor)){
      try{const s=lstatSync(cursor);if(!s.isDirectory()||s.isSymbolicLink())throw new Error('JOURNAL_DIRECTORY_DENIED');}
      catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;missing.unshift(cursor);}
      if(dirname(cursor)===cursor)break;
    }
    for(const path of missing)mkdirSync(path,{mode:0o700});
    const stat=lstatSync(absolute);
    if(stat.isSymbolicLink()||!stat.isDirectory()||stat.uid!==owner||(stat.mode&0o077)||realpathSync(absolute)!==absolute)
      throw new Error('JOURNAL_DIRECTORY_DENIED');
    const path=join(absolute,'execution.sqlite');
    for(const candidate of [path,path+'-wal',path+'-shm',path+'-journal']) {
      try{const s=lstatSync(candidate);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.uid!==owner)throw new Error('JOURNAL_FILE_DENIED');}
      catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
    }
    this.#clock=options.clock??Date.now;this.#db=new DatabaseSync(path);
    try{
    const version=this.#db.prepare('PRAGMA user_version').get() as Row;
    if(Number(version['user_version'])>(sourceOptions!==undefined?31:gateOptions!==undefined?30:reportOptions!==undefined?29:handoffOptions!==undefined?28:routeOptions!==undefined?27:taskOptions!==undefined?26:soloOptions!==undefined?25:evaluationOptions!==undefined?24:this.skillAdmissionSupported?23:22))throw new Error('UNSUPPORTED_JOURNAL_SCHEMA');
    if(Number(version['user_version'])>=23)verifySkillSchema(this.#db);
    if(Number(version['user_version'])>=24)verifyEvaluationSchema(this.#db);
    if(Number(version['user_version'])>=25)verifySoloSchema(this.#db);
    if(Number(version['user_version'])>=26)verifyTaskSkillSchema(this.#db);
    if(Number(version['user_version'])>=27)verifyTeamRouteSchema(this.#db);
    if(Number(version['user_version'])>=28)verifyHandoffSchema(this.#db);
    if(Number(version['user_version'])>=29)verifyReportSchema(this.#db);
    this.#db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA fullfsync=ON; PRAGMA foreign_keys=ON;');
    this.#db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE IF NOT EXISTS execution_tasks(task_id TEXT PRIMARY KEY,project_id TEXT NOT NULL,epoch INTEGER NOT NULL,
        active_execution_id TEXT,expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS executions(execution_id TEXT PRIMARY KEY,task_id TEXT NOT NULL REFERENCES execution_tasks(task_id),
        project_id TEXT NOT NULL,agent_id TEXT NOT NULL,binding_id TEXT NOT NULL,account_id TEXT NOT NULL,provider_id TEXT NOT NULL,
        state TEXT NOT NULL CHECK(state IN ('running','completed','cancelled','failed','paused_quota','paused_auth','interrupted')),
        epoch INTEGER NOT NULL,last_sequence INTEGER NOT NULL DEFAULT 0,retry_after INTEGER,capabilities_json TEXT NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS one_active_execution_per_task ON executions(task_id) WHERE state='running';
      CREATE TABLE IF NOT EXISTS execution_events(execution_id TEXT NOT NULL REFERENCES executions(execution_id),
        sequence INTEGER NOT NULL,event_id TEXT NOT NULL UNIQUE,payload_json TEXT NOT NULL,
        PRIMARY KEY(execution_id,sequence));
      CREATE TABLE IF NOT EXISTS studio_settings(key TEXT PRIMARY KEY,value INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_roles(id TEXT PRIMARY KEY,name TEXT NOT NULL,revision INTEGER NOT NULL,archived INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_agents(id TEXT PRIMARY KEY,name TEXT NOT NULL,role_id TEXT NOT NULL REFERENCES studio_roles(id),revision INTEGER NOT NULL,archived INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_accounts(id TEXT PRIMARY KEY,name TEXT NOT NULL,provider_id TEXT NOT NULL,profile_id TEXT NOT NULL,
        revision INTEGER NOT NULL,archived INTEGER NOT NULL,status TEXT NOT NULL,authenticated INTEGER NOT NULL,identity_verified INTEGER NOT NULL,
        UNIQUE(provider_id,profile_id));
      CREATE TABLE IF NOT EXISTS studio_operation_recovery(operation_id TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES studio_accounts(id),approval_id TEXT NOT NULL,policy_ref TEXT NOT NULL,supervisor_ref TEXT NOT NULL,recovered_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_account_operations(account_id TEXT PRIMARY KEY REFERENCES studio_accounts(id),operation_id TEXT NOT NULL UNIQUE);
      CREATE TABLE IF NOT EXISTS studio_bindings(id TEXT PRIMARY KEY,agent_id TEXT NOT NULL REFERENCES studio_agents(id),
        account_id TEXT NOT NULL REFERENCES studio_accounts(id),started_at INTEGER NOT NULL,ended_at INTEGER);
      CREATE TABLE IF NOT EXISTS studio_binding_approvals(binding_id TEXT PRIMARY KEY REFERENCES studio_bindings(id),approval_id TEXT NOT NULL,policy_ref TEXT NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS studio_one_agent_binding ON studio_bindings(agent_id) WHERE ended_at IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS studio_one_account_binding ON studio_bindings(account_id) WHERE ended_at IS NULL;
      CREATE TABLE IF NOT EXISTS studio_execution_identity(execution_id TEXT PRIMARY KEY REFERENCES executions(execution_id),
        role_id TEXT NOT NULL REFERENCES studio_roles(id),role_revision INTEGER NOT NULL,role_name TEXT NOT NULL,agent_name TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS memory_contexts(project_id TEXT NOT NULL,agent_id TEXT NOT NULL REFERENCES studio_agents(id),task_id TEXT NOT NULL,revision INTEGER NOT NULL,hash TEXT NOT NULL,content_json TEXT NOT NULL,PRIMARY KEY(project_id,agent_id,task_id,revision));
      CREATE TABLE IF NOT EXISTS memory_checkpoints(id TEXT PRIMARY KEY,project_id TEXT NOT NULL,agent_id TEXT NOT NULL,task_id TEXT NOT NULL,execution_id TEXT NOT NULL REFERENCES executions(execution_id),sequence INTEGER NOT NULL,digest TEXT NOT NULL,context_revision INTEGER NOT NULL,context_hash TEXT NOT NULL,UNIQUE(execution_id,sequence));
      CREATE TABLE IF NOT EXISTS memory_recovery_claims(checkpoint_id TEXT PRIMARY KEY REFERENCES memory_checkpoints(id),execution_id TEXT NOT NULL UNIQUE,source_execution_id TEXT NOT NULL REFERENCES executions(execution_id),approval_ref TEXT NOT NULL,supervisor_ref TEXT NOT NULL,side_effects_ref TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS memory_contexts_immutable_update BEFORE UPDATE ON memory_contexts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_CONTEXT'); END;
      CREATE TRIGGER IF NOT EXISTS memory_contexts_immutable_delete BEFORE DELETE ON memory_contexts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_CONTEXT'); END;
      CREATE TRIGGER IF NOT EXISTS memory_checkpoints_immutable_update BEFORE UPDATE ON memory_checkpoints BEGIN SELECT RAISE(ABORT,'IMMUTABLE_CHECKPOINT'); END;
      CREATE TRIGGER IF NOT EXISTS memory_checkpoints_immutable_delete BEFORE DELETE ON memory_checkpoints BEGIN SELECT RAISE(ABORT,'IMMUTABLE_CHECKPOINT'); END;
      CREATE TABLE IF NOT EXISTS memory_checkpoint_archive(checkpoint_id TEXT PRIMARY KEY REFERENCES memory_checkpoints(id),approval_ref TEXT NOT NULL,plan_hash TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS memory_recovery_admission(execution_id TEXT PRIMARY KEY REFERENCES memory_recovery_claims(execution_id),proof_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS execution_controls(execution_id TEXT PRIMARY KEY REFERENCES executions(execution_id),controls_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS execution_policy(execution_id TEXT PRIMARY KEY REFERENCES executions(execution_id),policy_json TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS execution_policy_immutable_update BEFORE UPDATE ON execution_policy BEGIN SELECT RAISE(ABORT,'IMMUTABLE_EXECUTION_POLICY'); END;
      CREATE TRIGGER IF NOT EXISTS execution_policy_immutable_delete BEFORE DELETE ON execution_policy BEGIN SELECT RAISE(ABORT,'IMMUTABLE_EXECUTION_POLICY'); END;
      CREATE TABLE IF NOT EXISTS memory_adoptions(id TEXT PRIMARY KEY,project_id TEXT NOT NULL,agent_id TEXT NOT NULL,task_id TEXT NOT NULL,backup_digest TEXT NOT NULL,source_digest TEXT NOT NULL,context_revision INTEGER NOT NULL,plan_hash TEXT NOT NULL,approval_ref TEXT NOT NULL,supervisor_ref TEXT NOT NULL,side_effects_ref TEXT NOT NULL,minimum_epoch INTEGER NOT NULL,UNIQUE(project_id,agent_id,task_id,backup_digest));
      CREATE UNIQUE INDEX IF NOT EXISTS memory_adoption_source_once ON memory_adoptions(project_id,agent_id,task_id,source_digest);
      CREATE TABLE IF NOT EXISTS memory_adoption_barriers(project_id TEXT NOT NULL,agent_id TEXT NOT NULL,task_id TEXT NOT NULL,minimum_epoch INTEGER NOT NULL,PRIMARY KEY(project_id,agent_id,task_id));
      CREATE TRIGGER IF NOT EXISTS memory_adoptions_immutable_update BEFORE UPDATE ON memory_adoptions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ADOPTION'); END;
      CREATE TRIGGER IF NOT EXISTS memory_adoptions_immutable_delete BEFORE DELETE ON memory_adoptions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ADOPTION'); END;
      CREATE TRIGGER IF NOT EXISTS memory_barrier_no_decrease BEFORE UPDATE ON memory_adoption_barriers WHEN NEW.minimum_epoch<OLD.minimum_epoch BEGIN SELECT RAISE(ABORT,'ADOPTION_BARRIER_DECREASE'); END;
      CREATE TRIGGER IF NOT EXISTS memory_barrier_no_delete BEFORE DELETE ON memory_adoption_barriers BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ADOPTION_BARRIER'); END;
      CREATE TABLE IF NOT EXISTS studio_rule_versions(rule_id TEXT NOT NULL,version INTEGER NOT NULL,hash TEXT NOT NULL,body_json TEXT NOT NULL,PRIMARY KEY(rule_id,version));
      CREATE TABLE IF NOT EXISTS execution_rules(execution_id TEXT PRIMARY KEY REFERENCES executions(execution_id),effective_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_task_workflows(task_id TEXT PRIMARY KEY,project_id TEXT NOT NULL,agent_id TEXT NOT NULL,workflow_id TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS rules_immutable_update BEFORE UPDATE ON studio_rule_versions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_VERSION'); END;
      CREATE TRIGGER IF NOT EXISTS rules_immutable_delete BEFORE DELETE ON studio_rule_versions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_VERSION'); END;
      CREATE TRIGGER IF NOT EXISTS execution_rules_immutable_update BEFORE UPDATE ON execution_rules BEGIN SELECT RAISE(ABORT,'IMMUTABLE_EXECUTION_RULES'); END;
      CREATE TRIGGER IF NOT EXISTS execution_rules_immutable_delete BEFORE DELETE ON execution_rules BEGIN SELECT RAISE(ABORT,'IMMUTABLE_EXECUTION_RULES'); END;
      CREATE TRIGGER IF NOT EXISTS task_workflow_immutable_update BEFORE UPDATE ON studio_task_workflows BEGIN SELECT RAISE(ABORT,'IMMUTABLE_TASK_WORKFLOW'); END;
      CREATE TRIGGER IF NOT EXISTS task_workflow_immutable_delete BEFORE DELETE ON studio_task_workflows BEGIN SELECT RAISE(ABORT,'IMMUTABLE_TASK_WORKFLOW'); END;
      CREATE TABLE IF NOT EXISTS studio_rule_drafts(id TEXT PRIMARY KEY,rule_id TEXT NOT NULL,version INTEGER NOT NULL,expected_version INTEGER NOT NULL,draft_hash TEXT NOT NULL,body_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_rule_draft_decisions(draft_id TEXT PRIMARY KEY REFERENCES studio_rule_drafts(id),draft_hash TEXT NOT NULL,decision TEXT NOT NULL CHECK(decision IN ('approve','discard')),approval_ref TEXT NOT NULL,rule_hash TEXT);
      CREATE TABLE IF NOT EXISTS studio_rule_archives(rule_id TEXT PRIMARY KEY,version INTEGER NOT NULL,approval_ref TEXT NOT NULL,FOREIGN KEY(rule_id,version) REFERENCES studio_rule_versions(rule_id,version));
      CREATE TABLE IF NOT EXISTS studio_rule_migrations(id TEXT PRIMARY KEY,project_id TEXT NOT NULL,agent_id TEXT NOT NULL,task_id TEXT NOT NULL,plan_hash TEXT NOT NULL UNIQUE,old_context_hash TEXT NOT NULL,new_context_hash TEXT NOT NULL,effective_hash TEXT NOT NULL,approval_ref TEXT NOT NULL,supervisor_ref TEXT NOT NULL,side_effects_ref TEXT NOT NULL,minimum_epoch INTEGER NOT NULL);
      CREATE TRIGGER IF NOT EXISTS rule_drafts_no_update BEFORE UPDATE ON studio_rule_drafts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_DRAFT'); END;
      CREATE TRIGGER IF NOT EXISTS rule_drafts_no_delete BEFORE DELETE ON studio_rule_drafts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_DRAFT'); END;
      CREATE TRIGGER IF NOT EXISTS rule_decisions_no_update BEFORE UPDATE ON studio_rule_draft_decisions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_DECISION'); END;
      CREATE TRIGGER IF NOT EXISTS rule_decisions_no_delete BEFORE DELETE ON studio_rule_draft_decisions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_DECISION'); END;
      CREATE TRIGGER IF NOT EXISTS rule_archives_no_update BEFORE UPDATE ON studio_rule_archives BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_ARCHIVE'); END;
      CREATE TRIGGER IF NOT EXISTS rule_archives_no_delete BEFORE DELETE ON studio_rule_archives BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_ARCHIVE'); END;
      CREATE TRIGGER IF NOT EXISTS rule_migrations_no_update BEFORE UPDATE ON studio_rule_migrations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_MIGRATION'); END;
      CREATE TRIGGER IF NOT EXISTS rule_migrations_no_delete BEFORE DELETE ON studio_rule_migrations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_MIGRATION'); END;
      CREATE TABLE IF NOT EXISTS host_action_intents(execution_id TEXT NOT NULL REFERENCES executions(execution_id),action_id TEXT NOT NULL,project_id TEXT NOT NULL,task_id TEXT NOT NULL,epoch INTEGER NOT NULL,effective_hash TEXT NOT NULL,effect_hash TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('write','command','network')),intent_hash TEXT NOT NULL UNIQUE,PRIMARY KEY(execution_id,action_id),UNIQUE(project_id,task_id,effect_hash));
      CREATE TABLE IF NOT EXISTS host_action_outcomes(intent_hash TEXT PRIMARY KEY REFERENCES host_action_intents(intent_hash),outcome TEXT NOT NULL CHECK(outcome IN ('completed','unknown')));
      CREATE TABLE IF NOT EXISTS host_action_reconciliations(intent_hash TEXT PRIMARY KEY REFERENCES host_action_intents(intent_hash),receipt_json TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS host_intents_no_update BEFORE UPDATE ON host_action_intents BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ACTION_INTENT'); END;
      CREATE TRIGGER IF NOT EXISTS host_intents_no_delete BEFORE DELETE ON host_action_intents BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ACTION_INTENT'); END;
      CREATE TRIGGER IF NOT EXISTS host_outcomes_no_update BEFORE UPDATE ON host_action_outcomes BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ACTION_OUTCOME'); END;
      CREATE TRIGGER IF NOT EXISTS host_outcomes_no_delete BEFORE DELETE ON host_action_outcomes BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ACTION_OUTCOME'); END;
      CREATE TRIGGER IF NOT EXISTS host_reconciliations_no_update BEFORE UPDATE ON host_action_reconciliations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ACTION_RECONCILIATION'); END;
      CREATE TRIGGER IF NOT EXISTS host_reconciliations_no_delete BEFORE DELETE ON host_action_reconciliations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_ACTION_RECONCILIATION'); END;
      CREATE TABLE IF NOT EXISTS memory_input_preparations(input_hash TEXT PRIMARY KEY,execution_id TEXT NOT NULL,project_id TEXT NOT NULL,agent_id TEXT NOT NULL,task_id TEXT NOT NULL,context_revision INTEGER NOT NULL,context_hash TEXT NOT NULL,FOREIGN KEY(project_id,agent_id,task_id,context_revision) REFERENCES memory_contexts(project_id,agent_id,task_id,revision));
      CREATE TABLE IF NOT EXISTS execution_memory_inputs(execution_id TEXT PRIMARY KEY REFERENCES executions(execution_id),proof_json TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS input_preparations_no_update BEFORE UPDATE ON memory_input_preparations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_INPUT_PREPARATION'); END;
      CREATE TRIGGER IF NOT EXISTS input_preparations_no_delete BEFORE DELETE ON memory_input_preparations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_INPUT_PREPARATION'); END;
      CREATE TRIGGER IF NOT EXISTS execution_inputs_no_update BEFORE UPDATE ON execution_memory_inputs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_EXECUTION_INPUT'); END;
      CREATE TRIGGER IF NOT EXISTS execution_inputs_no_delete BEFORE DELETE ON execution_memory_inputs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_EXECUTION_INPUT'); END;
      CREATE TABLE IF NOT EXISTS workflow_versions(workflow_id TEXT NOT NULL,version INTEGER NOT NULL,project_id TEXT NOT NULL,hash TEXT NOT NULL,body_json TEXT NOT NULL,PRIMARY KEY(workflow_id,version));
      CREATE TABLE IF NOT EXISTS workflow_runs(run_id TEXT PRIMARY KEY,project_id TEXT NOT NULL,task_id TEXT NOT NULL UNIQUE,agent_id TEXT NOT NULL REFERENCES studio_agents(id),workflow_id TEXT NOT NULL,version INTEGER NOT NULL,workflow_hash TEXT NOT NULL,FOREIGN KEY(workflow_id,version) REFERENCES workflow_versions(workflow_id,version));
      CREATE TABLE IF NOT EXISTS workflow_run_revisions(run_id TEXT NOT NULL REFERENCES workflow_runs(run_id),revision INTEGER NOT NULL,body_json TEXT NOT NULL,hash TEXT NOT NULL,PRIMARY KEY(run_id,revision));
      CREATE TABLE IF NOT EXISTS workflow_run_events(run_id TEXT NOT NULL REFERENCES workflow_runs(run_id),event_id TEXT NOT NULL,payload_hash TEXT NOT NULL,revision INTEGER NOT NULL,event_json TEXT NOT NULL,PRIMARY KEY(run_id,event_id),UNIQUE(run_id,revision));
      CREATE TRIGGER IF NOT EXISTS workflow_versions_no_update BEFORE UPDATE ON workflow_versions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_VERSION'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_versions_no_delete BEFORE DELETE ON workflow_versions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_VERSION'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_runs_no_update BEFORE UPDATE ON workflow_runs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_RUN'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_runs_no_delete BEFORE DELETE ON workflow_runs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_RUN'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_revisions_no_update BEFORE UPDATE ON workflow_run_revisions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_REVISION'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_revisions_no_delete BEFORE DELETE ON workflow_run_revisions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_REVISION'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_events_no_update BEFORE UPDATE ON workflow_run_events BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_EVENT'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_events_no_delete BEFORE DELETE ON workflow_run_events BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_EVENT'); END;
      CREATE TABLE IF NOT EXISTS workflow_controlled_runs(run_id TEXT PRIMARY KEY REFERENCES workflow_runs(run_id));
      CREATE TABLE IF NOT EXISTS workflow_steps(execution_id TEXT PRIMARY KEY,run_id TEXT NOT NULL REFERENCES workflow_runs(run_id),revision INTEGER NOT NULL,task_id TEXT NOT NULL UNIQUE,root_task_id TEXT NOT NULL,project_id TEXT NOT NULL,body_json TEXT NOT NULL,hash TEXT NOT NULL,UNIQUE(run_id,revision));
      CREATE TABLE IF NOT EXISTS workflow_step_admissions(execution_id TEXT PRIMARY KEY REFERENCES executions(execution_id),ceiling_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS workflow_step_cleanup(execution_id TEXT PRIMARY KEY REFERENCES workflow_steps(execution_id),cleanup_ref TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS workflow_step_finishes(execution_id TEXT PRIMARY KEY REFERENCES workflow_steps(execution_id),revision INTEGER NOT NULL,hash TEXT NOT NULL,receipt_json TEXT NOT NULL,node_id TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS controlled_no_update BEFORE UPDATE ON workflow_controlled_runs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_CONTROL'); END;
      CREATE TRIGGER IF NOT EXISTS controlled_no_delete BEFORE DELETE ON workflow_controlled_runs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_CONTROL'); END;
      CREATE TRIGGER IF NOT EXISTS steps_no_update BEFORE UPDATE ON workflow_steps BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_STEP'); END;
      CREATE TRIGGER IF NOT EXISTS steps_no_delete BEFORE DELETE ON workflow_steps BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_STEP'); END;
      CREATE TRIGGER IF NOT EXISTS step_admissions_no_update BEFORE UPDATE ON workflow_step_admissions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_ADMISSION'); END;
      CREATE TRIGGER IF NOT EXISTS step_admissions_no_delete BEFORE DELETE ON workflow_step_admissions BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_ADMISSION'); END;
      CREATE TRIGGER IF NOT EXISTS step_cleanup_no_update BEFORE UPDATE ON workflow_step_cleanup BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_CLEANUP'); END;
      CREATE TRIGGER IF NOT EXISTS step_cleanup_no_delete BEFORE DELETE ON workflow_step_cleanup BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_CLEANUP'); END;
      CREATE TRIGGER IF NOT EXISTS step_finishes_no_update BEFORE UPDATE ON workflow_step_finishes BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_FINISH'); END;
      CREATE TRIGGER IF NOT EXISTS step_finishes_no_delete BEFORE DELETE ON workflow_step_finishes BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_FINISH'); END;
      CREATE TABLE IF NOT EXISTS workflow_step_reconciliations(execution_id TEXT PRIMARY KEY REFERENCES workflow_steps(execution_id),run_id TEXT NOT NULL,revision INTEGER NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL,FOREIGN KEY(run_id,revision) REFERENCES workflow_run_revisions(run_id,revision));
      CREATE TRIGGER IF NOT EXISTS step_reconciliation_no_update BEFORE UPDATE ON workflow_step_reconciliations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_RECONCILIATION'); END;
      CREATE TRIGGER IF NOT EXISTS step_reconciliation_no_delete BEFORE DELETE ON workflow_step_reconciliations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_STEP_RECONCILIATION'); END;
      CREATE TABLE IF NOT EXISTS workflow_recovery_entries(source_execution_id TEXT PRIMARY KEY REFERENCES executions(execution_id),run_id TEXT NOT NULL,revision INTEGER NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL,FOREIGN KEY(run_id,revision) REFERENCES workflow_run_revisions(run_id,revision));
      CREATE TABLE IF NOT EXISTS workflow_recovery_resumes(source_execution_id TEXT PRIMARY KEY REFERENCES workflow_recovery_entries(source_execution_id),run_id TEXT NOT NULL,revision INTEGER NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL,FOREIGN KEY(run_id,revision) REFERENCES workflow_run_revisions(run_id,revision));
      CREATE TRIGGER IF NOT EXISTS recovery_entries_no_update BEFORE UPDATE ON workflow_recovery_entries BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_RECOVERY'); END;
      CREATE TRIGGER IF NOT EXISTS recovery_entries_no_delete BEFORE DELETE ON workflow_recovery_entries BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_RECOVERY'); END;
      CREATE TRIGGER IF NOT EXISTS recovery_resumes_no_update BEFORE UPDATE ON workflow_recovery_resumes BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_RECOVERY'); END;
      CREATE TRIGGER IF NOT EXISTS recovery_resumes_no_delete BEFORE DELETE ON workflow_recovery_resumes BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_RECOVERY'); END;
      CREATE TABLE IF NOT EXISTS studio_projects(id TEXT PRIMARY KEY,path TEXT NOT NULL UNIQUE,body_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_worktrees(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES studio_projects(id),path TEXT NOT NULL UNIQUE,body_json TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS projects_no_update BEFORE UPDATE ON studio_projects BEGIN SELECT RAISE(ABORT,'IMMUTABLE_PROJECT'); END;
      CREATE TRIGGER IF NOT EXISTS projects_no_delete BEFORE DELETE ON studio_projects BEGIN SELECT RAISE(ABORT,'IMMUTABLE_PROJECT'); END;
      CREATE TRIGGER IF NOT EXISTS worktrees_no_update BEFORE UPDATE ON studio_worktrees BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKTREE'); END;
      CREATE TRIGGER IF NOT EXISTS worktrees_no_delete BEFORE DELETE ON studio_worktrees BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKTREE'); END;
      CREATE TABLE IF NOT EXISTS studio_task_creations(task_id TEXT PRIMARY KEY REFERENCES workflow_runs(task_id),run_id TEXT NOT NULL UNIQUE REFERENCES workflow_runs(run_id),project_id TEXT NOT NULL,request_id TEXT NOT NULL,request_hash TEXT NOT NULL,requirements_text TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL,UNIQUE(project_id,request_id));
      CREATE TRIGGER IF NOT EXISTS task_creations_no_update BEFORE UPDATE ON studio_task_creations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_TASK_CREATION'); END;
      CREATE TRIGGER IF NOT EXISTS task_creations_no_delete BEFORE DELETE ON studio_task_creations BEGIN SELECT RAISE(ABORT,'IMMUTABLE_TASK_CREATION'); END;
      CREATE TRIGGER IF NOT EXISTS task_requirements_memory_guard BEFORE INSERT ON memory_contexts WHEN EXISTS(
        SELECT 1 FROM studio_task_creations t WHERE t.task_id=NEW.task_id AND (t.project_id IS NOT NEW.project_id OR json_extract(t.body_json,'$.plan.run.agentId') IS NOT NEW.agent_id OR t.requirements_text IS NOT json_extract(NEW.content_json,'$.requirements'))
      ) BEGIN SELECT RAISE(ABORT,'TASK_REQUIREMENTS_PIN_MISMATCH'); END;
      CREATE TABLE IF NOT EXISTS studio_registry_receipts(project_id TEXT NOT NULL REFERENCES studio_projects(id),request_id TEXT NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL,PRIMARY KEY(project_id,request_id));
      CREATE TRIGGER IF NOT EXISTS registry_receipts_no_update BEFORE UPDATE ON studio_registry_receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_REGISTRY_RECEIPT'); END;
      CREATE TRIGGER IF NOT EXISTS registry_receipts_no_delete BEFORE DELETE ON studio_registry_receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_REGISTRY_RECEIPT'); END;
      CREATE TABLE IF NOT EXISTS studio_rule_ui_receipts(project_id TEXT NOT NULL REFERENCES studio_projects(id),request_id TEXT NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL,PRIMARY KEY(project_id,request_id));
      CREATE TRIGGER IF NOT EXISTS rule_ui_receipts_no_update BEFORE UPDATE ON studio_rule_ui_receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_UI_RECEIPT'); END;
      CREATE TRIGGER IF NOT EXISTS rule_ui_receipts_no_delete BEFORE DELETE ON studio_rule_ui_receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RULE_UI_RECEIPT'); END;
      CREATE TABLE IF NOT EXISTS studio_workflow_ui_receipts(project_id TEXT NOT NULL REFERENCES studio_projects(id),request_id TEXT NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL,PRIMARY KEY(project_id,request_id));
      CREATE TRIGGER IF NOT EXISTS workflow_ui_receipts_no_update BEFORE UPDATE ON studio_workflow_ui_receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_UI_RECEIPT'); END;
      CREATE TRIGGER IF NOT EXISTS workflow_ui_receipts_no_delete BEFORE DELETE ON studio_workflow_ui_receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_WORKFLOW_UI_RECEIPT'); END;
      ${this.skillAdmissionSupported&&Number(version['user_version'])<23?SKILL_DDL:''}
      ${(evaluationOptions!==undefined||soloOptions!==undefined)&&Number(version['user_version'])<24?EVALUATION_DDL:''}
      ${soloOptions!==undefined&&Number(version['user_version'])<25?SOLO_DDL:''}
      ${taskOptions!==undefined&&Number(version['user_version'])<26?TASK_SKILL_DDL:''}
      ${routeOptions!==undefined&&Number(version['user_version'])<27?TEAM_ROUTE_DDL:''}
      ${handoffOptions!==undefined&&Number(version['user_version'])<28?HANDOFF_DDL:''}
      ${reportOptions!==undefined&&Number(version['user_version'])<29?REPORT_DDL:''}
      ${gateOptions!==undefined&&Number(version['user_version'])<30?TEAM_GATE_DDL:''}
      ${sourceOptions!==undefined&&Number(version['user_version'])<31?SOURCE_BUNDLE_DDL:''}
      PRAGMA user_version=${sourceOptions!==undefined?31:gateOptions!==undefined?30:reportOptions!==undefined?29:handoffOptions!==undefined?28:routeOptions!==undefined?27:taskOptions!==undefined?26:soloOptions!==undefined?25:evaluationOptions!==undefined?24:this.skillAdmissionSupported?23:22};COMMIT;`);
    this.accountsView=new AccountViewRepository(this.#db,fn=>this.#transaction(fn));
    this.projects=new ProjectRepository(this.#db,fn=>this.#transaction(fn));
    this.actions=new ActionRepository(this.#db,fn=>this.#transaction(fn),this.#clock);
    this.rules=new RuleRepository(this.#db,fn=>this.#transaction(fn));
    this.memory=new MemoryRepository(this.#db,fn=>this.#transaction(fn),this.rules,this.actions);
    this.skills=this.skillAdmissionSupported?new SkillRepository(this.#db,fn=>this.#transaction(fn),this.memory,id=>this.workflows.get(id),id=>this.workflows.step(id),skillAuthority,pin=>this.taskSkills?.context(pin)):undefined;
    this.workflows=new WorkflowRepository(this.#db,fn=>this.#transaction(fn),this.actions,this.memory,this.rules,this.skills,(run,agentId)=>{this.solo?.assert(run,agentId);const v=this.workflows.version(run.workflowId,run.version);if(v.approvalRef.startsWith('team-route-v1-')&&!this.teamRoutes)throw Error('TEAM_ROUTE_VERIFIER_REQUIRED');this.teamRoutes?.assert(run,agentId);this.teamGates?.assertRun(run,agentId);},soloOptions!==undefined?workflowId=>this.solo!.ownsWorkflow(workflowId):undefined,undefined,(run,agentId)=>{if(!this.teamRoutes)throw Error('TEAM_ROUTE_VERIFIER_REQUIRED');this.teamRoutes.assert(run,agentId);},handoffOptions!==undefined?{input:runId=>this.handoffs!.input(runId),finish:(run,step,receipt)=>this.handoffs!.assertFinish(run,step,receipt),event:(run,event)=>this.handoffs!.assertEvent(run,event)}:undefined);
    this.evaluations=evaluationOptions!==undefined?new EvaluationRepository(this.#db,fn=>this.#transaction(fn),this.skills!,this.workflows,evaluationAuthority):undefined;
    this.solo=soloOptions!==undefined?new SoloRepository(this.#db,fn=>this.#transaction(fn),this.rules,this.actions,skillAuthority,soloAuthority,taskOptions!==undefined?{evaluations:this.evaluations!,authority:taskAuthority,reader:taskReader,bundleContexts:sourceOptions!==undefined}:undefined):undefined;
    this.taskSkills=taskOptions!==undefined?new TaskSkillRepository(this.#db,fn=>this.#transaction(fn),skillAuthority,this.workflows,this.memory,this.rules,this.evaluations!,taskAuthority,taskReader,sourceOptions!==undefined):undefined;
    this.teamRoutes=routeOptions!==undefined?new TeamRouteRepository(this.#db,fn=>this.#transaction(fn),this.actions,this.rules,this.evaluations!,skillAuthority,taskAuthority,taskReader,routeAuthority,handoffOptions!==undefined?{enrollRoute:(run,hash)=>this.handoffs!.enrollRoute(run,hash),...(gateOptions!==undefined?{created:(run:import('./workflows.js').WorkflowRun)=>this.teamGates!.enroll(run)}:{}),assertRun:(run,agent)=>this.handoffs!.assertRun(run,agent)}:undefined,sourceOptions!==undefined):undefined;
    this.handoffs=handoffOptions!==undefined?new VerifiedHandoffRepository(this.#db,fn=>this.#db.isTransaction?fn():this.#transaction(fn),this.workflows,this.memory,this.rules,this.actions,(run,agent)=>this.teamRoutes!.assert(run,agent),handoffAuthority,handoffReader,handoffVerifier,run=>this.teamRoutes!.verifyBase(run),gateOptions!==undefined?{assertRun:(run,agent)=>this.teamGates!.assertRun(run,agent),assertEvent:(run,event)=>this.teamGates!.assertEvent(run,event),assertDecision:(run,decision)=>this.teamGates!.assertDecision(run,decision),reportProof:(run,executionId)=>this.teamGates!.reportProof(run,executionId)}:undefined):undefined;
    this.reports=reportOptions!==undefined?new AgentReportRepository(this.#db,fn=>this.#db.isTransaction?fn():this.#transaction(fn),this.workflows,this.memory,this.rules,this.skills!,this.actions,this.handoffs!,this.#clock,reportAuthority,reportVerifier):undefined;
    this.teamGates=gateOptions!==undefined?new TeamGateRepository(this.#db,fn=>this.#db.isTransaction?fn():this.#transaction(fn),this.workflows,this.handoffs!,this.reports!,this.actions,gateAuthority,runId=>this.teamRoutes!.isCreating(runId)):undefined;
    if(gateOptions!==undefined)verifyTeamGateSchema(this.#db);
    this.sourceBundles=sourceOptions!==undefined?new SourceBundleRepository(this.#db,fn=>this.#transaction(fn),sourceAuthority,sourceReader):undefined;
    if(sourceOptions!==undefined)verifySourceBundleSchema(this.#db);
    this.office=new OfficeRepository(this.#db,fn=>this.#transaction(fn),this.workflows,this.solo,this.#clock);
    this.registry=new StudioRegistry(this.#db,fn=>this.#transaction(()=>{if(!this.bindingsRequired())throw new Error('MANAGED_BINDINGS_REQUIRED');return fn();}),this.#clock);
    this.studioCompletion=new StudioCompletionRepository(this.#db,fn=>this.#transaction(fn),this.actions,this.memory,this.rules,this.workflows);
    this.ruleManagement=new RuleManagementRepository(this.#db,fn=>this.#transaction(fn));
    this.rulesView=new RulesViewRepository(this.#db,fn=>this.#transaction(fn),this.rules,this.workflows,this.registry);
    this.registryManagement=new RegistryManagementRepository(this.#db,fn=>this.#transaction(fn),this.registry,()=>this.bindingsRequired());
    if(options.requireBindings)this.#transaction(()=>{
      const enabled=this.#db.prepare("SELECT value FROM studio_settings WHERE key='managed_bindings'").get() as Row|undefined;
      if(!enabled&&this.#db.prepare("SELECT 1 FROM executions WHERE state IN ('running','paused_quota')").get())throw new Error('REGISTRY_LEGACY_EXECUTIONS_REQUIRE_RECONCILIATION');
      this.#db.prepare("INSERT INTO studio_settings VALUES ('managed_bindings',1) ON CONFLICT(key) DO NOTHING").run();
    });
    }catch(error){this.#db.close();throw error;}
  }
  bindingsRequired():boolean{return !!this.#db.prepare("SELECT value FROM studio_settings WHERE key='managed_bindings'").get();}
  close():void{this.#db.close();}
  #transaction<T>(fn:()=>T):T{
    this.#db.exec('BEGIN IMMEDIATE');
    try{const value=fn();this.#db.exec('COMMIT');return value;}catch(e){this.#db.exec('ROLLBACK');throw e;}
  }
  prepareInput(context:ExecutionContext,input:string):PreparedExecutionInput {
    if(this.memory.recoveryAdmission(context.executionId)||!this.memory.latest(context))return Object.freeze({input});
    return this.memory.prepareFresh(context,input);
  }
  begin(context:ExecutionContext,capabilities:Capabilities,ttlMs=35000,profile?:ProfileReference,inputHash?:string,controls?:ExecutionControls,policy?:ExecutionPolicy,rulePin?:RuleAdmission,freshContext?:FreshContextPin,workflowStep?:WorkflowStepPin,skillRef?:SkillAdmission):Lease {
    if(skillRef&&!this.skills)throw Error('SKILL_ADMISSION_UNSUPPORTED');
    if(!Number.isSafeInteger(ttlMs)||ttlMs<1||ttlMs>3605000)throw new Error('INVALID_LEASE_TTL');
    for(const key of ['executionId','taskId','projectId','agentId','bindingId','accountId','providerId'] as const)
      if(!validId(context?.[key]))throw new Error('INVALID_EXECUTION_CONTEXT');
    const safePolicy=normalizeExecutionPolicy(policy===undefined?{trust:'untrusted',externalSandboxVerified:false}:policy);
    const safeCapabilities=normalizeCapabilities(capabilities),safeControls=controls===undefined?undefined:normalizeExecutionControls(controls);
    if(safeControls)requireExecutionControls(safeCapabilities,safeControls);
    return this.#transaction(()=>{
      if(this.#db.prepare('SELECT 1 FROM executions WHERE execution_id=?').get(context.executionId))throw new Error('EXECUTION_ID_ALREADY_USED');
      const task=this.#db.prepare('SELECT * FROM execution_tasks WHERE task_id=?').get(context.taskId) as Row|undefined;
      if(task && task['project_id']!==context.projectId)throw new Error('TASK_PROJECT_MISMATCH');
      if(task?.['active_execution_id']) {
        if(Number(task['expires_at'])>this.#clock())throw new Error('TASK_ALREADY_RUNNING');
        this.#db.prepare("UPDATE executions SET state='interrupted' WHERE execution_id=? AND state='running'").run(task['active_execution_id']);
      }
      const latest=this.#db.prepare('SELECT state FROM executions WHERE task_id=? ORDER BY rowid DESC LIMIT 1').get(context.taskId) as Row|undefined;
      // No scheduler/owner-resolution endpoint exists yet. Fail closed rather than
      // letting a fresh account/binding silently bypass a persisted quota pause.
      if(latest?.['state']==='paused_quota')throw new Error('TASK_PAUSED_QUOTA');
      if(this.actions.pending(context.taskId))throw new Error('ACTION_RECONCILIATION_REQUIRED');
      this.memory.validateRecoveryAdmission(context,inputHash,safeControls,safePolicy,safeCapabilities);
      const inputPin=this.memory.validateFreshAdmission(context,inputHash,freshContext);
      const managed=this.#db.prepare("SELECT value FROM studio_settings WHERE key='managed_bindings'").get();
      const identity=managed?this.registry.validateExecution(context,profile):undefined;
      const effective=this.rules.admit(context,rulePin);
      const workflow=this.workflows.validateStep(context,inputHash,safeControls,safePolicy,workflowStep,effective,inputPin,safeCapabilities);
      const skillPin=this.skills?.admit(context,identity,skillRef,workflow?this.workflows.step(context.executionId):undefined);
      if(effective&&safeCapabilities.ruleEnforcement!==true)throw new Error('RULE_ENFORCEMENT_UNSUPPORTED');
      const epoch=Number(task?.['epoch']??0)+1;
      this.#db.prepare(`INSERT INTO execution_tasks VALUES (?,?,?,?,?) ON CONFLICT(task_id) DO UPDATE SET
        epoch=excluded.epoch,active_execution_id=excluded.active_execution_id,expires_at=excluded.expires_at`)
        .run(context.taskId,context.projectId,epoch,context.executionId,this.#clock()+ttlMs);
      this.#db.prepare('INSERT INTO executions VALUES (?,?,?,?,?,?,?,?,?,0,NULL,?)').run(context.executionId,context.taskId,
        context.projectId,context.agentId,context.bindingId,context.accountId,context.providerId,'running',epoch,JSON.stringify(safeCapabilities));
      this.#db.prepare('INSERT INTO execution_policy VALUES (?,?)').run(context.executionId,JSON.stringify(safePolicy));
      if(workflow)this.#db.prepare('INSERT INTO workflow_step_admissions VALUES (?,?)').run(context.executionId,JSON.stringify(workflow));
      if(inputPin)this.#db.prepare('INSERT INTO execution_memory_inputs VALUES (?,?)').run(context.executionId,JSON.stringify(inputPin));
      if(safeControls)this.#db.prepare('INSERT INTO execution_controls VALUES (?,?)').run(context.executionId,JSON.stringify(safeControls));
      if(identity)this.#db.prepare('INSERT INTO studio_execution_identity VALUES (?,?,?,?,?)')
        .run(identity.executionId,identity.roleId,identity.roleRevision,identity.roleName,identity.agentName);
      if(effective){
        this.#db.prepare('INSERT INTO studio_task_workflows VALUES (?,?,?,?) ON CONFLICT(task_id) DO NOTHING').run(context.taskId,context.projectId,context.agentId,effective.context.workflowId);
        this.#db.prepare('INSERT INTO execution_rules VALUES (?,?)').run(context.executionId,JSON.stringify(effective));
      }
      if(skillPin)this.skills!.record(context.executionId,skillPin);
      return Object.freeze({executionId:context.executionId,taskId:context.taskId,epoch,...(effective?{rules:effective}:{}),...(workflow?{workflow}:{}),...(skillPin?{skills:skillPin}:{})});
    });
  }
  append(lease:Lease,event:AuditEvent,state:ExecutionState,retryAfterSeconds:number|null,evaluationText?:string):void {
    const clean=sanitizeAuditEvent(event);
    if(clean.executionId!==lease.executionId)throw new Error('EVENT_EXECUTION_MISMATCH');
    const expectedState=clean.type==='completed'?'completed':clean.type==='error'?
      clean.code==='RATE_LIMIT'?'paused_quota':clean.code==='AUTH_REQUIRED'?'paused_auth':clean.code==='CANCELLED'?'cancelled':'failed':'running';
    if(state!==expectedState || retryAfterSeconds!==(clean.type==='error'&&clean.code==='RATE_LIMIT'?clean.retryAfterSeconds??null:null))
      throw new Error('EVENT_STATE_MISMATCH');
    this.#transaction(()=>{
      const task=this.#db.prepare('SELECT * FROM execution_tasks WHERE task_id=?').get(lease.taskId) as Row|undefined;
      const execution=this.#db.prepare('SELECT * FROM executions WHERE execution_id=?').get(lease.executionId) as Row|undefined;
      if(!task||!execution||task['epoch']!==lease.epoch||execution['epoch']!==lease.epoch||execution['task_id']!==lease.taskId)
        throw new Error('STALE_EXECUTION_LEASE');
      const payload=JSON.stringify(clean),existing=this.#db.prepare('SELECT payload_json FROM execution_events WHERE execution_id=? AND sequence=?')
        .get(lease.executionId,clean.sequence) as Row|undefined;
      if(existing){if(existing['payload_json']!==payload)throw new Error('EVENT_IDEMPOTENCY_CONFLICT');return;}
      if(execution['state']!=='running'||task['active_execution_id']!==lease.executionId||Number(task['expires_at'])<=this.#clock())
        throw new Error('STALE_EXECUTION_LEASE');
      if(clean.sequence!==Number(execution['last_sequence'])+1)throw new Error('EVENT_SEQUENCE_MISMATCH');
      const eventId=createHash('sha256').update(lease.executionId+':'+clean.sequence).digest('hex');
      this.#db.prepare('INSERT INTO execution_events VALUES (?,?,?,?)').run(lease.executionId,clean.sequence,eventId,payload);
      this.#db.prepare('UPDATE executions SET state=?,last_sequence=?,retry_after=? WHERE execution_id=?')
        .run(state,clean.sequence,retryAfterSeconds,lease.executionId);
      this.evaluations?.observe(clean,state,evaluationText);
      if(state!=='running')this.#db.prepare('UPDATE execution_tasks SET active_execution_id=NULL,expires_at=0 WHERE task_id=?').run(lease.taskId);
    });
  }
  policy(executionId:string):ExecutionPolicy {
    if(!validId(executionId)||!this.get(executionId))throw new Error('EXECUTION_NOT_FOUND');
    const row=this.#db.prepare('SELECT policy_json FROM execution_policy WHERE execution_id=?').get(executionId) as Row|undefined;
    return normalizeExecutionPolicy(row?JSON.parse(String(row['policy_json'])):{trust:'untrusted',externalSandboxVerified:false});
  }
  controls(executionId:string):ExecutionControls|undefined {
    if(!validId(executionId))throw new Error('INVALID_EXECUTION_ID');
    const row=this.#db.prepare('SELECT controls_json FROM execution_controls WHERE execution_id=?').get(executionId) as Row|undefined;
    return row?normalizeExecutionControls(JSON.parse(String(row['controls_json']))):undefined;
  }
  get(executionId:string):ExecutionRecord|undefined {
    const row=this.#db.prepare('SELECT * FROM executions WHERE execution_id=?').get(executionId) as Row|undefined;
    if(!row)return undefined;
    const capabilities=normalizeCapabilities(JSON.parse(String(row['capabilities_json'])));
    return Object.freeze({executionId:String(row['execution_id']),taskId:String(row['task_id']),projectId:String(row['project_id']),
      agentId:String(row['agent_id']),bindingId:String(row['binding_id']),accountId:String(row['account_id']),providerId:String(row['provider_id']),
      state:row['state'] as ExecutionState,epoch:Number(row['epoch']),lastSequence:Number(row['last_sequence']),
      retryAfterSeconds:row['retry_after']===null?null:Number(row['retry_after']),capabilities});
  }
  events(executionId:string):readonly AuditEvent[]{
    const rows=this.#db.prepare('SELECT payload_json FROM execution_events WHERE execution_id=? ORDER BY sequence').all(executionId) as Row[];
    return Object.freeze(rows.map(row=>Object.freeze(JSON.parse(String(row['payload_json'])) as AuditEvent)));
  }
  recoverInterrupted():number {
    return this.#transaction(()=>{
      const tasks=this.#db.prepare('SELECT task_id,active_execution_id FROM execution_tasks WHERE active_execution_id IS NOT NULL AND expires_at<=?').all(this.#clock()) as Row[];
      for(const task of tasks){
        this.#db.prepare("UPDATE executions SET state='interrupted' WHERE execution_id=? AND state='running'").run(task['active_execution_id']!);
        this.#db.prepare('UPDATE execution_tasks SET epoch=epoch+1,active_execution_id=NULL,expires_at=0 WHERE task_id=?').run(task['task_id']!);
      }
      return tasks.length;
    });
  }
}

export {sourcePath} from './source-bundles.js';
