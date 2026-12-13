import type {SkillPin} from './skills.js';
import {normalizeSkillAdmission} from '@agent-studio/provider-sdk/skill-admission';
import type {SkillAdmission} from '@agent-studio/provider-sdk';
import {normalizeRuleAdmission} from '@agent-studio/rule-engine';
import type {RuleAdmission,EffectiveRules} from '@agent-studio/rule-engine';
import {createHash} from 'node:crypto';
import {normalizeWorkflowStepPin,normalizeFreshContextPin,normalizeExecutionPolicy,requireExecutionPolicy,normalizeExecutionControls,requireExecutionControls,auditEvent,snapshotEvent,validateEvent,validId,ProviderUnavailableError} from '@agent-studio/provider-sdk';
import type {WorkflowStepPin,WorkflowExecutionCeiling} from '@agent-studio/provider-sdk';
import type {FreshContextPin,PreparedExecutionInput} from '@agent-studio/provider-sdk';
import type {ExecutionPolicy,ExecutionControls,AgentEvent,AuditEvent,Capabilities,Capability,ExecutionRequest,ProfileReference,ProviderAdapter,ProviderRegistry,ErrorCode} from '@agent-studio/provider-sdk';
export type ExecutionState='running'|'completed'|'cancelled'|'failed'|'paused_quota'|'paused_auth'|'interrupted';
export interface ExecutionContext {
  readonly executionId:string; readonly taskId:string; readonly projectId:string; readonly agentId:string;
  readonly bindingId:string; readonly accountId:string; readonly providerId:string;
}
export interface Lease { readonly executionId:string; readonly taskId:string; readonly epoch:number;readonly rules?:EffectiveRules;readonly workflow?:WorkflowExecutionCeiling;readonly skills?:SkillPin }
export interface ExecutionRecord extends ExecutionContext {
  readonly state:ExecutionState; readonly epoch:number; readonly lastSequence:number;
  readonly retryAfterSeconds:number|null; readonly capabilities:Capabilities;
}
export interface ExecutionJournal {
  readonly skillAdmissionSupported?:boolean;
  prepareInput?(context:ExecutionContext,input:string):PreparedExecutionInput;
  begin(context:ExecutionContext,capabilities:Capabilities,ttlMs:number,profile?:ProfileReference,inputHash?:string,controls?:ExecutionControls,policy?:ExecutionPolicy,rulePin?:RuleAdmission,freshContext?:FreshContextPin,workflowStep?:WorkflowStepPin,skills?:SkillAdmission):Lease;
  append(lease:Lease,event:AuditEvent,state:ExecutionState,retryAfterSeconds:number|null,evaluationText?:string):void;
  get(executionId:string):ExecutionRecord|undefined;
  events(executionId:string):readonly AuditEvent[];
  recoverInterrupted():number;
}
export interface RunInput extends ExecutionContext {
  readonly profile:ProfileReference; readonly input:string; readonly rulePin?:RuleAdmission; readonly controls?:ExecutionControls;readonly workflowStep?:WorkflowStepPin;readonly skills?:SkillAdmission;
  readonly requiredCapabilities?:readonly Capability[];
  readonly trust:'trusted-fixture'|'untrusted';
  readonly externalSandboxVerified:boolean;
  readonly signal?:AbortSignal; readonly timeoutMs?:number;
  /** Trusted host revalidation after asynchronous preparation, before journal/provider admission. */
  readonly admissionGuard?:()=>boolean;
}
function validateInput(input:RunInput):void {
  if(!input || typeof input!=='object')throw new Error('INVALID_RUN_INPUT');
  for(const key of ['executionId','taskId','projectId','agentId','bindingId','accountId','providerId'] as const)
    if(!validId(input[key]))throw new Error('INVALID_EXECUTION_CONTEXT');
  if(!validId(input.profile?.id) || input.profile.providerId!==input.providerId || typeof input.input!=='string' || input.input.length>262144)
    throw new Error('INVALID_RUN_INPUT');
  if(!['trusted-fixture','untrusted'].includes(input.trust) || typeof input.externalSandboxVerified!=='boolean')throw new Error('INVALID_TRUST_POLICY');
  if(input.timeoutMs!==undefined && (!Number.isSafeInteger(input.timeoutMs)||input.timeoutMs<1||input.timeoutMs>3600000))throw new Error('INVALID_DEADLINE');
  if(input.admissionGuard!==undefined&&typeof input.admissionGuard!=='function')throw Error('INVALID_ADMISSION_GUARD');
  if(input.signal!==undefined && !(input.signal instanceof AbortSignal))throw new Error('INVALID_ABORT_SIGNAL');
  if(input.requiredCapabilities!==undefined && (!Array.isArray(input.requiredCapabilities)||input.requiredCapabilities.some(name=>
    !['streaming','cancel','nativeResume','usage','structuredOutput','sandbox'].includes(name))))throw new Error('INVALID_REQUIRED_CAPABILITIES');
}
function stateFor(event:AgentEvent):ExecutionState {
  if(event.type==='completed')return 'completed';
  if(event.type!=='error')return 'running';
  return event.code==='RATE_LIMIT'?'paused_quota':event.code==='AUTH_REQUIRED'?'paused_auth':event.code==='CANCELLED'?'cancelled':'failed';
}
function nextOrAbort<T>(promise:Promise<T>,signal:AbortSignal):Promise<T> {
  return new Promise((resolve,reject)=>{
    const aborted=()=>{cleanup();reject(new Error('EXECUTION_ABORTED'));};
    const cleanup=()=>signal.removeEventListener('abort',aborted);
    if(signal.aborted){aborted();return;}
    signal.addEventListener('abort',aborted,{once:true});
    promise.then(value=>{cleanup();resolve(value);},error=>{cleanup();reject(error instanceof ProviderUnavailableError?error:new Error('PROVIDER_STREAM_ERROR'));});
  });
}
export class ExecutionService {
  readonly #registry:ProviderRegistry; readonly #journal:ExecutionJournal;
  readonly #active=new Map<string,AbortController>();
  constructor(registry:ProviderRegistry,journal:ExecutionJournal){this.#registry=registry;this.#journal=journal;}
  cancel(executionId:string):boolean {
    const active=this.#active.get(executionId);if(!active)return false;
    active.abort('cancel');return true;
  }
  async *execute(source:RunInput):AsyncGenerator<AgentEvent> {
    validateInput(source);
    // Capture caller-owned binding/profile/options before the first async boundary.
    const input:RunInput=Object.freeze({executionId:source.executionId,taskId:source.taskId,projectId:source.projectId,
      agentId:source.agentId,bindingId:source.bindingId,accountId:source.accountId,providerId:source.providerId,
      profile:Object.freeze({id:source.profile.id,providerId:source.profile.providerId}),input:source.input,
      ...(source.skills!==undefined?{skills:normalizeSkillAdmission(source.skills)}:{}),
      ...(source.rulePin!==undefined?{rulePin:normalizeRuleAdmission(source.rulePin)}:{}),
      ...(source.workflowStep!==undefined?{workflowStep:normalizeWorkflowStepPin(source.workflowStep)}:{}),
      ...(source.controls!==undefined?{controls:normalizeExecutionControls(source.controls)}:{}),
      trust:source.trust,externalSandboxVerified:source.externalSandboxVerified,
      ...(source.requiredCapabilities?{requiredCapabilities:Object.freeze([...source.requiredCapabilities])}:{}),
      ...(source.admissionGuard?{admissionGuard:source.admissionGuard}:{}),...(source.signal?{signal:source.signal}:{}),...(source.timeoutMs!==undefined?{timeoutMs:source.timeoutMs}:{})});
    if(this.#active.has(input.executionId))throw new Error('EXECUTION_ALREADY_ACTIVE');
    const context:ExecutionContext={executionId:input.executionId,taskId:input.taskId,projectId:input.projectId,
      agentId:input.agentId,bindingId:input.bindingId,accountId:input.accountId,providerId:input.providerId};
    const controller=new AbortController();
    this.#active.set(input.executionId,controller);
    const abortFromCaller=()=>controller.abort('cancel');
    input.signal?.addEventListener('abort',abortFromCaller,{once:true});
    if(input.signal?.aborted)controller.abort('cancel');
    const deadlineAt=performance.now()+(input.timeoutMs??30000);
    const timer=setTimeout(()=>controller.abort('deadline'),input.timeoutMs??30000);
    const checkDeadline=()=>{if(performance.now()>=deadlineAt&&!controller.signal.aborted)controller.abort('deadline');};
    let terminal=false,sequence=0,iterator:AsyncIterator<AgentEvent>|undefined;
    let adapter:ProviderAdapter|undefined,capabilities:Capabilities|undefined,lease:Lease|undefined;
    const outcome:{state:ExecutionState}={state:'running'};
    let cancelRequested=false,providerStarted=false;
    const cancelProvider=()=>{
      if(cancelRequested||!providerStarted||!adapter||capabilities?.cancel!==true)return;
      cancelRequested=true;
      try{void adapter.cancel(input.executionId).catch(()=>{});}catch{/* fixed core error events only */}
    };
    const abortProvider=()=>{if(controller.signal.reason!=='cleanup')cancelProvider();};
    controller.signal.addEventListener('abort',abortProvider,{once:true});
    const generated=(code:ErrorCode):AgentEvent=>({executionId:input.executionId,sequence:sequence+1,
      timestamp:new Date().toISOString(),type:'error',code});
    const record=(event:AgentEvent)=>{
      const state=stateFor(event);this.#journal.append(lease!,auditEvent(event),state,
        event.type==='error'&&event.code==='RATE_LIMIT'?event.retryAfterSeconds??null:null,event.type==='message'?event.text:undefined);
      sequence=event.sequence;terminal=state!=='running';outcome.state=state;
    };
    try {
      if(controller.signal.aborted)throw new Error('EXECUTION_SETUP_CANCELLED');
      if(input.skills&&this.#journal.skillAdmissionSupported!==true)throw Error('SKILL_ADMISSION_UNSUPPORTED');
      const raw=this.#journal.prepareInput?.(Object.freeze({...context}),input.input)??{input:input.input};
      if(typeof raw.input!=='string'||raw.freshContext!==undefined&&Buffer.byteLength(raw.input)>262144)throw new Error('MANDATORY_CONTEXT_BUDGET_EXCEEDED');
      const prepared:PreparedExecutionInput=Object.freeze({input:raw.input,...(raw.freshContext!==undefined?{freshContext:normalizeFreshContextPin(raw.freshContext)}:{})});
      try{
        const selected=await nextOrAbort(this.#registry.require(input.providerId,input.requiredCapabilities??[]),controller.signal);
        checkDeadline();
        if(controller.signal.aborted)throw new Error('EXECUTION_ABORTED');
        adapter=selected.adapter;capabilities=selected.capabilities;
      }catch(e){
        if(controller.signal.aborted)throw new Error(controller.signal.reason==='deadline'?'EXECUTION_SETUP_DEADLINE':'EXECUTION_SETUP_CANCELLED');
        if(e instanceof ProviderUnavailableError)throw e;
        throw new Error('EXECUTION_SETUP_FAILED');
      }
      const policy=normalizeExecutionPolicy({trust:input.trust,externalSandboxVerified:input.externalSandboxVerified});requireExecutionPolicy(capabilities,policy);
      if(input.controls)requireExecutionControls(capabilities,input.controls);
      if(input.rulePin&&capabilities.ruleEnforcement!==true)throw new Error('RULE_ENFORCEMENT_UNSUPPORTED');
      if(input.admissionGuard){const accepted:unknown=input.admissionGuard();if(accepted!==true){if(accepted instanceof Promise)void accepted.catch(()=>{});throw Error('HOST_ADMISSION_REJECTED');}}
      lease=this.#journal.begin(context,capabilities,Math.max(1,Math.ceil(deadlineAt-performance.now())+5000),input.profile,createHash('sha256').update(prepared.input).digest('hex'),input.controls,policy,input.rulePin,prepared.freshContext,input.workflowStep,input.skills);
      if(input.skills&&lease.skills?.hash!==input.skills.pinHash)throw Error('SKILL_ADMISSION_UNSUPPORTED');
      checkDeadline();
      if(!controller.signal.aborted){
        const request:ExecutionRequest=Object.freeze({...context,profile:Object.freeze({...input.profile}),input:prepared.input,signal:controller.signal,...(lease.rules?{rules:lease.rules}:{}),...(lease.workflow?{workflow:lease.workflow}:{}),...(input.controls?{controls:input.controls}:{})});
        try{providerStarted=true;iterator=adapter.execute(request)[Symbol.asyncIterator]();}
        catch{const event=generated('PROVIDER_ERROR');record(event);yield event;return;}
      }
      while(!terminal){
        let event:AgentEvent;
        try {
          if(controller.signal.aborted)throw new Error('EXECUTION_ABORTED');
          const next=await nextOrAbort(Promise.resolve(iterator!.next()),controller.signal);
          checkDeadline();
          if(controller.signal.aborted)throw new Error('EXECUTION_ABORTED');
          if(next.done){event=generated('STREAM_CLOSED');}
          else{
            try{
              validateEvent(next.value,input.executionId,sequence+1);
              if(sequence===0 && next.value.type!=='started' || sequence>0 && next.value.type==='started')throw new Error('INVALID_EVENT');
              if(input.controls?.tools==='none'&&['tool_request','tool_result'].includes(next.value.type))throw new Error('INVALID_EVENT');
              if(input.controls&&next.value.type==='usage'&&next.value.outputTokens!==null&&next.value.outputTokens>input.controls.maxOutputTokens)throw new Error('INVALID_EVENT');
              event=snapshotEvent(next.value);
            }catch{event=generated('INVALID_EVENT');}
          }
        }catch{
          event=generated(controller.signal.aborted?controller.signal.reason==='deadline'?'DEADLINE_EXCEEDED':'CANCELLED':'PROVIDER_ERROR');
        }
        record(event);yield event;
      }
    }finally{
      clearTimeout(timer);input.signal?.removeEventListener('abort',abortFromCaller);
      controller.signal.removeEventListener('abort',abortProvider);
      if(!controller.signal.aborted)controller.abort('cleanup');
      this.#active.delete(input.executionId);
      // Never await a provider that ignores cancellation or hangs inside iterator.return.
      if(outcome.state!=='completed')cancelProvider();
      if(iterator?.return){try{void Promise.resolve(iterator.return()).catch(()=>{});}catch{/* bounded core cleanup */}}
      if(lease && !terminal)record(generated('CANCELLED'));
    }
  }
}
