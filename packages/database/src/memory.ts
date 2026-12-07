import type {ActionRepository} from './actions.js';
import type {RuleRepository} from './rules.js';
import type {RuleAdmission} from '@agent-studio/rule-engine';
import {normalizeFreshContextPin,normalizeExecutionPolicy,requireExecutionPolicy} from '@agent-studio/provider-sdk';
import type {FreshContextPin,PreparedExecutionInput} from '@agent-studio/provider-sdk';
import type {ExecutionPolicy,Capabilities,ExecutionControls} from '@agent-studio/provider-sdk';
import type {ExecutionContext} from '@agent-studio/agent-core';
import type {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {buildContext,scope,strictKeys,normalizeContext,contextHash,validKey,hash,normalizeRecoveryProof} from '@agent-studio/memory-engine';
import type {MemoryScope,ContextContent,ContextVersion,RecoveryAdmissionProof} from '@agent-studio/memory-engine';
export interface CheckpointIndex extends MemoryScope {readonly id:string;readonly executionId:string;readonly sequence:number;readonly digest:string;readonly contextRevision:number;readonly contextHash:string}
type Row=Record<string,string|number|null>;
/** Package-internal composition helper; never exported from the public package entry. */
export function putContextInTransaction(db:DatabaseSync,repository:MemoryRepository,source:MemoryScope,expectedRevision:number,content:ContextContent):ContextVersion{
 if(!db.isTransaction)throw Error('MEMORY_TRANSACTION_REQUIRED');const s=scope(source),clean=normalizeContext(content);
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw Error('INVALID_CONTEXT_REVISION');
 if(!db.prepare('SELECT 1 FROM studio_agents WHERE id=? AND archived=0').get(s.agentId))throw Error('MEMORY_AGENT_NOT_FOUND');
 const task=db.prepare('SELECT project_id FROM execution_tasks WHERE task_id=?').get(s.taskId) as Row|undefined;
 if(task&&task['project_id']!==s.projectId)throw Error('MEMORY_PROJECT_MISMATCH');
 const latest=repository.latest(s);if((latest?.revision??0)!==expectedRevision)throw Error('CONTEXT_REVISION_CONFLICT');
 const revision=expectedRevision+1,digest=contextHash(s,revision,clean);
 db.prepare('INSERT INTO memory_contexts VALUES (?,?,?,?,?,?)').run(s.projectId,s.agentId,s.taskId,revision,digest,JSON.stringify(clean));
 return repository.get(s,revision)!;
}
export class MemoryRepository {
  #publishing=false;readonly #db:DatabaseSync;readonly #tx:<T>(fn:()=>T)=>T;
  readonly #rules:RuleRepository;
  constructor(db:DatabaseSync,tx:<T>(fn:()=>T)=>T,rules:RuleRepository,private readonly actions:ActionRepository){this.#db=db;this.#tx=tx;this.#rules=rules;}
  withPublication<T>(fn:()=>T):T{
    if(this.#publishing)throw new Error('CHECKPOINT_PUBLICATION_REENTRANT');
    return this.#tx(()=>{this.#publishing=true;try{return fn();}finally{this.#publishing=false;}});
  }
  /** Trusted preparation: full immutable context plus request-as-data; metadata only in DB. */
  prepareFresh(source:MemoryScope&{readonly executionId:string},request:string,maxBytes=262144):PreparedExecutionInput{
    const s=scope(source);if(!validKey(source.executionId)||typeof request!=='string'||!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>262144)throw new Error('INVALID_FRESH_CONTEXT_INPUT');
    return this.#tx(()=>{
      const version=this.latest(s);if(!version)throw new Error('FRESH_CONTEXT_NOT_FOUND');
      const context=JSON.parse(buildContext(version,maxBytes).text) as unknown;
      const input=JSON.stringify({schemaVersion:1,kind:'fresh-context',executionId:source.executionId,context,request});
      if(Buffer.byteLength(input)>maxBytes)throw new Error('MANDATORY_CONTEXT_BUDGET_EXCEEDED');
      const pin=normalizeFreshContextPin({revision:version.revision,contextHash:version.hash,inputHash:hash(input)});
      this.#db.prepare('INSERT INTO memory_input_preparations VALUES (?,?,?,?,?,?,?) ON CONFLICT(input_hash) DO NOTHING').run(pin.inputHash,source.executionId,s.projectId,s.agentId,s.taskId,pin.revision,pin.contextHash);
      return Object.freeze({input,freshContext:pin});
    });
  }
  validateFreshAdmission(context:ExecutionContext,inputHash?:string,source?:FreshContextPin):FreshContextPin|undefined{
    const s=scope(context),version=this.latest(s);
    // Full recovery proof already binds exact input/context and is checked separately.
    if(this.recoveryAdmission(context.executionId)){if(source)throw new Error('FRESH_CONTEXT_RECOVERY_CONFLICT');return undefined;}
    if(!version){if(source)throw new Error('FRESH_CONTEXT_NOT_FOUND');return undefined;}
    if(!source)throw new Error('FRESH_CONTEXT_PIN_REQUIRED');const pin=normalizeFreshContextPin(source);
    if(pin.revision!==version.revision||pin.contextHash!==version.hash)throw new Error('FRESH_CONTEXT_CHANGED');
    if(inputHash!==pin.inputHash)throw new Error('FRESH_CONTEXT_INPUT_MISMATCH');
    const row=this.#db.prepare('SELECT * FROM memory_input_preparations WHERE input_hash=?').get(pin.inputHash) as Row|undefined;
    if(!row||row['execution_id']!==context.executionId||row['project_id']!==s.projectId||row['agent_id']!==s.agentId||row['task_id']!==s.taskId||row['context_revision']!==pin.revision||row['context_hash']!==pin.contextHash)throw new Error('FRESH_CONTEXT_NOT_PREPARED');
    return pin;
  }
  inputPin(executionId:string):FreshContextPin|undefined{
    if(!validKey(executionId))throw new Error('INVALID_EXECUTION_ID');const row=this.#db.prepare('SELECT proof_json FROM execution_memory_inputs WHERE execution_id=?').get(executionId) as Row|undefined;
    return row?normalizeFreshContextPin(JSON.parse(String(row['proof_json']))):undefined;
  }
  validateRecoveryAdmission(context:ExecutionContext,inputHash?:string,controls?:ExecutionControls,policy?:ExecutionPolicy,capabilities?:Capabilities):void{
    if(this.actions.pending(context.taskId))throw new Error('ACTION_RECONCILIATION_REQUIRED');
    const row=this.#db.prepare('SELECT c.*,r.source_execution_id FROM memory_recovery_claims r JOIN memory_checkpoints c ON c.id=r.checkpoint_id WHERE r.execution_id=?').get(context.executionId) as Row|undefined;
    if(!row)return;const index=this.#index(row),latestRun=this.#db.prepare('SELECT execution_id,state FROM executions WHERE task_id=? ORDER BY rowid DESC LIMIT 1').get(index.taskId) as Row|undefined;
    if(context.projectId!==index.projectId||context.agentId!==index.agentId||context.taskId!==index.taskId||
      this.latest(index)?.hash!==index.contextHash||this.latestCheckpoint(index)?.id!==index.id||latestRun?.['execution_id']!==row['source_execution_id']||!['cancelled','failed','interrupted'].includes(String(latestRun?.['state'])))throw new Error('RECOVERY_CONTEXT_CHANGED_AT_ADMISSION');
    this.#assertRecoveryRuleSource(index,String(row['source_execution_id']));
    const proof=this.recoveryAdmission(context.executionId);
    if(proof&&(proof.bindingId!==context.bindingId||proof.accountId!==context.accountId||proof.providerId!==context.providerId||proof.contextHash!==index.contextHash||proof.inputHash!==inputHash))throw new Error('RECOVERY_PROOF_CHANGED_AT_ADMISSION');
    if(proof&&(!controls||controls.modelId!==proof.modelId||controls.configurationRef!==proof.counterRef||controls.maxOutputTokens!==proof.maxOutputTokens||controls.tools!=='allowed'))throw new Error('RECOVERY_CONTROLS_CHANGED_AT_ADMISSION');
    const source=this.recoverySource(index),incoming=normalizeExecutionPolicy(policy??{trust:'untrusted',externalSandboxVerified:false});
    if(incoming.trust!==source.policy.trust)throw new Error('RECOVERY_TRUST_CHANGED_AT_ADMISSION');
    if(incoming.trust==='untrusted'){if(!capabilities)throw new Error('SANDBOX_REQUIRED');requireExecutionPolicy(capabilities,incoming);}
  }
  #assertRecoveryRuleSource(index:CheckpointIndex,sourceExecutionId:string):void {
    if(this.#rules.required()&&(!this.#rules.execution(index.executionId)||!this.#rules.execution(sourceExecutionId)))throw new Error('RECOVERY_SOURCE_RULE_PIN_REQUIRED');
  }
  recoverySource(source:MemoryScope):Readonly<{executionId:string;policy:ExecutionPolicy}> {
    const s=scope(source);if(this.actions.pending(s.taskId))throw new Error('ACTION_RECONCILIATION_REQUIRED');const row=this.#db.prepare('SELECT execution_id,project_id,agent_id,state FROM executions WHERE task_id=? ORDER BY rowid DESC LIMIT 1').get(s.taskId) as Row|undefined;
    if(!row||row['project_id']!==s.projectId||row['agent_id']!==s.agentId||!['cancelled','failed','interrupted'].includes(String(row['state'])))throw new Error('RECOVERY_SOURCE_NOT_INTERRUPTED');
    const saved=this.#db.prepare('SELECT policy_json FROM execution_policy WHERE execution_id=?').get(row['execution_id']!) as Row|undefined;
    return Object.freeze({executionId:String(row['execution_id']),policy:normalizeExecutionPolicy(saved?JSON.parse(String(saved['policy_json'])):{trust:'untrusted',externalSandboxVerified:false})});
  }
  put(source:MemoryScope,expectedRevision:number,content:ContextContent):ContextVersion{
    const s=scope(source),clean=normalizeContext(content);
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw new Error('INVALID_CONTEXT_REVISION');
    return this.#tx(()=>putContextInTransaction(this.#db,this,s,expectedRevision,clean));
  }
  get(source:MemoryScope,revision:number):ContextVersion|undefined{
    const s=scope(source);if(!Number.isSafeInteger(revision)||revision<1)throw new Error('INVALID_CONTEXT_REVISION');
    const row=this.#db.prepare('SELECT * FROM memory_contexts WHERE project_id=? AND agent_id=? AND task_id=? AND revision=?').get(s.projectId,s.agentId,s.taskId,revision) as Row|undefined;
    if(!row)return undefined;const content=normalizeContext(JSON.parse(String(row['content_json'])) as ContextContent),digest=contextHash(s,revision,content);
    if(digest!==row['hash'])throw new Error('CONTEXT_CHECKSUM_MISMATCH');return Object.freeze({...s,revision,hash:digest,content});
  }
  latest(source:MemoryScope):ContextVersion|undefined{
    const s=scope(source),row=this.#db.prepare('SELECT revision FROM memory_contexts WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY revision DESC LIMIT 1').get(s.projectId,s.agentId,s.taskId) as Row|undefined;
    return row?this.get(s,Number(row['revision'])):undefined;
  }
  #index(row:Row):CheckpointIndex{return Object.freeze({id:String(row['id']),projectId:String(row['project_id']),agentId:String(row['agent_id']),taskId:String(row['task_id']),executionId:String(row['execution_id']),sequence:Number(row['sequence']),digest:String(row['digest']),contextRevision:Number(row['context_revision']),contextHash:String(row['context_hash'])});}
  publish(source:MemoryScope,executionId:string,sequence:number,revision:number,digest:string):CheckpointIndex{
    const s=scope(source);if(!validKey(executionId)||!Number.isSafeInteger(sequence)||sequence<1||!/^[a-f0-9]{64}$/.test(digest))throw new Error('INVALID_CHECKPOINT');
    const publish=()=>{
      const context=this.latest(s);if(!context||context.revision!==revision)throw new Error('CHECKPOINT_CONTEXT_CHANGED');
      const execution=this.#db.prepare('SELECT * FROM executions WHERE execution_id=?').get(executionId) as Row|undefined;
      if(!execution||execution['project_id']!==s.projectId||execution['agent_id']!==s.agentId||execution['task_id']!==s.taskId||execution['last_sequence']!==sequence||execution['state']==='running'||execution['state']==='interrupted')throw new Error('CHECKPOINT_EXECUTION_NOT_STABLE');
      const barrier=this.#db.prepare('SELECT minimum_epoch FROM memory_adoption_barriers WHERE project_id=? AND agent_id=? AND task_id=?').get(s.projectId,s.agentId,s.taskId) as Row|undefined;
      if(barrier&&Number(execution['epoch'])<Number(barrier['minimum_epoch']))throw new Error('CHECKPOINT_PREADOPTION_EXECUTION');
      // An older task execution must not publish after another execution began.
      const task=this.#db.prepare('SELECT epoch FROM execution_tasks WHERE task_id=?').get(s.taskId) as Row;
      if(task['epoch']!==execution['epoch'])throw new Error('STALE_CHECKPOINT_WRITER');
      const old=this.#db.prepare('SELECT * FROM memory_checkpoints WHERE execution_id=? AND sequence=?').get(executionId,sequence) as Row|undefined;
      if(old){if(old['digest']!==digest)throw new Error('CHECKPOINT_SEQUENCE_CONFLICT');return this.#index(old);}
      const id=randomUUID();this.#db.prepare('INSERT INTO memory_checkpoints VALUES (?,?,?,?,?,?,?,?,?)').run(id,s.projectId,s.agentId,s.taskId,executionId,sequence,digest,revision,context.hash);
      return this.#index(this.#db.prepare('SELECT * FROM memory_checkpoints WHERE id=?').get(id) as Row);
    };return this.#publishing?publish():this.#tx(publish);
  }
  latestCheckpoint(source:MemoryScope):CheckpointIndex|undefined{
    const s=scope(source),row=this.#db.prepare('SELECT * FROM memory_checkpoints WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY rowid DESC LIMIT 1').get(s.projectId,s.agentId,s.taskId) as Row|undefined;
    return row?this.#index(row):undefined;
  }
  checkpointHistory(source:MemoryScope):readonly CheckpointIndex[]{
    const s=scope(source);return Object.freeze((this.#db.prepare('SELECT * FROM memory_checkpoints WHERE project_id=? AND agent_id=? AND task_id=? ORDER BY rowid DESC').all(s.projectId,s.agentId,s.taskId) as Row[]).map(row=>this.#index(row)));
  }
  retentionPlan(source:MemoryScope,keepLast:number):Readonly<{scope:MemoryScope;keepLast:number;protectedIds:readonly string[];archiveIds:readonly string[];hash:string}>{
    const s=scope(source);if(!Number.isSafeInteger(keepLast)||keepLast<1||keepLast>10000)throw new Error('INVALID_RETENTION_POLICY');
    const history=this.checkpointHistory(s),protectedIds:string[]=[],archiveIds:string[]=[];
    for(const [i,index] of history.entries()){
      if(i<keepLast||this.#db.prepare('SELECT 1 FROM memory_recovery_claims WHERE checkpoint_id=?').get(index.id))protectedIds.push(index.id);
      else if(!this.#db.prepare('SELECT 1 FROM memory_checkpoint_archive WHERE checkpoint_id=?').get(index.id))archiveIds.push(index.id);
    }
    const body={scope:s,keepLast,protectedIds:Object.freeze(protectedIds),archiveIds:Object.freeze(archiveIds)};
    return Object.freeze({...body,hash:hash(JSON.stringify({...body,contextHash:this.latest(s)?.hash??null,history:history.map(x=>[x.id,x.digest])}))});
  }
  archiveCheckpoints(source:MemoryScope,keepLast:number,expectedPlanHash:string,approvalRef:string):number{
    if(!validKey(approvalRef)||!/^[a-f0-9]{64}$/.test(expectedPlanHash))throw new Error('INVALID_RETENTION_APPROVAL');
    return this.#tx(()=>{
      const plan=this.retentionPlan(source,keepLast);if(plan.hash!==expectedPlanHash)throw new Error('RETENTION_PLAN_CHANGED');
      for(const id of plan.archiveIds)this.#db.prepare('INSERT INTO memory_checkpoint_archive VALUES (?,?,?)').run(id,approvalRef,plan.hash);
      return plan.archiveIds.length;
    });
  }
  checkpointArchived(id:string):boolean{
    if(!validKey(id))throw new Error('INVALID_CHECKPOINT_ID');return !!this.#db.prepare('SELECT 1 FROM memory_checkpoint_archive WHERE checkpoint_id=?').get(id);
  }
  adoptionPlan(source:MemoryScope,incoming:ContextContent,sourceDigest:string,backupDigest:string):Readonly<{hash:string;revision:number;minimumEpoch:number}>{
    const s=scope(source),content=normalizeContext(incoming),current=this.latest(s);
    if(!current||![sourceDigest,backupDigest].every(x=>/^[a-f0-9]{64}$/.test(x)))throw new Error('ADOPTION_AUTHORITY_REQUIRED');
    for(const key of ['requirements','decisions','ruleVersionHashes','workflowVersion','completedSteps','pendingActions'] as const)
      if(JSON.stringify(content[key])!==JSON.stringify(current.content[key]))throw new Error('ADOPTION_AUTHORITY_MISMATCH');
    if(this.#db.prepare('SELECT 1 FROM memory_adoptions WHERE project_id=? AND agent_id=? AND task_id=? AND (backup_digest=? OR source_digest=?)').get(s.projectId,s.agentId,s.taskId,backupDigest,sourceDigest))throw new Error('ADOPTION_ALREADY_APPLIED');
    const agent=this.#db.prepare('SELECT id,revision,archived FROM studio_agents WHERE id=?').get(s.agentId) as Row|undefined;
    if(!agent||agent['archived']!==0)throw new Error('ADOPTION_AGENT_UNAVAILABLE');
    const task=this.#db.prepare('SELECT * FROM execution_tasks WHERE task_id=?').get(s.taskId) as Row|undefined;
    if(task&&task['project_id']!==s.projectId)throw new Error('ADOPTION_SCOPE_MISMATCH');
    const latest=this.#db.prepare('SELECT * FROM executions WHERE task_id=? ORDER BY rowid DESC LIMIT 1').get(s.taskId) as Row|undefined;
    if(latest&&latest['agent_id']!==s.agentId)throw new Error('ADOPTION_SCOPE_MISMATCH');
    if(latest&&['running','paused_quota','paused_auth'].includes(String(latest['state'])))throw new Error('ADOPTION_TASK_NOT_QUIESCENT');
    const claims=this.#db.prepare('SELECT r.* FROM memory_recovery_claims r JOIN memory_checkpoints c ON c.id=r.checkpoint_id WHERE c.project_id=? AND c.agent_id=? AND c.task_id=? ORDER BY r.checkpoint_id').all(s.projectId,s.agentId,s.taskId);
    const proofs=this.#db.prepare('SELECT p.* FROM memory_recovery_admission p JOIN memory_recovery_claims r ON r.execution_id=p.execution_id JOIN memory_checkpoints c ON c.id=r.checkpoint_id WHERE c.project_id=? AND c.agent_id=? AND c.task_id=? ORDER BY p.execution_id').all(s.projectId,s.agentId,s.taskId);
    const minimumEpoch=Number(task?.['epoch']??0)+1;
    return Object.freeze({revision:current.revision+1,minimumEpoch,hash:hash(JSON.stringify({scope:s,sourceDigest,backupDigest,currentHash:current.hash,content,agent,task:task??null,latest:latest??null,claims,proofs,checkpoint:this.latestCheckpoint(s)??null,barrier:this.#db.prepare('SELECT * FROM memory_adoption_barriers WHERE project_id=? AND agent_id=? AND task_id=?').get(s.projectId,s.agentId,s.taskId)??null}))});
  }
  adopt(source:MemoryScope,incoming:ContextContent,sourceDigest:string,backupDigest:string,planHash:string,receipt:{approvalRef:string;supervisorRef:string;sideEffectsRef:string}):Readonly<{id:string;context:ContextVersion;sourceClaims:'unknown';executable:false}>{
    const s=scope(source),content=normalizeContext(incoming);strictKeys(receipt,['approvalRef','supervisorRef','sideEffectsRef']);const approval=Object.freeze({...receipt});
    if(![approval.approvalRef,approval.supervisorRef,approval.sideEffectsRef].every(validKey)||!/^[a-f0-9]{64}$/.test(planHash))throw new Error('INVALID_ADOPTION_RECEIPT');
    return this.#tx(()=>{
      const plan=this.adoptionPlan(s,content,sourceDigest,backupDigest);if(plan.hash!==planHash)throw new Error('ADOPTION_PLAN_CHANGED');
      const id=randomUUID(),digest=contextHash(s,plan.revision,content);
      this.#db.prepare('INSERT INTO memory_contexts VALUES (?,?,?,?,?,?)').run(s.projectId,s.agentId,s.taskId,plan.revision,digest,JSON.stringify(content));
      this.#db.prepare('INSERT INTO memory_adoptions VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(id,s.projectId,s.agentId,s.taskId,backupDigest,sourceDigest,plan.revision,planHash,approval.approvalRef,approval.supervisorRef,approval.sideEffectsRef,plan.minimumEpoch);
      this.#db.prepare('INSERT INTO memory_adoption_barriers VALUES (?,?,?,?) ON CONFLICT(project_id,agent_id,task_id) DO UPDATE SET minimum_epoch=MAX(minimum_epoch,excluded.minimum_epoch)').run(s.projectId,s.agentId,s.taskId,plan.minimumEpoch);
      return Object.freeze({id,context:this.get(s,plan.revision)!,sourceClaims:'unknown' as const,executable:false as const});
    });
  }
  recoveryAdmission(executionId:string):RecoveryAdmissionProof|undefined{
    if(!validKey(executionId))throw new Error('INVALID_EXECUTION_ID');
    const row=this.#db.prepare('SELECT proof_json FROM memory_recovery_admission WHERE execution_id=?').get(executionId) as Row|undefined;
    return row?normalizeRecoveryProof(JSON.parse(String(row['proof_json'])) as RecoveryAdmissionProof):undefined;
  }
  claimRecovery(index:CheckpointIndex,newExecutionId:string,receipt:{approvalRef:string;supervisorRef:string;sideEffectsRef:string},sourceProof?:RecoveryAdmissionProof,expectedSourceExecutionId?:string,rulePin?:RuleAdmission):void{
    const s=scope(index);if(![newExecutionId,receipt?.approvalRef,receipt?.supervisorRef,receipt?.sideEffectsRef].every(validKey))throw new Error('INVALID_RECOVERY_RECEIPT');
    if(expectedSourceExecutionId!==undefined&&!validKey(expectedSourceExecutionId))throw new Error('INVALID_RECOVERY_SOURCE');
    const proof=sourceProof?normalizeRecoveryProof(sourceProof):undefined;
    this.#tx(()=>{
      if(this.actions.pending(s.taskId))throw new Error('ACTION_RECONCILIATION_REQUIRED');
      const latest=this.latestCheckpoint(s),context=this.latest(s);
      if(!latest||latest.id!==index.id||latest.digest!==index.digest||context?.hash!==index.contextHash)throw new Error('RECOVERY_CONTEXT_CHANGED');
      const original=this.#db.prepare('SELECT * FROM executions WHERE task_id=? ORDER BY rowid DESC LIMIT 1').get(s.taskId) as Row;
      if(!original||!['cancelled','failed','interrupted'].includes(String(original['state']))||original['agent_id']!==s.agentId||original['project_id']!==s.projectId)throw new Error('RECOVERY_SOURCE_NOT_INTERRUPTED');
      this.#assertRecoveryRuleSource(index,String(original['execution_id']));
      if(expectedSourceExecutionId!==undefined&&original['execution_id']!==expectedSourceExecutionId)throw new Error('RECOVERY_SOURCE_CHANGED');
      if(this.#db.prepare("SELECT 1 FROM executions WHERE task_id=? AND state='running'").get(s.taskId))throw new Error('RECOVERY_TASK_RUNNING');
      if(this.#db.prepare('SELECT 1 FROM executions WHERE execution_id=?').get(newExecutionId))throw new Error('RECOVERY_EXECUTION_ALREADY_EXISTS');
      if(this.#db.prepare('SELECT 1 FROM memory_recovery_claims WHERE checkpoint_id=? OR execution_id=?').get(index.id,newExecutionId))throw new Error('RECOVERY_ALREADY_CLAIMED');
      if(proof){
        const selection=this.#db.prepare('SELECT b.id AS binding_id,a.id AS account_id,a.provider_id FROM studio_bindings b JOIN studio_accounts a ON a.id=b.account_id WHERE b.agent_id=? AND b.ended_at IS NULL').get(s.agentId) as Row|undefined;
        if(selection?.['binding_id']!==proof.bindingId||selection['account_id']!==proof.accountId||selection['provider_id']!==proof.providerId||proof.contextHash!==index.contextHash)throw new Error('RECOVERY_PROOF_BINDING_CHANGED');
      }
      this.#rules.admit({executionId:newExecutionId,projectId:s.projectId,agentId:s.agentId,taskId:s.taskId,bindingId:proof?.bindingId??'preflight',accountId:proof?.accountId??'preflight',providerId:proof?.providerId??'preflight'},rulePin);
      this.#db.prepare('INSERT INTO memory_recovery_claims VALUES (?,?,?,?,?,?)').run(index.id,newExecutionId,original['execution_id']!,receipt.approvalRef,receipt.supervisorRef,receipt.sideEffectsRef);
      if(proof)this.#db.prepare('INSERT INTO memory_recovery_admission VALUES (?,?)').run(newExecutionId,JSON.stringify(proof));
    });
  }
}
