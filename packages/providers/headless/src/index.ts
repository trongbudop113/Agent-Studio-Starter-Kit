import {validId} from '@agent-studio/provider-sdk';
import type {ProviderAdapter,Capabilities,AccountStatus,AuthResult,ProfileReference,ExecutionRequest,AgentEvent,CancelResult,ErrorCode} from '@agent-studio/provider-sdk';
import type {JsonObject,JsonProcess} from './process.js';
export {StdioJsonProcess} from './process.js';
export type {JsonObject,JsonProcess,JsonLaunch} from './process.js';
export interface HeadlessHost {
  // Trusted host must verify binary/config/policy/profile and official auth externally.
  open(profile:ProfileReference,prompt:string,signal:AbortSignal):Promise<JsonProcess>;
  waitForIdle?(profile:ProfileReference,timeoutMs:number):Promise<boolean>;
  status?(profile:ProfileReference):Promise<AccountStatus>;
  login?(profile:ProfileReference):Promise<AuthResult>;
}
export interface HeadlessOptions {readonly host:HeadlessHost;readonly policy:'verified'|'unverified';readonly timeoutMs?:number}
export type Dialect='claude-code'|'gemini';
const obj=(v:unknown):JsonObject=>v&&typeof v==='object'&&!Array.isArray(v)?v as JsonObject:{};
export class HeadlessAdapter implements ProviderAdapter {
  readonly providerId:Dialect;readonly #options:HeadlessOptions;
  readonly #runs=new Map<string,AbortController>();readonly #profiles=new Set<string>();
  constructor(providerId:Dialect,options:HeadlessOptions){
    if(!Number.isSafeInteger(options.timeoutMs??30000)||(options.timeoutMs??30000)<1||(options.timeoutMs??30000)>300000)throw new Error('INVALID_CLI_TIMEOUT');
    this.providerId=providerId;this.#options=Object.freeze({...options});
  }
  capabilities():Capabilities{return Object.freeze({streaming:true,cancel:true,nativeResume:false,usage:false,structuredOutput:false,sandbox:null,authModes:Object.freeze(['official-login'] as const)});}
  #profile(source:ProfileReference):ProfileReference{
    if(source?.providerId!==this.providerId||!validId(source.id))throw new Error('INVALID_PROFILE');return Object.freeze({id:source.id,providerId:source.providerId});
  }
  async status(source:ProfileReference):Promise<AccountStatus>{
    const profile=this.#profile(source);if(this.#options.policy!=='verified'||!this.#options.host.status)return {status:'unknown',authenticated:false,identityVerified:false};
    if(this.#profiles.has(profile.id))throw new Error('PROFILE_BUSY');this.#profiles.add(profile.id);
    try{
      const status=await this.#options.host.status(profile);
      if(!['ready','signed_out','unknown'].includes(status.status)||typeof status.authenticated!=='boolean'||typeof status.identityVerified!=='boolean'||status.authenticated!==(status.status==='ready')||status.identityVerified&&!status.authenticated)throw new Error();
      return {status:status.status,authenticated:status.authenticated,identityVerified:status.identityVerified};
    }catch{throw new Error('CLI_STATUS_FAILED');}finally{this.#profiles.delete(profile.id);}
  }
  async authenticate(source:ProfileReference):Promise<AuthResult>{
    const profile=this.#profile(source);
    // No custom OAuth UI, token mode or automatic API fallback. Host owns official flow.
    if(this.#options.policy!=='verified'||!this.#options.host.login)throw new Error('OFFICIAL_LOGIN_NOT_CONFIGURED');
    if(this.#profiles.has(profile.id))throw new Error('PROFILE_BUSY');this.#profiles.add(profile.id);
    try{await this.#options.host.login(profile);}catch{throw new Error('CLI_LOGIN_FAILED');}finally{this.#profiles.delete(profile.id);}
    const status=await this.status(profile);return {authenticated:status.authenticated,identityVerified:status.identityVerified};
  }
  async waitForIdle(profile:ProfileReference,timeoutMs:number):Promise<boolean>{
    if(!validId(profile?.id)||profile.providerId!==this.providerId||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>10000)return false;
    const reference=Object.freeze({id:profile.id,providerId:profile.providerId}),deadline=performance.now()+timeoutMs;
    while(this.#profiles.has(reference.id)){
      if(performance.now()>=deadline)return false;await new Promise(resolve=>setTimeout(resolve,5));
    }
    try{return this.#options.host.waitForIdle?await this.#options.host.waitForIdle(reference,Math.max(1,Math.ceil(deadline-performance.now())))===true:true;}
    catch{return false;}
  }
  async cancel(id:string):Promise<CancelResult>{const controller=this.#runs.get(id);if(!controller)return {found:false};controller.abort();return {found:true};}
  async *execute(source:ExecutionRequest):AsyncGenerator<AgentEvent>{
    if(source.workflow!==undefined)throw new Error('WORKFLOW_ENFORCEMENT_UNSUPPORTED');
    if(source.rules!==undefined)throw new Error('RULE_ENFORCEMENT_UNSUPPORTED');
    if(source.controls!==undefined)throw new Error('UNSUPPORTED_EXECUTION_CONTROLS');
    const profile=this.#profile(source.profile);
    if(!validId(source.executionId)||typeof source.input!=='string'||source.input.length>262144||!(source.signal instanceof AbortSignal))throw new Error('INVALID_EXECUTION_REQUEST');
    const id=source.executionId,prompt=source.input,caller=source.signal;
    if(this.#runs.has(id)||this.#profiles.has(profile.id))throw new Error('PROFILE_BUSY');
    const controller=new AbortController();this.#runs.set(id,controller);this.#profiles.add(profile.id);
    let timedOut=false;
    const signal=AbortSignal.any([caller,controller.signal]),timer=setTimeout(()=>{if(!signal.aborted){timedOut=true;controller.abort();}},this.#options.timeoutMs??30000);
    let sequence=0,process:JsonProcess|undefined,closed=false,terminal=false,initialized=false,session:string|undefined;
    const envelope=()=>({executionId:id,sequence:++sequence,timestamp:new Date().toISOString()});
    const failure=(code:ErrorCode):AgentEvent=>({...envelope(),type:'error',code,...(code==='RATE_LIMIT'?{retryAfterSeconds:null}:{})});
    try{
      yield {...envelope(),type:'started'};
      if(this.#options.policy!=='verified')throw new Error('POLICY_UNVERIFIED');
      if(signal.aborted)throw new Error('CLI_CANCELLED');
      process=await this.#options.host.open(profile,prompt,signal);
      for(;;){
        const event=await process.next(signal);if(!event)break;
        const type=event['type'];if(typeof type!=='string')throw new Error('CLI_PROTOCOL_ERROR');
        if(terminal)throw new Error('CLI_AFTER_RESULT');
        if(this.providerId==='gemini'){
          if(initialized&&event['session_id']!==undefined&&event['session_id']!==session)throw new Error('CLI_SCOPE_MISMATCH');
          if(type==='init'){
            if(initialized||!validId(event['session_id']))throw new Error();initialized=true;session=event['session_id'];
          }else if(!initialized)throw new Error();
          else if(type==='message'){
            if(event['role']==='assistant'){
              if(typeof event['content']!=='string'||event['content'].length>131072)throw new Error();
              yield {...envelope(),type:'message',text:event['content']};
            }else if(event['role']!=='user')throw new Error();
          }else if(type==='result'){
            if(event['status']!=='success'){yield failure('PROVIDER_ERROR');return;}terminal=true;
          }else if(type==='error'){
            // Official Gemini error/result schema does not promise a rate-limit code.
            // No inference from arbitrary message text or undocumented code fields.
            if(event['severity']==='warning')continue;yield failure('PROVIDER_ERROR');return;
          }else if(type==='tool_use'||type==='tool_result')throw new Error('TOOLS_NOT_SUPPORTED');
          else throw new Error();
        }else{
          if(event['parent_tool_use_id']!=null)continue; // never leak subagent text/thinking
          if(type==='system'&&event['subtype']==='api_retry'){
            if(!initialized||event['session_id']!==session)throw new Error('CLI_SCOPE_MISMATCH');
            yield failure(event['error']==='rate_limit'||event['error_status']===429?'RATE_LIMIT':event['error']==='authentication_failed'||event['error_status']===401?'AUTH_REQUIRED':'PROVIDER_ERROR');return;
          }
          if(type==='system'&&event['subtype']==='init'){
            if(initialized||!validId(event['session_id']))throw new Error();initialized=true;session=event['session_id'];
          }else if(!initialized)throw new Error();
          else if(event['session_id']!==session)throw new Error('CLI_SCOPE_MISMATCH');
          else if(type==='stream_event'){
            const inner=obj(event['event']),delta=obj(inner['delta']);
            if(inner['type']==='content_block_start'&&obj(inner['content_block'])['type']==='tool_use')throw new Error('TOOLS_NOT_SUPPORTED');
            if(delta['type']==='text_delta'){
              if(inner['type']!=='content_block_delta')throw new Error('CLI_PROTOCOL_ERROR');
              if(typeof delta['text']!=='string'||delta['text'].length>131072)throw new Error();yield {...envelope(),type:'message',text:delta['text']};
            }
          }else if(type==='result'){
            if(event['is_error']!==false||event['subtype']!=='success'){yield failure('PROVIDER_ERROR');return;}terminal=true;
          }else if(type==='assistant'){
            const content=obj(event['message'])['content'];
            if(Array.isArray(content)&&content.some(block=>obj(block)['type']==='tool_use'))throw new Error('TOOLS_NOT_SUPPORTED');
          }else if(type!=='user')throw new Error();
        }
      }
      if(!terminal||!await process.success())throw new Error('CLI_INCOMPLETE');
      closed=await process.close();if(!closed)throw new Error('CLI_CLEANUP_FAILED');
      yield {...envelope(),type:'completed'};
    }catch{yield failure(timedOut?'DEADLINE_EXCEEDED':signal.aborted?'CANCELLED':'PROVIDER_ERROR');}
    finally{
      clearTimeout(timer);if(process&&!closed)closed=await process.close().catch(()=>false);
      this.#runs.delete(id);if(!process||closed)this.#profiles.delete(profile.id);
    }
  }
}
export {ManagedCliHost} from './managed.js';
export type {ManagedCliProfile,ManagedCliOptions} from './managed.js';
export {RuleHostGateway} from './rule-host.js';
export type {RuleHostOptions,HostPolicy,HostAction,HostActionResult} from './rule-host.js';
