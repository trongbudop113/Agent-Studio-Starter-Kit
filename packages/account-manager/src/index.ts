import {normalizeRuleAdmission} from '@agent-studio/rule-engine';
import {ExecutionService} from '@agent-studio/agent-core';
import type {RunInput} from '@agent-studio/agent-core';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {Account,Binding,BindingApproval} from '@agent-studio/database';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {normalizeSkillAdmission} from '@agent-studio/provider-sdk/skill-admission';
import {normalizeWorkflowStepPin,validId,normalizeExecutionPolicy,requireExecutionPolicy,requireExecutionControls,normalizeExecutionControls} from '@agent-studio/provider-sdk';
import type {ExecutionPolicy,ExecutionControls,ProfileReference,AccountStatus,AgentEvent} from '@agent-studio/provider-sdk';
const journalOwners=new WeakSet<SQLiteExecutionJournal>();
export type ManagedRunInput=Omit<RunInput,'bindingId'|'accountId'|'providerId'|'profile'>;
/** Trusted application service: mutations/official login are explicit user actions.
 * Does not enable any provider, extract tokens, rotate account or retry execution.
 */
export class AccountManager {
  readonly #journal:SQLiteExecutionJournal;readonly #providers:ProviderRegistry;readonly #execution:ExecutionService;
  readonly #preparations=new Map<AbortController,boolean>();
  #closing=false;#pendingSync=0;#pendingRecovery=0;
  readonly #streams=new Map<string,AsyncIterableIterator<AgentEvent>>();
  readonly #profiles=new Map<string,ProfileReference>();
  readonly #executionProfiles=new Map<string,ProfileReference>();
  #open():void{if(this.#closing)throw new Error('ACCOUNT_MANAGER_CLOSING');}
  constructor(journal:SQLiteExecutionJournal,providers:ProviderRegistry){
    if(!journal.bindingsRequired())throw new Error('MANAGED_BINDINGS_REQUIRED');
    if(journalOwners.has(journal))throw new Error('JOURNAL_MANAGER_ALREADY_OWNED');
    journalOwners.add(journal);
    this.#journal=journal;this.#providers=providers;this.#execution=new ExecutionService(providers,journal);
  }
  usesJournal(journal:SQLiteExecutionJournal):boolean{return this.#journal===journal;}
  trackPreparation(controller:AbortController):(cleanupConfirmed:boolean)=>void{
    this.#open();if(!(controller instanceof AbortController)||this.#preparations.has(controller))throw new Error('INVALID_PREPARATION');
    this.#preparations.set(controller,true);let released=false;
    return confirmed=>{if(!released&&confirmed===true){released=true;this.#preparations.delete(controller);}};
  }
  async verifyPreparationSelection(agentId:string,signal?:AbortSignal,controls?:ExecutionControls,policy?:ExecutionPolicy,rulesRequired=false):Promise<Readonly<{bindingId:string;accountId:string;providerId:string}>>{
    this.#open();const pinnedPolicy=policy===undefined?undefined:normalizeExecutionPolicy(policy);const pinnedControls=controls===undefined?undefined:normalizeExecutionControls(controls);if(signal?.aborted)throw new Error('PREPARATION_CANCELLED');const first=this.#journal.registry.selection(agentId);
    const selected=await this.#providers.require(first.account.providerId);this.#open();if(signal?.aborted)throw new Error('PREPARATION_CANCELLED');if(pinnedControls)requireExecutionControls(selected.capabilities,pinnedControls);if(pinnedPolicy)requireExecutionPolicy(selected.capabilities,pinnedPolicy);if(rulesRequired&&selected.capabilities.ruleEnforcement!==true)throw new Error('RULE_ENFORCEMENT_UNSUPPORTED');
    const now=this.#journal.registry.selection(agentId);
    if(now.binding.id!==first.binding.id||now.account.id!==first.account.id||now.account.revision!==first.account.revision||now.account.archived||!now.account.authenticated||!now.account.identityVerified||now.account.status!=='ready')throw new Error('PREPARATION_ACCOUNT_CHANGED');
    return Object.freeze({bindingId:now.binding.id,accountId:now.account.id,providerId:now.account.providerId});
  }
  async refreshAccount(accountId:string):Promise<Account>{return this.#sync(accountId,false);}
  async connectAccount(accountId:string):Promise<Account>{return this.#sync(accountId,true);}
  async #sync(accountId:string,login:boolean):Promise<Account>{
    this.#open();
    const source=this.#journal.registry.getAccount(accountId),profile=Object.freeze({id:source.profileId,providerId:source.providerId});
    if(source.archived)throw new Error('REGISTRY_ARCHIVED');
    const operation=this.#journal.registry.beginAccountOperation(source.id,source.revision);
    this.#pendingSync++;
    try{
      const {adapter}=await this.#providers.require(source.providerId);
      const current=()=>{
        this.#open();
        if(this.#journal.registry.getAccount(source.id).revision!==source.revision||
          !this.#journal.registry.pendingAccountOperations().some(op=>op.accountId===source.id&&op.operationId===operation))throw new Error('ACCOUNT_OPERATION_FENCED');
      };
      current();
      this.#profiles.set(profile.providerId+':'+profile.id,profile);
      if(login){await adapter.authenticate(profile);current();}
      const raw=await adapter.status(profile);
      // Copy only booleans/fixed status; never return provider extras or diagnostics.
      const safe:AccountStatus={status:raw.status,authenticated:raw.authenticated,identityVerified:raw.identityVerified};
      return this.#journal.registry.setAccountStatus(source.id,source.revision,safe,operation);
    }catch(error){
      if(error instanceof Error&&['REGISTRY_REVISION_CONFLICT','REGISTRY_EXECUTION_ACTIVE','REGISTRY_QUOTA_PAUSED','INVALID_ACCOUNT_STATUS','ACCOUNT_OPERATION_ACTIVE','ACCOUNT_OPERATION_FENCED','ACCOUNT_MANAGER_CLOSING'].includes(error.message))throw error;
      throw new Error('ACCOUNT_SYNC_FAILED');
    }finally{try{this.#journal.registry.endAccountOperation(source.id,operation);}finally{this.#pendingSync--;}}
  }
  async bind(agentId:string,accountId:string,expectedBindingId:string|null,approval?:BindingApproval):Promise<Binding>{
    this.#open();
    const account=this.#journal.registry.getAccount(accountId),pinnedApproval=approval?Object.freeze({...approval}):undefined;
    await this.#providers.require(account.providerId);
    this.#open();
    return this.#journal.registry.bind(agentId,accountId,expectedBindingId,pinnedApproval);
  }
  execute(source:ManagedRunInput):AsyncIterable<AgentEvent>{
    this.#open();
    if(!source||typeof source!=='object'||['bindingId','accountId','providerId','profile'].some(k=>Object.hasOwn(source,k)))throw new Error('MANAGED_ACCOUNT_OVERRIDE_DENIED');
    const {binding,account}=this.#journal.registry.selection(source.agentId);
    const executionId=source.executionId,profile=Object.freeze({id:account.profileId,providerId:account.providerId});
    if(this.#streams.has(executionId))throw new Error('EXECUTION_ALREADY_ACTIVE');
    this.#profiles.set(account.providerId+':'+account.profileId,profile);
    this.#executionProfiles.set(executionId,profile);
    const core=this.#execution.execute({...source,...(source.skills!==undefined?{skills:normalizeSkillAdmission(source.skills)}:{}),...(source.rulePin!==undefined?{rulePin:normalizeRuleAdmission(source.rulePin)}:{}),...(source.workflowStep!==undefined?{workflowStep:normalizeWorkflowStepPin(source.workflowStep)}:{}),bindingId:binding.id,accountId:account.id,providerId:account.providerId,profile});
    const finish=()=>this.#streams.delete(executionId);
    const stream:AsyncIterableIterator<AgentEvent>={
      [Symbol.asyncIterator](){return this;},
      next:async()=>{try{const result=await core.next();if(result.done)finish();return result;}catch(error){finish();throw error;}},
      return:async()=>{try{return await core.return(undefined);}finally{finish();}},
      throw:async(error?:unknown)=>{try{return await core.throw(error);}finally{finish();}},
    };
    this.#streams.set(executionId,stream);return stream;
  }
  async recoverAccountOperation(accountId:string,operationId:string,approval:BindingApproval,
    confirmStopped:(operation:Readonly<{accountId:string;operationId:string}>)=>Promise<{stopped:boolean;evidenceRef:string}>):Promise<Account>{
    const account=this.#journal.registry.getAccount(accountId),pinned=Object.freeze({...approval});
    if(!validId(pinned.approvalId)||!validId(pinned.policyRef))throw new Error('INVALID_RECOVERY_APPROVAL');
    if(!this.#journal.registry.pendingAccountOperations().some(op=>op.accountId===accountId&&op.operationId===operationId))throw new Error('ACCOUNT_OPERATION_MISMATCH');
    this.#pendingRecovery++;
    try{
    let receipt:{stopped:boolean;evidenceRef:string};
    try{receipt=await confirmStopped(Object.freeze({accountId,operationId}));}catch{throw new Error('RECOVERY_SUPERVISOR_FAILED');}
    if(receipt?.stopped!==true||!validId(receipt.evidenceRef))throw new Error('RECOVERY_WORKER_NOT_CONFIRMED_STOPPED');
    return this.#journal.registry.recoverAccountOperation(accountId,operationId,account.revision,{...pinned,supervisorRef:receipt.evidenceRef});
    }finally{this.#pendingRecovery--;}
  }
  async shutdown(timeoutMs=1500):Promise<Readonly<{streamsClosed:boolean;providerCleanupConfirmed:boolean;pendingAccountOperations:number;pendingLocalOperations:number;canCloseJournal:boolean}>>{
    if(!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>10000)throw new Error('INVALID_SHUTDOWN_TIMEOUT');
    this.#closing=true;
    const bounded=async<T>(promise:Promise<T>,fallback:T):Promise<T>=>{
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{return await Promise.race([promise.catch(()=>fallback),new Promise<T>(resolve=>timer=setTimeout(()=>resolve(fallback),timeoutMs))]);}
      finally{if(timer)clearTimeout(timer);}
    };
    for(const controller of this.#preparations.keys())controller.abort('shutdown');
    for(const id of this.#streams.keys())this.#execution.cancel(id);
    const returns=[...this.#streams.values()].map(async stream=>{await stream.return?.();return true;});
    const streamsClosed=(await bounded(Promise.all(returns),[false])).every(Boolean)&&this.#streams.size===0;
    const confirmations=await Promise.all([...this.#profiles.values()].map(profile=>bounded((async()=>{
      const adapter=this.#providers.resolve(profile.providerId);return adapter.waitForIdle?await adapter.waitForIdle(profile,timeoutMs):false;
    })(),false)));
    const providerCleanupConfirmed=confirmations.every(Boolean),pendingAccountOperations=this.#journal.registry.pendingAccountOperations().length;
    const pendingLocalOperations=this.#pendingSync+this.#pendingRecovery+this.#preparations.size;
    return Object.freeze({streamsClosed,providerCleanupConfirmed,pendingAccountOperations,pendingLocalOperations,canCloseJournal:streamsClosed&&providerCleanupConfirmed&&pendingAccountOperations===0&&pendingLocalOperations===0});
  }
  cancel(executionId:string):boolean{return this.#execution.cancel(executionId);}
  async confirmExecutionIdle(executionId:string,timeoutMs=1500):Promise<boolean>{
    if(!validId(executionId)||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>10000||this.#streams.has(executionId))return false;
    const profile=this.#executionProfiles.get(executionId);if(!profile)return false;const adapter=this.#providers.resolve(profile.providerId);if(!adapter.waitForIdle)return false;
    let timer:ReturnType<typeof setTimeout>|undefined;try{return await Promise.race([adapter.waitForIdle(profile,timeoutMs).then(x=>x===true,()=>false),new Promise<boolean>(r=>timer=setTimeout(()=>r(false),timeoutMs))]);}finally{if(timer)clearTimeout(timer);}
  }
}
