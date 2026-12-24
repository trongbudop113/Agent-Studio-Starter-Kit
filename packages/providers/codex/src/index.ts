import {validId} from '@agent-studio/provider-sdk';
import type {AccountStatus,AgentEvent,AuthResult,Capabilities,CancelResult,ErrorCode,ExecutionRequest,ProfileReference,ProviderAdapter} from '@agent-studio/provider-sdk';
import {CodexError,initialize} from './transport.js';
import type {RpcConnection,Notification,CodexFailure} from './transport.js';
import type {CodexFactory} from './factory.js';
export {CodexError,StdioAppServer,initialize} from './transport.js';
export type {RpcConnection,StdioLaunch,Notification} from './transport.js';
import {ManagedCodexFactory} from './factory.js';
export {ManagedCodexFactory};
export type {CodexFactory,CodexProfile,CodexConnection,ManagedCodexOptions} from './factory.js';

type Run={controller:AbortController;client?:RpcConnection;thread?:string;turn?:string;started:boolean;interrupt?:Promise<void>};
function object(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
async function bounded<T>(promise:Promise<T>,timeoutMs:number):Promise<T>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{return await Promise.race([promise,new Promise<T>((_,reject)=>{timer=setTimeout(()=>reject(new CodexError('REQUEST_TIMEOUT')),timeoutMs);})]);}
  finally{if(timer)clearTimeout(timer);}
}
function accountStatus(value:Record<string,unknown>):AccountStatus{
  const account=value['account'];
  if(!object(account))return {authenticated:false,identityVerified:false,status:'signed_out'};
  if(account['type']!=='chatgpt')return {authenticated:false,identityVerified:false,status:'unknown'};
  return {authenticated:true,identityVerified:['email','id','accountId'].some(key=>typeof account[key]==='string'&&account[key].length>0),status:'ready'};
}
function providerError(error:unknown):{code:ErrorCode;retryAfterSeconds?:number|null}{
  const e=object(error)?error:{},info=e['codexErrorInfo'];
  const kind=typeof info==='string'?info:object(info)?info['type']:null;
  if(kind==='usageLimitExceeded'||kind==='rateLimitExceeded'||e['httpStatusCode']===429){
    const seconds=e['retryAfterSeconds'];return {code:'RATE_LIMIT',retryAfterSeconds:typeof seconds==='number'&&Number.isSafeInteger(seconds)&&seconds>=0?seconds:null};
  }
  if(kind==='unauthorized'||e['httpStatusCode']===401)return {code:'AUTH_REQUIRED'};
  return {code:'PROVIDER_ERROR'};
}
export interface CodexAdapterOptions {
  readonly factory:CodexFactory;
  readonly openOfficialLogin?:(url:string)=>Promise<void>;
  readonly loginTimeoutMs?:number;readonly notificationTimeoutMs?:number;
}
export class CodexAdapter implements ProviderAdapter {
  readonly providerId='codex';readonly #options:CodexAdapterOptions;
  readonly #runs=new Map<string,Run>();readonly #sessions=new Map<string,string>();
  readonly #failures=new Map<string,CodexFailure>();
  readonly #profileRuns=new Set<string>();
  constructor(options:CodexAdapterOptions){
    for(const value of [options.loginTimeoutMs??180000,options.notificationTimeoutMs??30000])
      if(!Number.isSafeInteger(value)||value<1||value>300000)throw new CodexError('INVALID_LAUNCH');
    this.#options=Object.freeze({...options});
  }
  capabilities():Capabilities{
    const protocol=this.#options.factory.protocol;
    return Object.freeze({streaming:protocol.streaming,cancel:protocol.cancel,nativeResume:protocol.nativeResume,
      usage:false,structuredOutput:false,sandbox:this.#options.factory instanceof ManagedCodexFactory && this.#options.factory.sandboxVerified?true:null,authModes:Object.freeze(['official-login'] as const)});
  }
  async #open(profile:ProfileReference){
    if(profile?.providerId!=='codex'||!validId(profile.id))throw new CodexError('INVALID_PROFILE');
    try{return await this.#options.factory.open(Object.freeze({id:profile.id,providerId:profile.providerId}));}
    catch(error){throw error instanceof CodexError?error:new CodexError('INVALID_PROFILE');}
  }
  async #close(connection:RpcConnection):Promise<boolean>{
    try{return await bounded(connection.close(),1500);}catch{return false;}
  }
  #admit(profile:ProfileReference):ProfileReference{
    if(profile?.providerId!=='codex'||!validId(profile.id))throw new CodexError('INVALID_PROFILE');
    if(this.#profileRuns.has(profile.id))throw new CodexError('EXECUTION_ALREADY_ACTIVE');
    this.#profileRuns.add(profile.id);
    return Object.freeze({id:profile.id,providerId:profile.providerId});
  }
  async status(source:ProfileReference):Promise<AccountStatus>{
    const profile=this.#admit(source);let connection:RpcConnection|undefined;
    try{connection=(await this.#open(profile)).connection;await initialize(connection);return accountStatus(await connection.request('account/read',{refreshToken:false}));}
    catch(error){throw error instanceof CodexError?error:new CodexError('PROTOCOL_INVALID');}
    finally{if(!connection||await this.#close(connection))this.#profileRuns.delete(profile.id);else throw new CodexError('PROCESS_CLOSED');}
  }
  async authenticate(source:ProfileReference):Promise<AuthResult>{
    const profile=this.#admit(source);let connection:RpcConnection|undefined;
    let loginId:string|undefined;
    const deadline=performance.now()+(this.#options.loginTimeoutMs??180000);
    try{
      connection=(await this.#open(profile)).connection;
      await initialize(connection);
      const existing=accountStatus(await connection.request('account/read',{refreshToken:false}));
      if(existing.authenticated)return {authenticated:true,identityVerified:existing.identityVerified};
      if(existing.status==='unknown')throw new CodexError('UNSUPPORTED_PROTOCOL');
      if(!this.#options.openOfficialLogin)throw new CodexError('OFFICIAL_LOGIN_REQUIRED');
      const login=await connection.request('account/login/start',{type:'chatgpt'});
      if(typeof login['loginId']!=='string'||!validId(login['loginId'])||typeof login['authUrl']!=='string')throw new CodexError('PROTOCOL_INVALID');
      loginId=login['loginId'];let url:URL;
      try{url=new URL(login['authUrl']);}catch{throw new CodexError('LOGIN_URL_REJECTED');}
      if(url.origin!=='https://auth.openai.com'||url.pathname!=='/oauth/authorize'||url.username||url.password||url.hash)
        throw new CodexError('LOGIN_URL_REJECTED');
      // Only the trusted browser opener receives this transient OAuth URL. No token mode.
      await bounded(this.#options.openOfficialLogin(url.href),Math.max(1,Math.ceil(deadline-performance.now())));
      while(performance.now()<deadline){
        const event=await connection.next({timeoutMs:Math.max(1,Math.ceil(deadline-performance.now()))});
        if(event.method==='account/login/completed'&&event.params['loginId']===loginId){
          if(event.params['success']!==true)throw new CodexError('LOGIN_FAILED');
          const verified=accountStatus(await connection.request('account/read',{refreshToken:false}));
          if(!verified.authenticated)throw new CodexError('LOGIN_FAILED');
          loginId=undefined;return {authenticated:true,identityVerified:verified.identityVerified};
        }
      }throw new CodexError('REQUEST_TIMEOUT');
    }catch(error){throw error instanceof CodexError?error:new CodexError('LOGIN_FAILED');
    }finally{
      if(loginId&&connection){try{await connection.request('account/login/cancel',{loginId},{timeoutMs:200});}catch{/* no raw auth diagnostics */}}
      if(!connection||await this.#close(connection))this.#profileRuns.delete(profile.id);else throw new CodexError('PROCESS_CLOSED');
    }
  }
  sessionReference(executionId:string):string|undefined{return this.#sessions.get(executionId);}
  failureReason(executionId:string):CodexFailure|undefined{return this.#failures.get(executionId);}
  async #interrupt(run:Run):Promise<void>{
    if(!run.client||!run.thread||!run.turn||!run.started)return;
    run.interrupt??=run.client.request('turn/interrupt',{threadId:run.thread,turnId:run.turn},{timeoutMs:200}).then(()=>{},()=>{});
    await run.interrupt;
  }
  async waitForIdle(profile:ProfileReference,timeoutMs:number):Promise<boolean>{
    if(!validId(profile?.id)||profile.providerId!==this.providerId||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>10000)return false;
    const deadline=performance.now()+timeoutMs;
    while(this.#profileRuns.has(profile.id)){
      if(performance.now()>=deadline)return false;await new Promise(resolve=>setTimeout(resolve,5));
    }return true;
  }
  async cancel(executionId:string):Promise<CancelResult>{
    const run=this.#runs.get(executionId);if(!run)return {found:false};
    run.controller.abort();void this.#interrupt(run);return {found:true};
  }
  execute(request:ExecutionRequest):AsyncIterable<AgentEvent>{return this.#execute(request);}
  resumeNative(sessionId:string,request:ExecutionRequest):AsyncIterable<AgentEvent>{
    if(!this.capabilities().nativeResume||!validId(sessionId))throw new CodexError('UNSUPPORTED_PROTOCOL');
    return this.#execute(request,sessionId);
  }
  async *#execute(source:ExecutionRequest,resume?:string):AsyncGenerator<AgentEvent>{
    if(source.workflow!==undefined)throw new Error('WORKFLOW_ENFORCEMENT_UNSUPPORTED');
    if(source.rules!==undefined)throw new Error('RULE_ENFORCEMENT_UNSUPPORTED');
    if(source.controls!==undefined)throw new Error('UNSUPPORTED_EXECUTION_CONTROLS');
    if(!validId(source.executionId)||source.profile?.providerId!=='codex'||!validId(source.profile.id)||!(source.signal instanceof AbortSignal)||typeof source.input!=='string'||source.input.length>262144)
      throw new CodexError('INVALID_PROFILE');
    const request:ExecutionRequest=Object.freeze({executionId:source.executionId,taskId:source.taskId,agentId:source.agentId,projectId:source.projectId,
      bindingId:source.bindingId,profile:Object.freeze({id:source.profile.id,providerId:source.profile.providerId}),input:source.input,signal:source.signal});
    if(this.#runs.has(request.executionId)||this.#profileRuns.has(request.profile.id))throw new CodexError('EXECUTION_ALREADY_ACTIVE');
    const run:Run={controller:new AbortController(),started:false};this.#runs.set(request.executionId,run);
    this.#profileRuns.add(request.profile.id);
    const signal=AbortSignal.any([request.signal,run.controller.signal]);let sequence=0,finished=false;
    const envelope=()=>({executionId:request.executionId,sequence:++sequence,timestamp:new Date().toISOString()});
    try{
      yield {...envelope(),type:'started'};
      if(signal.aborted){yield {...envelope(),type:'error',code:'CANCELLED'};return;}
      const opened=await this.#open(request.profile),client=opened.connection;run.client=client;
      await initialize(client,{signal});
      const auth=accountStatus(await client.request('account/read',{refreshToken:false},{signal}));
      if(!auth.authenticated){yield {...envelope(),type:'error',code:'AUTH_REQUIRED'};return;}
      const response=await client.request(resume?'thread/resume':'thread/start',{
        ...(resume?{threadId:resume}:{}),cwd:opened.workspace,approvalPolicy:'never'},{signal});
      const provenance=response['activePermissionProfile'],thread=response['thread'];
      if(response['approvalPolicy']!=='never'||!object(provenance)||provenance['id']!==opened.permissionProfile)
        throw new CodexError('ENFORCEMENT_UNVERIFIED');
      if(!object(thread)||!validId(thread['id'])||resume&&thread['id']!==resume)throw new CodexError('PROTOCOL_INVALID');
      run.thread=thread['id'];this.#sessions.set(request.executionId,run.thread);
      while(this.#sessions.size>100)this.#sessions.delete(this.#sessions.keys().next().value!);
      const started=await client.request('turn/start',{threadId:run.thread,input:[{type:'text',text:request.input}]},{signal});
      const turn=started['turn'];if(!object(turn)||!validId(turn['id']))throw new CodexError('PROTOCOL_INVALID');run.turn=turn['id'];
      while(!finished){
        const event:Notification=await client.next({signal,timeoutMs:this.#options.notificationTimeoutMs??30000});
        const p=event.params;
        if(p['threadId']!==run.thread)continue;
        const nestedTurn=object(p['turn'])?p['turn']:undefined;
        if(event.method==='turn/started'||event.method==='turn/completed'){
          if(nestedTurn?.['id']!==run.turn)continue;
        }else if(p['turnId']!==run.turn)continue;
        if(event.method==='turn/started'){run.started=true;continue;}
        if(event.method==='item/agentMessage/delta'){
          if(typeof p['delta']!=='string'||p['delta'].length>131072)throw new CodexError('PROTOCOL_INVALID');
          yield {...envelope(),type:'message',text:p['delta']};
        }else if(event.method==='error'){
          yield {...envelope(),type:'error',...providerError(p['error'])};return;
        }else if(event.method==='turn/completed'){
          const status=nestedTurn?.['status'];
          if(status==='completed'){
            if(!await this.#close(client))throw new CodexError('PROCESS_CLOSED');
            delete run.client;finished=true;yield {...envelope(),type:'completed'};
          }
          else{yield {...envelope(),type:'error',...(status==='interrupted'?{code:'CANCELLED' as const}:providerError(nestedTurn?.['error']))};return;}
        }else if(event.method==='item/started'||event.method==='item/completed'){
          const item=p['item'];if(!object(item)||typeof item['type']!=='string')throw new CodexError('PROTOCOL_INVALID');
          const kind=item['type'];if(['userMessage','agentMessage','reasoning','plan'].includes(kind))continue;
          if(!['commandExecution','fileChange','mcpToolCall','dynamicToolCall','webSearch','imageGeneration'].includes(kind))throw new CodexError('UNSUPPORTED_PROTOCOL');
          if(event.method==='item/started')yield {...envelope(),type:'tool_request',toolName:kind,arguments:{}};
          else yield {...envelope(),type:'tool_result',succeeded:item['status']==='completed'};
        }
      }
    }catch(error){
      this.#failures.set(request.executionId,error instanceof CodexError?error.kind:'PROTOCOL_INVALID');
      while(this.#failures.size>100)this.#failures.delete(this.#failures.keys().next().value!);
      yield {...envelope(),type:'error',code:signal.aborted?'CANCELLED':'PROVIDER_ERROR'};
    }finally{
      if(!finished)await this.#interrupt(run);
      const closed=!run.client||await this.#close(run.client);
      this.#runs.delete(request.executionId);
      if(closed)this.#profileRuns.delete(request.profile.id); // failed cleanup leaves profile fail-closed
    }
  }
}
