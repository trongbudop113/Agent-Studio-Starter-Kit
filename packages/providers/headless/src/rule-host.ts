import type {Stats} from 'node:fs';
import {constants as C,openSync,closeSync,fstatSync,lstatSync,realpathSync,readdirSync,readSync,writeFileSync,fsyncSync} from 'node:fs';
import {isAbsolute,join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {compileHostInstructions} from '@agent-studio/rule-engine';
import type {EffectiveRules,Permissions,HostInstructionEnvelope,HostActionLedger,HostActionReservation} from '@agent-studio/rule-engine';
import {validId} from '@agent-studio/provider-sdk';
import {normalizeWorkflowCeiling} from '@agent-studio/provider-sdk';
import type {WorkflowExecutionCeiling} from '@agent-studio/provider-sdk';
export interface HostPolicy extends Permissions {readonly read:'deny'|'allow'}
interface Base {readonly executionId:string;readonly actionId:string}
export type HostAction=Base&(
 {readonly kind:'read';readonly path:string}|{readonly kind:'write';readonly path:string;readonly text:string}|
 {readonly kind:'command';readonly commandId:string}|{readonly kind:'network';readonly url:string}|{readonly kind:'merge'});
export type HostActionResult=Readonly<{kind:'read';text:string;sha256:string}|{kind:'write';bytes:number;sha256:string}|{kind:'command';exitCode:number}|{kind:'network';status:number}>;
export interface RuleHostOptions {
 readonly workflow?:WorkflowExecutionCeiling;
 readonly execution:Readonly<{executionId:string;projectId:string;taskId:string}>;readonly rules:EffectiveRules;readonly expectedHash:string;
 readonly ledger?:HostActionLedger;readonly requireDurableLedger?:boolean;readonly workspace:string;readonly tools?:'none'|'allowed';readonly policy:HostPolicy;readonly commandIds:readonly string[];readonly origins:readonly string[];readonly maxActions?:number;
 readonly command?:(commandId:string,signal:AbortSignal)=>Promise<{exitCode:number}>;
 readonly network?:(url:string,signal:AbortSignal)=>Promise<{status:number}>;
}
function keys(v:unknown,allowed:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw new Error('HOST_ACTION_INVALID');}
const hash=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex');
function protectedName(name:string):boolean{return /^\./.test(name)||/^(agents|claude|gemini)\.md$/i.test(name)||/(auth|credential|secret|token|cookie|session|config|password|private)/i.test(name);}
function relativePath(value:unknown):string{
 if(typeof value!=='string'||!value||value.length>512||value.split('/').some(part=>!part||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(part)||part.includes('..')||protectedName(part)))throw new Error('HOST_FILE_DENIED');return value;
}
function privateDir(path:string):Stats{
 for(let at=path;;at=dirname(at)){const s=lstatSync(at);if(s.isSymbolicLink()||!s.isDirectory())throw new Error('HOST_FILE_DENIED');if(dirname(at)===at)break;}
 const s=lstatSync(path);if(realpathSync(path)!==path||s.uid!==process.getuid?.()||(s.mode&0o077))throw new Error('HOST_FILE_DENIED');return s;
}
function httpsURL(text:unknown):URL{
 if(typeof text!=='string'||text.length>4096)throw new Error('HOST_NETWORK_DENIED');let url:URL;try{url=new URL(text);}catch{throw new Error('HOST_NETWORK_DENIED');}
 if(url.protocol!=='https:'||url.username||url.password||url.hash||url.href!==text)throw new Error('HOST_NETWORK_DENIED');return url;
}
/** Trusted host dispatcher. Filesystem checks are NOT an OS sandbox; injected
 * command/network handlers must respect signal and cannot bypass this boundary.
 * Action reservations are per-instance, never cross-restart exactly-once proof.
 */
export class RuleHostGateway {
 readonly #ledger:HostActionLedger|undefined;readonly #envelope:HostInstructionEnvelope;readonly #executionId:string;readonly #root:string;readonly #identity:Readonly<{ino:number;dev:number}>;
 readonly #tools:'none'|'allowed';readonly #policy:HostPolicy;readonly #commands:ReadonlySet<string>;readonly #origins:ReadonlySet<string>;readonly #max:number;
 readonly #command:RuleHostOptions['command'];readonly #network:RuleHostOptions['network'];readonly #ids=new Set<string>();readonly #effects=new Set<string>();#pending=0;#cleanupUnconfirmed=false;
 constructor(options:RuleHostOptions){
  if(options.requireDurableLedger!==undefined&&typeof options.requireDurableLedger!=='boolean')throw new Error('HOST_LEDGER_INVALID');
  if(options.ledger){if(typeof options.ledger.reserve!=='function'||typeof options.ledger.finish!=='function')throw new Error('HOST_LEDGER_INVALID');this.#ledger=Object.freeze({reserve:options.ledger.reserve.bind(options.ledger),finish:options.ledger.finish.bind(options.ledger)});}else this.#ledger=undefined;
  if(options.requireDurableLedger&&!this.#ledger)throw new Error('HOST_DURABLE_LEDGER_REQUIRED');
  keys(options.execution,['executionId','projectId','taskId']);if(![options.execution.executionId,options.execution.projectId,options.execution.taskId].every(validId))throw new Error('HOST_BINDING_INVALID');
  this.#envelope=compileHostInstructions(options.rules,options.expectedHash);if(this.#envelope.context.projectId!==options.execution.projectId||this.#envelope.context.taskId!==options.execution.taskId)throw new Error('HOST_BINDING_INVALID');this.#executionId=options.execution.executionId;
  this.#tools=options.tools===undefined?'none':options.tools;if(this.#tools!=='none'&&this.#tools!=='allowed')throw new Error('HOST_POLICY_INVALID');
  keys(options.policy,['read','network','write','commands','merge']);for(const k of ['read','network','write','commands'] as const)if(!['deny','allow'].includes(options.policy[k]))throw new Error('HOST_POLICY_INVALID');if(!['deny','approval-required'].includes(options.policy.merge))throw new Error('HOST_POLICY_INVALID');
  const ceiling=options.workflow===undefined?undefined:normalizeWorkflowCeiling(options.workflow);
  this.#policy=Object.freeze({read:options.policy.read,network:ceiling?.permissions.network==='deny'?'deny':options.policy.network,write:ceiling?.permissions.write==='deny'?'deny':options.policy.write,commands:ceiling?.permissions.commands==='deny'?'deny':options.policy.commands,merge:options.policy.merge});
  if(!Array.isArray(options.commandIds)||options.commandIds.length>128||options.commandIds.some(x=>!validId(x))||new Set(options.commandIds).size!==options.commandIds.length||!Array.isArray(options.origins)||options.origins.length>128||options.origins.some(x=>typeof x!=='string'))throw new Error('HOST_ALLOWLIST_INVALID');
  this.#commands=new Set(options.commandIds);const origins=options.origins.map(x=>{const url=httpsURL(x+'/');if(url.origin!==x)throw new Error('HOST_ALLOWLIST_INVALID');return x;});if(new Set(origins).size!==origins.length)throw new Error('HOST_ALLOWLIST_INVALID');this.#origins=new Set(origins);
  if(options.command!==undefined&&typeof options.command!=='function'||options.network!==undefined&&typeof options.network!=='function')throw new Error('HOST_HANDLER_INVALID');this.#command=options.command;this.#network=options.network;
  this.#max=options.maxActions??128;if(!Number.isSafeInteger(this.#max)||this.#max<1||this.#max>1000)throw new Error('HOST_ACTION_LIMIT');
  if(typeof options.workspace!=='string'||!isAbsolute(options.workspace))throw new Error('HOST_FILE_DENIED');this.#root=options.workspace;const root=privateDir(this.#root);this.#identity=Object.freeze({ino:root.ino,dev:root.dev});
  let entries=0;const preflight=(directory:string)=>{for(const name of readdirSync(directory)){if(++entries>5000)throw new Error('HOST_WORKSPACE_LIMIT');const s=lstatSync(join(directory,name));if(s.isSymbolicLink()||!s.isDirectory()&&!s.isFile()||s.isFile()&&s.nlink!==1)throw new Error('HOST_FILE_DENIED');if(!protectedName(name)&&s.isDirectory())preflight(join(directory,name));}};preflight(this.#root);
 }
 get durability():'persistent'|'memory-only'{return this.#ledger?'persistent':'memory-only';}
 get envelope():HostInstructionEnvelope{return this.#envelope;}
 get idle():boolean{return this.#pending===0&&!this.#cleanupUnconfirmed;}
 #check(signal:AbortSignal):void{if(!(signal instanceof AbortSignal))throw new Error('HOST_SIGNAL_INVALID');if(signal.aborted)throw new Error('HOST_ACTION_CANCELLED');}
 #path(path:string):string{
  const root=privateDir(this.#root);if(root.ino!==this.#identity.ino||root.dev!==this.#identity.dev)throw new Error('HOST_FILE_DENIED');const parts=path.split('/');let current=this.#root;
  for(const part of parts.slice(0,-1)){current=join(current,part);privateDir(current);}return join(current,parts.at(-1)!);
 }
 async dispatch(source:HostAction,signal:AbortSignal):Promise<HostActionResult>{
  this.#check(signal);if(this.#cleanupUnconfirmed)throw new Error('HOST_CLEANUP_UNCONFIRMED');if(this.#tools==='none')throw new Error('HOST_TOOLS_DISABLED');keys(source,['executionId','actionId','kind','path','text','commandId','url']);if(source.executionId!==this.#executionId||!validId(source.actionId))throw new Error('HOST_BINDING_INVALID');
  let action:HostAction;switch(source.kind){
   case 'read':keys(source,['executionId','actionId','kind','path']);action=Object.freeze({executionId:source.executionId,actionId:source.actionId,kind:'read',path:relativePath(source.path)});break;
   case 'write':keys(source,['executionId','actionId','kind','path','text']);if(typeof source.text!=='string'||Buffer.byteLength(source.text)>262144)throw new Error('HOST_ACTION_INVALID');action=Object.freeze({executionId:source.executionId,actionId:source.actionId,kind:'write',path:relativePath(source.path),text:source.text});break;
   case 'command':keys(source,['executionId','actionId','kind','commandId']);if(!validId(source.commandId))throw new Error('HOST_ACTION_INVALID');action=Object.freeze({executionId:source.executionId,actionId:source.actionId,kind:'command',commandId:source.commandId});break;
   case 'network':keys(source,['executionId','actionId','kind','url']);action=Object.freeze({executionId:source.executionId,actionId:source.actionId,kind:'network',url:httpsURL(source.url).href});break;
   case 'merge':keys(source,['executionId','actionId','kind']);action=Object.freeze({executionId:source.executionId,actionId:source.actionId,kind:'merge'});break;
   default:throw new Error('HOST_ACTION_INVALID');
  }
  if(this.#ids.has(action.actionId))throw new Error('HOST_ACTION_ALREADY_CONSUMED');if(this.#ids.size>=this.#max)throw new Error('HOST_ACTION_LIMIT');this.#ids.add(action.actionId);
  const {actionId:ignored,...payload}=action;void ignored;const effectHash=hash(JSON.stringify(payload));if(action.kind!=='read'&&this.#effects.has(effectHash))throw new Error('HOST_EFFECT_ALREADY_CONSUMED');if(action.kind!=='read')this.#effects.add(effectHash);
  this.#check(signal);if(action.kind==='merge')throw new Error('HOST_MERGE_APPROVAL_UNAVAILABLE');
  if(action.kind==='read'&&this.#policy.read!=='allow'||action.kind==='write'&&(this.#policy.write!=='allow'||this.#envelope.permissions.write!=='allow')||action.kind==='command'&&(this.#policy.commands!=='allow'||this.#envelope.permissions.commands!=='allow'||!this.#commands.has(action.commandId))||action.kind==='network'&&(this.#policy.network!=='allow'||this.#envelope.permissions.network!=='allow'||!this.#origins.has(new URL(action.url).origin)))throw new Error('HOST_PERMISSION_DENIED');
  if(action.kind==='command'&&!this.#command||action.kind==='network'&&!this.#network)throw new Error('HOST_ACTION_UNSUPPORTED');
  let reservation:HostActionReservation|undefined;
  if(this.#ledger&&action.kind!=='read'){const {executionId:ignoredExecution,...effect}=payload;void ignoredExecution;try{reservation=this.#ledger.reserve(Object.freeze({executionId:this.#executionId,actionId:action.actionId,effectiveHash:this.#envelope.effectiveHash,effectHash:hash(JSON.stringify(effect)),kind:action.kind}));if(!reservation||!/^[a-f0-9]{64}$/.test(reservation.intentHash))throw new Error();}catch{throw new Error('HOST_LEDGER_DENIED');}}
  this.#pending++;
  try{
   this.#check(signal);const result=await this.#perform(action,signal);if(signal.aborted)throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');
   if(reservation)try{this.#ledger!.finish(reservation,'completed');}catch{this.#cleanupUnconfirmed=true;throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');}
   return result;
  }catch(error){if(reservation)try{this.#ledger!.finish(reservation,'unknown');}catch{this.#cleanupUnconfirmed=true;}throw error;}finally{this.#pending--;}
 }
 async #perform(action:Exclude<HostAction,{kind:'merge'}>,signal:AbortSignal):Promise<HostActionResult>{

   if(action.kind==='read'||action.kind==='write'){
    let fd:number|undefined,created=false;try{
     const path=this.#path(action.path);if(action.kind==='read'){const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink())throw new Error();}
     fd=openSync(path,action.kind==='read'?C.O_RDONLY|C.O_NOFOLLOW|C.O_NONBLOCK:C.O_WRONLY|C.O_CREAT|C.O_EXCL|C.O_NOFOLLOW|C.O_NONBLOCK,0o600);if(action.kind==='write')created=true;const s=fstatSync(fd);if(!s.isFile()||s.nlink!==1||s.uid!==process.getuid?.()||(s.mode&0o077)||s.size>262144)throw new Error();this.#check(signal);
     if(action.kind==='read'){const buffer=Buffer.alloc(262145);let size=0;for(;;){const n=readSync(fd,buffer,size,buffer.length-size,size);size+=n;if(size>262144)throw new Error();if(!n)break;}const data=buffer.subarray(0,size);return Object.freeze({kind:'read',text:data.toString('utf8'),sha256:hash(data)});}
     writeFileSync(fd,action.text);fsyncSync(fd);return Object.freeze({kind:'write',bytes:Buffer.byteLength(action.text),sha256:hash(action.text)});
    }catch{throw new Error(created?'HOST_EFFECT_OUTCOME_UNKNOWN':'HOST_FILE_DENIED');}finally{if(fd!==undefined)try{closeSync(fd);}catch{this.#cleanupUnconfirmed=true;throw new Error(created?'HOST_EFFECT_OUTCOME_UNKNOWN':'HOST_FILE_DENIED');}}
   }
   if(action.kind==='command'){let result:{exitCode:number};try{result=await this.#command!(action.commandId,signal);}catch{throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');}if(signal.aborted)throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');try{keys(result,['exitCode']);if(!Number.isSafeInteger(result.exitCode)||result.exitCode<0||result.exitCode>255)throw new Error();return Object.freeze({kind:'command',exitCode:result.exitCode});}catch{throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');}}
   let result:{status:number};try{result=await this.#network!(action.url,signal);}catch{throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');}if(signal.aborted)throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');try{keys(result,['status']);if(!Number.isSafeInteger(result.status)||result.status<100||result.status>599)throw new Error();return Object.freeze({kind:'network',status:result.status});}catch{throw new Error('HOST_EFFECT_OUTCOME_UNKNOWN');}
 }
}
