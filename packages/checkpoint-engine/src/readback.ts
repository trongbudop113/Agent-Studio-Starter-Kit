import {normalizeRuleAdmission} from '@agent-studio/rule-engine';
import type {EffectiveRules,RuleAdmission} from '@agent-studio/rule-engine';
import {normalizeExecutionControls,normalizeExecutionPolicy} from '@agent-studio/provider-sdk';
import type {ExecutionControls,ExecutionPolicy} from '@agent-studio/provider-sdk';
import {hash,buildContext,scope,normalizeBudget,validateCount,normalizeRecoveryProof,strictKeys,validKey} from '@agent-studio/memory-engine';
import type {MemoryScope,TokenBudget,TokenCounter,RecoveryAdmissionProof} from '@agent-studio/memory-engine';
import type {SQLiteExecutionJournal} from '@agent-studio/database';
import type {AccountManager} from '@agent-studio/account-manager';
import type {AgentEvent} from '@agent-studio/provider-sdk';
import {CheckpointEngine,buildRecoveryInput} from './index.js';
import type {Readback} from './index.js';
export interface ReadbackDriver {
  readonly ruleEnforcement?:boolean;
  readonly providerId:string;readonly modelId:string;readonly configurationRef:string;
  run(request:Readonly<{prompt:string;rules?:EffectiveRules;policy:ExecutionPolicy;controls:ExecutionControls;budget:TokenBudget;selection:Readonly<{bindingId:string;accountId:string;providerId:string}>;signal:AbortSignal}>):Promise<unknown>;
  stop():Promise<boolean>;
}
export interface PreparedRecovery {readonly events:AsyncIterable<AgentEvent>;readonly proof:RecoveryAdmissionProof}
function cleanReadback(value:unknown):Readback{
  strictKeys(value,['requirementsHash','approvedDecisionIds','completedSteps','pendingActions','contextHash']);
  for(const key of ['requirementsHash','contextHash'])if(typeof value[key]!=='string'||!/^[a-f0-9]{64}$/.test(value[key] as string))throw new Error('INVALID_STRUCTURED_READBACK');
  let bytes=0;
  const list=(v:unknown,ids=false):readonly string[]=>{
    if(!Array.isArray(v)||v.length>1000||v.some(x=>typeof x!=='string'||x.length>131072||ids&&!validKey(x)))throw new Error('INVALID_STRUCTURED_READBACK');for(const x of v){bytes+=Buffer.byteLength(x as string);if(bytes>1048576)throw new Error('INVALID_STRUCTURED_READBACK');}return Object.freeze([...v] as string[]);
  };
  return Object.freeze({requirementsHash:value['requirementsHash'] as string,contextHash:value['contextHash'] as string,approvedDecisionIds:list(value['approvedDecisionIds'],true),completedSteps:list(value['completedSteps']),pendingActions:list(value['pendingActions'])});
}
/** Trusted host orchestration. Counter must be a verified tokenizer for the
 * configured model; driver must enforce readback-only/no tools outside prompts.
 * Neither contract by itself enables a native provider or authorizes billing.
 */
