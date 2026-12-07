import {verifyEffectivePin} from '@agent-studio/rule-engine';
import {setTimeout as delay} from 'node:timers/promises';
import {normalizeWorkflowCeiling,validId,normalizeExecutionControls,normalizeCapabilities,requireExecutionControls} from '@agent-studio/provider-sdk';
import type {ExecutionControlSupport,ProviderAdapter,Capabilities,ProfileReference,AuthResult,AccountStatus,AgentEvent,Envelope,ExecutionRequest,CancelResult} from '@agent-studio/provider-sdk';
export interface FakeOptions {
  readonly executionControls?:readonly ExecutionControlSupport[];
  readonly ruleEnforcement?:boolean;
  readonly workflowEnforcement?:boolean;
  readonly scenario?:'complete'|'quota'|'error'|'abrupt'|'throw'|'malformed'|'hang';
  readonly delayMs?:number; readonly retryAfterSeconds?:number|null;
}
export class FakeProvider implements ProviderAdapter {
  readonly providerId='fake'; readonly #options:FakeOptions;
  readonly #authenticated=new Set<string>(); readonly #runs=new Map<string,AbortController>();
  constructor(options:FakeOptions={}){
    if(options.ruleEnforcement!==undefined&&typeof options.ruleEnforcement!=='boolean')throw new Error('INVALID_FAKE_RULE_ENFORCEMENT');
    if(options.workflowEnforcement!==undefined&&typeof options.workflowEnforcement!=='boolean')throw new Error('INVALID_FAKE_WORKFLOW_ENFORCEMENT');
    if(options.delayMs!==undefined&&(!Number.isSafeInteger(options.delayMs)||options.delayMs<0||options.delayMs>10000))throw new Error('INVALID_FAKE_DELAY');
    if(options.retryAfterSeconds!==undefined&&options.retryAfterSeconds!==null&&(!Number.isSafeInteger(options.retryAfterSeconds)||options.retryAfterSeconds<0))throw new Error('INVALID_FAKE_RETRY_AFTER');
    this.#options=Object.freeze({...options,...(options.executionControls?{executionControls:normalizeCapabilities({authModes:['fake'],executionControls:options.executionControls}).executionControls!}: {})});
  }
  capabilities():Capabilities{return Object.freeze({streaming:true,cancel:true,nativeResume:false,usage:false,
    ...(this.#options.workflowEnforcement!==undefined?{workflowEnforcement:this.#options.workflowEnforcement}:{}),...(this.#options.executionControls?{executionControls:this.#options.executionControls}:{}),...(this.#options.ruleEnforcement!==undefined?{ruleEnforcement:this.#options.ruleEnforcement}:{}),structuredOutput:false,sandbox:false,authModes:Object.freeze(['fake'] as const)});}
  #profile(profile:ProfileReference):void{if(!validId(profile?.id)||profile.providerId!==this.providerId)throw new Error('INVALID_PROFILE_REFERENCE');}
  async authenticate(profile:ProfileReference):Promise<AuthResult>{
    this.#profile(profile);this.#authenticated.add(profile.id);return Object.freeze({authenticated:true,identityVerified:false});
  }
  async status(profile:ProfileReference):Promise<AccountStatus>{
    this.#profile(profile);const authenticated=this.#authenticated.has(profile.id);
    return Object.freeze({authenticated,identityVerified:false,status:authenticated?'ready':'signed_out'});
  }
  async waitForIdle(profile:ProfileReference,timeoutMs:number):Promise<boolean>{
    if(!validId(profile?.id)||profile.providerId!==this.providerId||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>10000)return false;
    const deadline=performance.now()+timeoutMs;
    while(this.#runs.size>0){
      if(performance.now()>=deadline)return false;await new Promise(resolve=>setTimeout(resolve,5));
    }return true;
  }
  async cancel(executionId:string):Promise<CancelResult>{
    const controller=this.#runs.get(executionId);controller?.abort();return {found:!!controller};
  }
  async *execute(request:ExecutionRequest):AsyncGenerator<AgentEvent>{
    if(request.workflow!==undefined){if(this.#options.workflowEnforcement!==true)throw Error('WORKFLOW_ENFORCEMENT_UNSUPPORTED');normalizeWorkflowCeiling(request.workflow);}
    if(request.rules!==undefined){if(this.#options.ruleEnforcement!==true)throw new Error('RULE_ENFORCEMENT_UNSUPPORTED');if(!request.rules||typeof request.rules!=='object')throw new Error('INVALID_RULE_REQUEST');verifyEffectivePin(request.rules,request.rules.hash);}
    const controls=request.controls===undefined?undefined:normalizeExecutionControls(request.controls);
    if(controls)requireExecutionControls(normalizeCapabilities({authModes:['fake'],executionControls:this.#options.executionControls??null}),controls);
    this.#profile(request.profile);
    if(!validId(request.executionId)||!(request.signal instanceof AbortSignal))throw new Error('INVALID_FAKE_REQUEST');
    if(this.#runs.has(request.executionId))throw new Error('DUPLICATE_EXECUTION');
    const local=new AbortController();this.#runs.set(request.executionId,local);
    const signal=AbortSignal.any([request.signal,local.signal]);let sequence=0;
    const envelope=():Envelope=>({executionId:request.executionId,sequence:++sequence,timestamp:new Date().toISOString()});
    try{
      yield {...envelope(),type:'started'};
      if(!this.#authenticated.has(request.profile.id)){yield {...envelope(),type:'error',code:'AUTH_REQUIRED'};return;}
      try{await delay(this.#options.scenario==='hang'?2147483647:this.#options.delayMs??1,undefined,{signal});}
      catch{yield {...envelope(),type:'error',code:'CANCELLED'};return;}
      switch(this.#options.scenario){
        case 'quota':yield {...envelope(),type:'error',code:'RATE_LIMIT',retryAfterSeconds:this.#options.retryAfterSeconds??null};return;
        case 'error':yield {...envelope(),type:'error',code:'PROVIDER_ERROR'};return;
        case 'throw':throw new Error('SYNTHETIC_PRIVATE_PROVIDER_DIAGNOSTIC');
        case 'abrupt':return;
        case 'malformed':yield {...envelope(),sequence:99,type:'message',text:'SYNTHETIC_INVALID_EVENT'};return;
      }
      yield {...envelope(),type:'message',text:controls?'FAKE_OUTPUT'.slice(0,controls.maxOutputTokens):'FAKE_OUTPUT'};
      if(signal.aborted){yield {...envelope(),type:'error',code:'CANCELLED'};return;}
      yield {...envelope(),type:'completed'};
    }finally{this.#runs.delete(request.executionId);}
  }
}
