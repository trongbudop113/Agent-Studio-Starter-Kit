import {spawn} from 'node:child_process';
import type {ChildProcessWithoutNullStreams} from 'node:child_process';

export type CodexFailure='PROCESS_CLOSED'|'RPC_ERROR'|'PROTOCOL_INVALID'|'BUFFER_LIMIT'|'REQUEST_TIMEOUT'|
  'REQUEST_CANCELLED'|'INVALID_LAUNCH'|'INVALID_PROFILE'|'ENFORCEMENT_UNVERIFIED'|'OFFICIAL_LOGIN_REQUIRED'|
  'LOGIN_FAILED'|'LOGIN_URL_REJECTED'|'EXECUTION_ALREADY_ACTIVE'|'UNSUPPORTED_PROTOCOL';
export class CodexError extends Error {
  constructor(readonly kind:CodexFailure,readonly numericCode:number|null=null){super(kind);this.name='CodexError';}
}
export interface Notification {readonly method:string;readonly params:Record<string,unknown>}
export interface RpcOptions {readonly signal?:AbortSignal;readonly timeoutMs?:number}
export interface RpcConnection {
  request(method:string,params:Record<string,unknown>,options?:RpcOptions):Promise<Record<string,unknown>>;
  notify(method:string,params:Record<string,unknown>):void;
  next(options?:RpcOptions):Promise<Notification>;
  close():Promise<boolean>;
}
export interface StdioLaunch {
  readonly executable:string;readonly args:readonly string[];readonly cwd:string;
  readonly env:Readonly<Record<string,string>>;readonly maxLineBytes?:number;
  readonly maxNotifications?:number;readonly maxQueueBytes?:number;readonly shutdownGraceMs?:number;
}
type Pending={resolve:(value:Record<string,unknown>)=>void;reject:(error:CodexError)=>void;cleanup:()=>void};
type Waiting={resolve:(value:Notification)=>void;reject:(error:CodexError)=>void;cleanup:()=>void};
function object(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
const allowedMethods=new Set(['initialize','account/read','account/login/start','account/login/cancel',
  'thread/start','thread/resume','turn/start','turn/interrupt']);
const notifications=new Set(['turn/started','turn/completed','item/started','item/completed','item/agentMessage/delta',
  'error','account/login/completed','account/updated','thread/tokenUsage/updated']);

export class StdioAppServer implements RpcConnection {
  readonly #child:ChildProcessWithoutNullStreams;
  readonly #pending=new Map<number,Pending>();
  readonly #queue:{value:Notification;bytes:number}[]=[];
  readonly #waiters:Waiting[]=[];
  readonly #limits:{line:number;count:number;bytes:number;grace:number};
  #buffer=Buffer.alloc(0);#queueBytes=0;#id=0;#failure:CodexError|undefined;
  #closing:Promise<boolean>|undefined;#exited=false;
  constructor(launch:StdioLaunch){
    const limit=(n:number|undefined,defaultValue:number,max:number)=>{
      const value=n??defaultValue;if(!Number.isSafeInteger(value)||value<1||value>max)throw new CodexError('INVALID_LAUNCH');return value;
    };
    this.#limits={line:limit(launch.maxLineBytes,2*1024*1024,8*1024*1024),count:limit(launch.maxNotifications,128,1024),
      bytes:limit(launch.maxQueueBytes,4*1024*1024,16*1024*1024),grace:limit(launch.shutdownGraceMs,500,2000)};
    if(!launch.executable.startsWith('/')||!launch.cwd.startsWith('/')||launch.args.some(a=>typeof a!=='string'||a.includes('\0')))
      throw new CodexError('INVALID_LAUNCH');
    // No shell, inherited env or extra credential-bearing file descriptors.
    this.#child=spawn(launch.executable,[...launch.args],{cwd:launch.cwd,env:{...launch.env},shell:false,
      detached:true,stdio:['pipe','pipe','pipe']});
    this.#child.stderr.resume(); // Never decode, retain or log provider diagnostics.
    this.#child.stdin.on('error',()=>this.#fail(new CodexError('PROCESS_CLOSED')));
    this.#child.stdout.on('data',(chunk:Buffer)=>this.#consume(chunk));
    this.#child.on('error',()=>this.#fail(new CodexError('PROCESS_CLOSED')));
    this.#child.on('exit',()=>{this.#exited=true;});
    this.#child.on('close',()=>this.#fail(new CodexError('PROCESS_CLOSED')));
  }
  #fail(error:CodexError):void{
    if(this.#failure)return;this.#failure=error;this.#buffer=Buffer.alloc(0);this.#queue.length=0;this.#queueBytes=0;
    for(const pending of this.#pending.values()){pending.cleanup();pending.reject(error);}this.#pending.clear();
    for(const waiting of this.#waiters.splice(0)){waiting.cleanup();waiting.reject(error);}
    if(error.kind==='BUFFER_LIMIT'||error.kind==='PROTOCOL_INVALID')void this.close();
  }
  #write(value:unknown):void{
    if(this.#failure||this.#closing)throw this.#failure??new CodexError('PROCESS_CLOSED');
    const line=JSON.stringify(value)+'\n';
    if(Buffer.byteLength(line)>this.#limits.line)throw new CodexError('BUFFER_LIMIT');
    this.#child.stdin.write(line);
  }
  #consume(chunk:Buffer):void{
    if(this.#failure)return;
    try{
      this.#buffer=Buffer.concat([this.#buffer,chunk]);
      while(true){
        const newline=this.#buffer.indexOf(10);if(newline<0)break;
        if(newline>this.#limits.line)throw new CodexError('BUFFER_LIMIT');
        const line=this.#buffer.subarray(0,newline);this.#buffer=this.#buffer.subarray(newline+1);
        if(!line.length)continue;
        let message:unknown;try{message=JSON.parse(line.toString('utf8'));}catch{throw new CodexError('PROTOCOL_INVALID');}
        if(!object(message))throw new CodexError('PROTOCOL_INVALID');
        if(typeof message['method']==='string'){
          if('id' in message){
            // No tool/approval/token-refresh server request is automatically approved.
            const id=message['id'];if(typeof id!=='string'&&typeof id!=='number')throw new CodexError('PROTOCOL_INVALID');
            this.#write({id,error:{code:-32601,message:'Unsupported server request'}});continue;
          }
          const method=message['method'];if(!notifications.has(method))continue;
          if(!object(message['params']))throw new CodexError('PROTOCOL_INVALID');
          const value={method,params:message['params']},waiting=this.#waiters.shift();
          if(waiting){waiting.cleanup();waiting.resolve(value);}
          else{
            const bytes=line.length;
            if(this.#queue.length>=this.#limits.count||this.#queueBytes+bytes>this.#limits.bytes)throw new CodexError('BUFFER_LIMIT');
            this.#queue.push({value,bytes});this.#queueBytes+=bytes;
          }
        }else{
          if(!Number.isSafeInteger(message['id']))throw new CodexError('PROTOCOL_INVALID');
          const pending=this.#pending.get(message['id'] as number);if(!pending)continue;
          this.#pending.delete(message['id'] as number);pending.cleanup();
          if('error' in message){
            const error=message['error'];pending.reject(new CodexError('RPC_ERROR',object(error)&&typeof error['code']==='number'?error['code']:null));
          }else if(object(message['result']))pending.resolve(message['result']);
          else pending.reject(new CodexError('PROTOCOL_INVALID'));
        }
      }
      if(this.#buffer.length>this.#limits.line)throw new CodexError('BUFFER_LIMIT');
    }catch(error){this.#fail(error instanceof CodexError?error:new CodexError('PROTOCOL_INVALID'));}
  }
  request(method:string,params:Record<string,unknown>,options:RpcOptions={}):Promise<Record<string,unknown>>{
    if(!allowedMethods.has(method))return Promise.reject(new CodexError('UNSUPPORTED_PROTOCOL'));
    if(method==='account/login/start'&&(params['type']!=='chatgpt'||Object.keys(params).some(k=>k!=='type')))
      return Promise.reject(new CodexError('UNSUPPORTED_PROTOCOL'));
    if(this.#failure)return Promise.reject(this.#failure);
    if(this.#pending.size>=16)return Promise.reject(new CodexError('BUFFER_LIMIT'));
    if(options.signal?.aborted)return Promise.reject(new CodexError('REQUEST_CANCELLED'));
    const id=++this.#id;
    return new Promise((resolve,reject)=>{
      const aborted=()=>{const pending=this.#pending.get(id);if(pending){this.#pending.delete(id);pending.cleanup();reject(new CodexError('REQUEST_CANCELLED'));}};
      const timer=setTimeout(()=>{this.#pending.delete(id);cleanup();reject(new CodexError('REQUEST_TIMEOUT'));},options.timeoutMs??15000);
      const cleanup=()=>{clearTimeout(timer);options.signal?.removeEventListener('abort',aborted);};
      this.#pending.set(id,{resolve,reject,cleanup});options.signal?.addEventListener('abort',aborted,{once:true});
      try{this.#write({id,method,params});}catch(error){this.#pending.delete(id);cleanup();reject(error instanceof CodexError?error:new CodexError('PROCESS_CLOSED'));}
    });
  }
  notify(method:string,params:Record<string,unknown>):void{
    if(method!=='initialized')throw new CodexError('UNSUPPORTED_PROTOCOL');this.#write({method,params});
  }
  next(options:RpcOptions={}):Promise<Notification>{
    if(this.#failure)return Promise.reject(this.#failure);
    if(options.signal?.aborted)return Promise.reject(new CodexError('REQUEST_CANCELLED'));
    const queued=this.#queue.shift();if(queued){this.#queueBytes-=queued.bytes;return Promise.resolve(queued.value);}
    if(this.#waiters.length)return Promise.reject(new CodexError('PROTOCOL_INVALID'));
    return new Promise((resolve,reject)=>{
      const remove=()=>{const index=this.#waiters.indexOf(waiter);if(index>=0)this.#waiters.splice(index,1);};
      const aborted=()=>{remove();cleanup();reject(new CodexError('REQUEST_CANCELLED'));};
      const timer=setTimeout(()=>{remove();cleanup();reject(new CodexError('REQUEST_TIMEOUT'));},options.timeoutMs??15000);
      const cleanup=()=>{clearTimeout(timer);options.signal?.removeEventListener('abort',aborted);};
      const waiter={resolve,reject,cleanup};this.#waiters.push(waiter);options.signal?.addEventListener('abort',aborted,{once:true});
    });
  }
  close():Promise<boolean>{
    if(this.#closing)return this.#closing;
    this.#fail(new CodexError('PROCESS_CLOSED'));
    this.#closing=(async()=>{
      const pause=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
      this.#child.stdin.end();await pause(this.#limits.grace);
      const pid=this.#child.pid;if(!pid)return this.#exited;
      const alive=()=>{try{process.kill(-pid,0);return true;}catch{return false;}};
      const kill=(signal:NodeJS.Signals)=>{try{process.kill(-pid,signal);}catch{/* group already gone */}};
      if(alive()){kill('SIGTERM');await pause(100);}
      if(alive()){kill('SIGKILL');await pause(100);}
      return !alive();
    })();return this.#closing;
  }
}
export async function initialize(connection:RpcConnection,options:RpcOptions={}):Promise<void>{
  await connection.request('initialize',{clientInfo:{name:'agent_studio',version:'0.1.0'},capabilities:{experimentalApi:true}},options);
  connection.notify('initialized',{});
}