export class RecoveryCoordinator {
  readonly #journal:SQLiteExecutionJournal;readonly #engine:CheckpointEngine;readonly #manager:AccountManager;
  readonly #count:TokenCounter['count'];readonly #driver:Readonly<ReadbackDriver>;
  #busy=false;#cleanupUnconfirmed=false;
  constructor(options:{journal:SQLiteExecutionJournal;engine:CheckpointEngine;manager:AccountManager;counter:TokenCounter;driver:ReadbackDriver}){
    if(!options.engine.usesJournal(options.journal)||!options.manager.usesJournal(options.journal))throw new Error('RECOVERY_JOURNAL_MISMATCH');
    if(typeof options.counter?.count!=='function'||typeof options.driver?.run!=='function'||typeof options.driver.stop!=='function'||![options.driver.providerId,options.driver.modelId,options.driver.configurationRef].every(validKey))throw new Error('RECOVERY_HOST_NOT_CONFIGURED');
    this.#journal=options.journal;this.#engine=options.engine;this.#manager=options.manager;this.#count=options.counter.count.bind(options.counter);
    this.#driver=Object.freeze({...(options.driver.ruleEnforcement!==undefined?{ruleEnforcement:options.driver.ruleEnforcement}:{}),providerId:options.driver.providerId,modelId:options.driver.modelId,configurationRef:options.driver.configurationRef,run:options.driver.run.bind(options.driver),stop:options.driver.stop.bind(options.driver)});
  }
  async prepare(source:MemoryScope,expected:Parameters<CheckpointEngine['restore']>[1],receipt:{approvalRef:string;supervisorRef:string;sideEffectsRef:string},
    options:{executionId:string;budget:TokenBudget;maxContextBytes:number;preparationTimeoutMs?:number;cleanupTimeoutMs?:number;executionTimeoutMs?:number;signal?:AbortSignal;externalSandboxVerified?:boolean;rulePin?:RuleAdmission}):Promise<PreparedRecovery>{
    if(this.#busy||this.#cleanupUnconfirmed)throw new Error('RECOVERY_PREPARATION_BUSY');
    const s=scope(source),pin=Object.freeze({contextHash:expected.contextHash,gitHead:expected.gitHead,ruleVersionHashes:Object.freeze([...expected.ruleVersionHashes]),workflowVersion:expected.workflowVersion}),approval=Object.freeze({...receipt});
    const executionId=options.executionId,budget=normalizeBudget(options.budget),maxBytes=options.maxContextBytes,timeoutMs=options.preparationTimeoutMs??30000,cleanupMs=options.cleanupTimeoutMs??1000,executionTimeoutMs=options.executionTimeoutMs,callerSignal=options.signal,externalSandboxVerified=options.externalSandboxVerified===undefined?false:options.externalSandboxVerified;
    if(!validKey(executionId)||![approval.approvalRef,approval.supervisorRef,approval.sideEffectsRef].every(validKey)||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>300000||!Number.isSafeInteger(cleanupMs)||cleanupMs<1||cleanupMs>10000||callerSignal!==undefined&&!(callerSignal instanceof AbortSignal))throw new Error('INVALID_RECOVERY_PREPARATION');
    if(executionTimeoutMs!==undefined&&(!Number.isSafeInteger(executionTimeoutMs)||executionTimeoutMs<1||executionTimeoutMs>3600000))throw new Error('INVALID_DEADLINE');
    if(budget.providerId!==this.#driver.providerId||budget.modelId!==this.#driver.modelId||budget.counterRef!==this.#driver.configurationRef)throw new Error('RECOVERY_MODEL_CONFIGURATION_MISMATCH');
    const rulePin=options.rulePin===undefined?undefined:normalizeRuleAdmission(options.rulePin);
    const ruleContext={executionId,projectId:s.projectId,agentId:s.agentId,taskId:s.taskId,bindingId:'preflight',accountId:'preflight',providerId:budget.providerId};
    const effective=this.#journal.rules.admit(ruleContext,rulePin);
    if(effective&&this.#driver.ruleEnforcement!==true)throw new Error('RECOVERY_RULES_UNSUPPORTED');
    const origin=this.#journal.memory.recoverySource(s),policy=normalizeExecutionPolicy({trust:origin.policy.trust,externalSandboxVerified});
    const continuationControls=normalizeExecutionControls({modelId:budget.modelId,configurationRef:budget.counterRef,maxOutputTokens:budget.maxOutputTokens,tools:'allowed'}),readbackControls=normalizeExecutionControls({...continuationControls,tools:'none'});
    const controller=new AbortController(),release=this.#manager.trackPreparation(controller);this.#busy=true;
    const cancelled=()=>controller.abort('caller');callerSignal?.addEventListener('abort',cancelled,{once:true});if(callerSignal?.aborted)cancelled();
    const deadline=performance.now()+timeoutMs,timer=setTimeout(()=>controller.abort('deadline'),timeoutMs);
    const check=()=>{if(performance.now()>=deadline&&!controller.signal.aborted)controller.abort('deadline');if(controller.signal.aborted)throw new Error(controller.signal.reason==='deadline'?'RECOVERY_PREPARATION_DEADLINE':'RECOVERY_PREPARATION_CANCELLED');};
    const bounded=<T>(promise:Promise<T>,selectionCheck=false)=>new Promise<T>((resolve,reject)=>{
      const abort=()=>{controller.signal.removeEventListener('abort',abort);reject(new Error('RECOVERY_PREPARATION_ABORTED'));};
      promise.then(value=>{controller.signal.removeEventListener('abort',abort);resolve(value);},error=>{controller.signal.removeEventListener('abort',abort);reject(new Error(selectionCheck&&error instanceof Error&&['UNSUPPORTED_EXECUTION_CONTROLS','SANDBOX_REQUIRED','RULE_ENFORCEMENT_UNSUPPORTED'].includes(error.message)?error.message:'RECOVERY_HOST_FAILED'));});
      if(controller.signal.aborted){abort();return;}controller.signal.addEventListener('abort',abort,{once:true});
    });
    let driverStarted=false,cleanupConfirmed=true;
    const stop=async()=>{
      if(!driverStarted)return true;let timer:ReturnType<typeof setTimeout>|undefined;
      try{return await Promise.race([Promise.resolve().then(()=>this.#driver.stop()).then(x=>x===true,()=>false),new Promise<boolean>(r=>timer=setTimeout(()=>r(false),cleanupMs))]);}finally{if(timer)clearTimeout(timer);}
    };
    try{
      check();const first=this.#engine.restore(s,pin);if(this.#journal.rules.required()&&(!this.#journal.rules.execution(origin.executionId)||!this.#journal.rules.execution(first.index.executionId)))throw new Error('RECOVERY_SOURCE_RULE_PIN_REQUIRED');const selection=await bounded(this.#manager.verifyPreparationSelection(s.agentId,controller.signal,continuationControls,policy,!!effective),true);check();
      if(selection.providerId!==budget.providerId)throw new Error('RECOVERY_MODEL_CONFIGURATION_MISMATCH');
      const recheck=()=>{
        check();this.#journal.rules.admit(ruleContext,rulePin);const now=this.#engine.restore(s,pin),current=this.#journal.registry.selection(s.agentId);
        if(this.#journal.memory.recoverySource(s).executionId!==origin.executionId||now.index.id!==first.index.id||current.binding.id!==selection.bindingId||current.account.id!==selection.accountId||current.account.providerId!==selection.providerId)throw new Error('RECOVERY_PREPARATION_CHANGED');
      };
      recheck();const continuation=buildRecoveryInput(first.manifest.context,maxBytes);
      const prompt=JSON.stringify({context:buildContext(first.manifest.context,maxBytes).text,requirementsHash:hash(first.manifest.context.content.requirements),instruction:'Readback only. Return exactly requirementsHash, approvedDecisionIds, completedSteps, pendingActions, contextHash. No tools or side effects.'});
      const continuationCount=validateCount(await bounded(Promise.resolve().then(()=>this.#count(Object.freeze({text:continuation,budget,signal:controller.signal})))),continuation,budget);recheck();
      const readbackCount=validateCount(await bounded(Promise.resolve().then(()=>this.#count(Object.freeze({text:prompt,budget,signal:controller.signal})))),prompt,budget);recheck();
      await bounded(this.#manager.verifyPreparationSelection(s.agentId,controller.signal,continuationControls,policy,!!effective),true);recheck();
      driverStarted=true;cleanupConfirmed=false;const result=await bounded(Promise.resolve().then(()=>this.#driver.run(Object.freeze({prompt,...(effective?{rules:effective}:{}),policy,controls:readbackControls,budget,selection,signal:controller.signal}))));recheck();
      const readback=cleanReadback(result);cleanupConfirmed=await stop();driverStarted=false;if(!cleanupConfirmed)throw new Error('READBACK_CLEANUP_UNCONFIRMED');recheck();
      const proof=normalizeRecoveryProof({...budget,...selection,contextHash:first.manifest.context.hash,inputHash:continuationCount.inputHash,inputTokens:continuationCount.inputTokens,
        readbackInputHash:readbackCount.inputHash,readbackTokens:readbackCount.inputTokens,readbackHash:hash(JSON.stringify(readback))});
      const events=this.#engine.recover(this.#manager,s,pin,readback,approval,{executionId,maxContextBytes:maxBytes,admission:proof,externalSandboxVerified,sourceExecutionId:origin.executionId,...(rulePin?{rulePin}:{}),...(executionTimeoutMs?{timeoutMs:executionTimeoutMs}:{}),...(callerSignal?{signal:callerSignal}:{})});
      return Object.freeze({events,proof});
    }catch(error){
      if(controller.signal.aborted)check();
      if(error instanceof Error&&/^(ACTION_|RECOVERY_|MANDATORY_|TOKEN_|INVALID_|READBACK_|CONTEXT_|NO_CHECKPOINT|CHECKPOINT_|ACCOUNT_|PREPARATION_|RULE_|SANDBOX_REQUIRED|UNSUPPORTED_EXECUTION_CONTROLS|DISABLED_PROVIDER|POLICY_)/.test(error.message))throw error;
      throw new Error('RECOVERY_PREPARATION_FAILED');
    }finally{
      clearTimeout(timer);callerSignal?.removeEventListener('abort',cancelled);
      if(driverStarted){controller.abort('cleanup');cleanupConfirmed=await stop();}
      this.#cleanupUnconfirmed=!cleanupConfirmed;this.#busy=false;release(cleanupConfirmed);
    }
  }
}
