import {randomUUID} from 'node:crypto';
import {hash,scope,normalizeContext,contextHash,strictKeys} from '@agent-studio/memory-engine';
import type {MemoryScope,ContextContent,ContextVersion} from '@agent-studio/memory-engine';
import type {DatabaseSync} from 'node:sqlite';
import {createRuleVersion,verifyRuleVersion,resolveRules,normalizeRuleAdmission} from '@agent-studio/rule-engine';
import type {RuleInput,RuleVersion,RuleAdmission,EffectiveRules} from '@agent-studio/rule-engine';
import {validId} from '@agent-studio/provider-sdk';
import type {ExecutionContext} from '@agent-studio/agent-core';
export type RuleDraftInput=Omit<RuleInput,'approvalRef'>;
export interface RuleDraft {readonly id:string;readonly draftHash:string;readonly expectedVersion:number;readonly body:RuleDraftInput}
type Row=Record<string,string|number|null>;
export class RuleRepository {
 readonly #db:DatabaseSync;readonly #tx:<T>(fn:()=>T)=>T;
 constructor(db:DatabaseSync,tx:<T>(fn:()=>T)=>T){this.#db=db;this.#tx=tx;}
 required():boolean{return !!this.#db.prepare("SELECT value FROM studio_settings WHERE key='rules_required'").get();}
 get(id:string,version:number):RuleVersion|undefined{
  if(!validId(id)||!Number.isSafeInteger(version)||version<1)throw new Error('INVALID_RULE_REFERENCE');
  const row=this.#db.prepare('SELECT hash,body_json FROM studio_rule_versions WHERE rule_id=? AND version=?').get(id,version) as Row|undefined;
  if(!row)return undefined;const result=verifyRuleVersion(JSON.parse(String(row['body_json'])));if(result.hash!==row['hash'])throw new Error('RULE_VERSION_CORRUPT');return result;
 }
 publish(input:RuleInput,expectedVersion:number):RuleVersion{
  const rule=createRuleVersion(input);if(!Number.isSafeInteger(expectedVersion)||expectedVersion<0||rule.version!==expectedVersion+1)throw new Error('RULE_REVISION_CONFLICT');
  return this.#tx(()=>this.#publish(rule,expectedVersion));
 }
 #publish(rule:RuleVersion,expectedVersion:number):RuleVersion {
   if(!Number.isSafeInteger(expectedVersion)||expectedVersion<0||rule.version!==expectedVersion+1)throw new Error('RULE_REVISION_CONFLICT');
   if(this.#db.prepare('SELECT 1 FROM studio_rule_archives WHERE rule_id=?').get(rule.id))throw new Error('RULE_ARCHIVED');
   if(!this.#db.prepare("SELECT value FROM studio_settings WHERE key='managed_bindings'").get())throw new Error('MANAGED_RULES_REQUIRED');
   const latest=this.#db.prepare('SELECT version FROM studio_rule_versions WHERE rule_id=? ORDER BY version DESC LIMIT 1').get(rule.id) as Row|undefined;
   if(Number(latest?.['version']??0)!==expectedVersion)throw new Error('RULE_REVISION_CONFLICT');
   if(latest){const old=this.get(rule.id,expectedVersion)!;
    if(JSON.stringify(old.scope)!==JSON.stringify(rule.scope)||old.kind!==rule.kind||old.key!==rule.key)throw new Error('RULE_IDENTITY_CHANGED');
    if(old.mandatory&&(!rule.mandatory||old.kind==='permission'&&old.value==='deny'&&rule.value!=='deny'))throw new Error('MANDATORY_RULE_WEAKENED');
   }
   if(rule.scope.type==='role'&&!this.#db.prepare('SELECT 1 FROM studio_roles WHERE id=? AND archived=0').get(rule.scope.id))throw new Error('RULE_ROLE_UNAVAILABLE');
   this.#db.prepare('INSERT INTO studio_rule_versions VALUES (?,?,?,?)').run(rule.id,rule.version,rule.hash,JSON.stringify(rule));
   this.#db.prepare("INSERT INTO studio_settings VALUES ('rules_required',1) ON CONFLICT(key) DO NOTHING").run();return rule;
 }
 createDraft(input:RuleDraftInput,expectedVersion:number):RuleDraft {
  strictKeys(input,['id','version','scope','kind','key','value','mandatory']);
  const candidate=createRuleVersion({...input,approvalRef:'pending-approval'}),{hash:ignored,approvalRef:pending,...body}=candidate;void ignored;void pending;
  if(!Number.isSafeInteger(expectedVersion)||expectedVersion<0||body.version!==expectedVersion+1)throw new Error('RULE_REVISION_CONFLICT');
  return this.#tx(()=>{
   if(!this.#db.prepare("SELECT value FROM studio_settings WHERE key='managed_bindings'").get())throw new Error('MANAGED_RULES_REQUIRED');
   if(this.#db.prepare('SELECT 1 FROM studio_rule_archives WHERE rule_id=?').get(body.id))throw new Error('RULE_ARCHIVED');
   const latest=this.#db.prepare('SELECT MAX(version) AS version FROM studio_rule_versions WHERE rule_id=?').get(body.id) as Row;
   if(Number(latest['version']??0)!==expectedVersion)throw new Error('RULE_REVISION_CONFLICT');
   const id=randomUUID(),draftHash=hash(JSON.stringify({expectedVersion,body}));this.#db.prepare('INSERT INTO studio_rule_drafts VALUES (?,?,?,?,?,?)').run(id,body.id,body.version,expectedVersion,draftHash,JSON.stringify(body));return Object.freeze({id,draftHash,expectedVersion,body:Object.freeze(body)});
  });
 }
 draft(id:string):RuleDraft {
  if(!validId(id))throw new Error('INVALID_DRAFT_REFERENCE');const row=this.#db.prepare('SELECT * FROM studio_rule_drafts WHERE id=?').get(id) as Row|undefined;if(!row)throw new Error('RULE_DRAFT_NOT_FOUND');
  const parsed=JSON.parse(String(row['body_json'])) as RuleDraftInput;strictKeys(parsed,['id','version','scope','kind','key','value','mandatory']);const {hash:ignored,approvalRef:pending,...body}=createRuleVersion({...parsed,approvalRef:'pending-approval'});void ignored;void pending;
  const expectedVersion=Number(row['expected_version']),draftHash=hash(JSON.stringify({expectedVersion,body}));
  if(draftHash!==row['draft_hash']||body.id!==row['rule_id']||body.version!==row['version']||body.version!==expectedVersion+1)throw new Error('RULE_DRAFT_CORRUPT');return Object.freeze({id,draftHash,expectedVersion,body:Object.freeze(body)});
 }
 #pendingDraft(id:string,expectedHash:string):RuleDraft {
  const draft=this.draft(id);if(draft.draftHash!==expectedHash)throw new Error('RULE_DRAFT_HASH_MISMATCH');
  if(this.#db.prepare('SELECT 1 FROM studio_rule_draft_decisions WHERE draft_id=?').get(id))throw new Error('RULE_DRAFT_DECIDED');return draft;
 }
 approveDraft(id:string,expectedHash:string,approvalRef:string):RuleVersion {
  if(!validId(approvalRef))throw new Error('INVALID_RULE_APPROVAL');return this.#tx(()=>{
   const draft=this.#pendingDraft(id,expectedHash),rule=this.#publish(createRuleVersion({...draft.body,approvalRef}),draft.expectedVersion);
   this.#db.prepare('INSERT INTO studio_rule_draft_decisions VALUES (?,?,?,?,?)').run(id,draft.draftHash,'approve',approvalRef,rule.hash);return rule;
  });
 }
 discardDraft(id:string,expectedHash:string,approvalRef:string):void {
  if(!validId(approvalRef))throw new Error('INVALID_RULE_APPROVAL');this.#tx(()=>{const draft=this.#pendingDraft(id,expectedHash);this.#db.prepare('INSERT INTO studio_rule_draft_decisions VALUES (?,?,?,?,NULL)').run(id,draft.draftHash,'discard',approvalRef);});
 }
 archive(id:string,expectedVersion:number,approvalRef:string):void {
  if(!validId(id)||!validId(approvalRef)||!Number.isSafeInteger(expectedVersion)||expectedVersion<1)throw new Error('INVALID_RULE_ARCHIVE');
  this.#tx(()=>{
   const latest=this.#db.prepare('SELECT MAX(version) AS version FROM studio_rule_versions WHERE rule_id=?').get(id) as Row;
   if(latest['version']!==expectedVersion)throw new Error('RULE_REVISION_CONFLICT');const rule=this.get(id,expectedVersion)!;
   if(rule.mandatory)throw new Error('MANDATORY_RULE_ARCHIVE_FORBIDDEN');
   if(this.#db.prepare('SELECT 1 FROM studio_rule_archives WHERE rule_id=?').get(id))throw new Error('RULE_ARCHIVED');
   this.#db.prepare('INSERT INTO studio_rule_archives VALUES (?,?,?)').run(id,expectedVersion,approvalRef);
  });
 }
 preview(input:{projectId:string;agentId:string;taskId:string;workflowId:string}):EffectiveRules {
  if(!input||Object.keys(input).some(k=>!['projectId','agentId','taskId','workflowId'].includes(k))||![input.projectId,input.agentId,input.taskId,input.workflowId].every(validId))throw new Error('INVALID_RULE_SELECTION');
  const role=this.#db.prepare('SELECT a.role_id FROM studio_agents a JOIN studio_roles r ON r.id=a.role_id WHERE a.id=? AND a.archived=0 AND r.archived=0').get(input.agentId) as Row|undefined;if(!role)throw new Error('RULE_AGENT_UNAVAILABLE');
  const task=this.#db.prepare('SELECT project_id FROM execution_tasks WHERE task_id=?').get(input.taskId) as Row|undefined;if(task&&task['project_id']!==input.projectId)throw new Error('RULE_TASK_SCOPE_MISMATCH');
  const selected=this.#db.prepare('SELECT * FROM studio_task_workflows WHERE task_id=?').get(input.taskId) as Row|undefined;
  if(selected&&(selected['project_id']!==input.projectId||selected['agent_id']!==input.agentId||selected['workflow_id']!==input.workflowId))throw new Error('RULE_WORKFLOW_MISMATCH');
  const memory=this.#db.prepare('SELECT content_json FROM memory_contexts WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY revision DESC LIMIT 1').get(input.projectId,input.agentId,input.taskId) as Row|undefined;
  if(memory&&JSON.parse(String(memory['content_json'])).workflowVersion!==input.workflowId)throw new Error('RULE_WORKFLOW_MISMATCH');
  const rows=this.#db.prepare('SELECT v.hash,v.body_json FROM studio_rule_versions v WHERE NOT EXISTS(SELECT 1 FROM studio_rule_archives a WHERE a.rule_id=v.rule_id) AND v.version=(SELECT MAX(x.version) FROM studio_rule_versions x WHERE x.rule_id=v.rule_id) ORDER BY v.rule_id').all() as Row[];
  return resolveRules(rows.map(row=>{const result=verifyRuleVersion(JSON.parse(String(row['body_json'])));if(result.hash!==row['hash'])throw new Error('RULE_VERSION_CORRUPT');return result;}),{projectId:input.projectId,taskId:input.taskId,roleId:String(role['role_id']),workflowId:input.workflowId});
 }
 admit(context:ExecutionContext,pin?:RuleAdmission):EffectiveRules|undefined {
  if(!pin){if(this.required())throw new Error('RULE_PIN_REQUIRED');return undefined;}
  const safe=normalizeRuleAdmission(pin),effective=this.preview({projectId:context.projectId,agentId:context.agentId,taskId:context.taskId,workflowId:safe.workflowId});
  if(effective.hash!==safe.effectiveHash)throw new Error('RULE_PIN_STALE');
  const memory=this.#db.prepare('SELECT content_json FROM memory_contexts WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY revision DESC LIMIT 1').get(context.projectId,context.agentId,context.taskId) as Row|undefined;
  if(memory&&JSON.stringify(JSON.parse(String(memory['content_json'])).ruleVersionHashes)!==JSON.stringify(effective.ruleVersionHashes))throw new Error('RULE_CONTEXT_MISMATCH');
  return effective;
 }
 #migrationState(source:MemoryScope){
  if(!this.required())throw new Error('RULE_MIGRATION_RULES_REQUIRED');
  const s=scope(source),row=this.#db.prepare('SELECT * FROM memory_contexts WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY revision DESC LIMIT 1').get(s.projectId,s.agentId,s.taskId) as Row|undefined;
  if(!row)throw new Error('RULE_MIGRATION_CONTEXT_REQUIRED');const content=normalizeContext(JSON.parse(String(row['content_json'])) as ContextContent),revision=Number(row['revision']);
  if(contextHash(s,revision,content)!==row['hash'])throw new Error('RULE_MIGRATION_CONTEXT_CORRUPT');
  const agent=this.#db.prepare('SELECT * FROM studio_agents WHERE id=?').get(s.agentId) as Row|undefined;
  const role=agent?this.#db.prepare('SELECT * FROM studio_roles WHERE id=?').get(agent['role_id']!)??null:null;
  const task=this.#db.prepare('SELECT * FROM execution_tasks WHERE task_id=?').get(s.taskId) as Row|undefined;
  const latest=this.#db.prepare('SELECT * FROM executions WHERE task_id=? ORDER BY rowid DESC LIMIT 1').get(s.taskId) as Row|undefined;
  if(task&&task['project_id']!==s.projectId||latest&&latest['agent_id']!==s.agentId)throw new Error('RULE_MIGRATION_SCOPE_MISMATCH');
  if(latest&&['running','paused_quota','paused_auth'].includes(String(latest['state'])))throw new Error('RULE_MIGRATION_TASK_NOT_QUIESCENT');
  const effective=this.preview({...s,workflowId:content.workflowVersion});
  if(JSON.stringify(content.ruleVersionHashes)===JSON.stringify(effective.ruleVersionHashes))throw new Error('RULE_MIGRATION_NOT_NEEDED');
  const checkpoint=this.#db.prepare('SELECT * FROM memory_checkpoints WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY rowid DESC LIMIT 1').get(s.projectId,s.agentId,s.taskId)??null;
  const claims=this.#db.prepare('SELECT r.* FROM memory_recovery_claims r JOIN memory_checkpoints c ON c.id=r.checkpoint_id WHERE c.project_id=? AND c.agent_id=? AND c.task_id=? ORDER BY r.execution_id').all(s.projectId,s.agentId,s.taskId);
  const proofs=this.#db.prepare('SELECT p.* FROM memory_recovery_admission p JOIN memory_recovery_claims r ON r.execution_id=p.execution_id JOIN memory_checkpoints c ON c.id=r.checkpoint_id WHERE c.project_id=? AND c.agent_id=? AND c.task_id=? ORDER BY p.execution_id').all(s.projectId,s.agentId,s.taskId);
  const barrier=this.#db.prepare('SELECT * FROM memory_adoption_barriers WHERE project_id=? AND agent_id=? AND task_id=?').get(s.projectId,s.agentId,s.taskId)??null;
  const minimumEpoch=Number(task?.['epoch']??0)+1;
  return {scope:s,content,revision,effective,minimumEpoch,planHash:hash(JSON.stringify({scope:s,currentHash:row['hash'],agent,role,task:task??null,latest:latest??null,checkpoint,claims,proofs,barrier,effectiveHash:effective.hash,minimumEpoch}))};
 }
 planContextMigration(source:MemoryScope):Readonly<{hash:string;nextRevision:number;minimumEpoch:number;targetPin:RuleAdmission;requiresFreshExecution:true}>{
  const p=this.#migrationState(source);return Object.freeze({hash:p.planHash,nextRevision:p.revision+1,minimumEpoch:p.minimumEpoch,targetPin:Object.freeze({workflowId:p.effective.context.workflowId,effectiveHash:p.effective.hash}),requiresFreshExecution:true});
 }
 migrateContext(source:MemoryScope,planHash:string,receipt:{approvalRef:string;supervisorRef:string;sideEffectsRef:string}):Readonly<{id:string;context:ContextVersion;requiresFreshExecution:true}>{
  const s=scope(source);strictKeys(receipt,['approvalRef','supervisorRef','sideEffectsRef']);const approval=Object.freeze({...receipt});
  if(![approval.approvalRef,approval.supervisorRef,approval.sideEffectsRef].every(validId)||!/^[a-f0-9]{64}$/.test(planHash))throw new Error('INVALID_RULE_MIGRATION_RECEIPT');
  return this.#tx(()=>{
   const p=this.#migrationState(s);if(p.planHash!==planHash)throw new Error('RULE_MIGRATION_PLAN_CHANGED');
   const content=normalizeContext({...p.content,ruleVersionHashes:p.effective.ruleVersionHashes}),revision=p.revision+1,digest=contextHash(s,revision,content),id=randomUUID();
   this.#db.prepare('INSERT INTO memory_contexts VALUES (?,?,?,?,?,?)').run(s.projectId,s.agentId,s.taskId,revision,digest,JSON.stringify(content));
   this.#db.prepare('INSERT INTO studio_rule_migrations VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(id,s.projectId,s.agentId,s.taskId,planHash,contextHash(s,p.revision,p.content),digest,p.effective.hash,approval.approvalRef,approval.supervisorRef,approval.sideEffectsRef,p.minimumEpoch);
   this.#db.prepare('INSERT INTO memory_adoption_barriers VALUES (?,?,?,?) ON CONFLICT(project_id,agent_id,task_id) DO UPDATE SET minimum_epoch=MAX(minimum_epoch,excluded.minimum_epoch)').run(s.projectId,s.agentId,s.taskId,p.minimumEpoch);
   return Object.freeze({id,context:Object.freeze({...s,revision,hash:digest,content}),requiresFreshExecution:true as const});
  });
 }
 execution(executionId:string):EffectiveRules|undefined {
  if(!validId(executionId))throw new Error('INVALID_EXECUTION_ID');const row=this.#db.prepare('SELECT effective_json FROM execution_rules WHERE execution_id=?').get(executionId) as Row|undefined;
  if(!row)return undefined;const stored=JSON.parse(String(row['effective_json'])) as EffectiveRules,effective=resolveRules(stored.versions,stored.context);
  if(JSON.stringify(stored)!==JSON.stringify(effective))throw new Error('RULE_EXECUTION_CORRUPT');return effective;
 }
}
