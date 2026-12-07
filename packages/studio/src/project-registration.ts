import {validId} from '@agent-studio/provider-sdk';
import {normalizeStudioProjectView} from './index.js';
import type {StudioProjectView} from './index.js';
export const STUDIO_REGISTER_PROJECT_CHANNEL='studio:register-project' as const;
export interface StudioRegisterProjectRequest {readonly requestId:string;readonly name:string}
export type RegistrationError='INVALID_REQUEST'|'UNAVAILABLE'|'BUSY'|'CANCELLED'|'STALE'|'REGISTRATION_FAILED';
export type StudioRegisterProjectResponse=Readonly<{requestId:string;ok:true;data:StudioProjectView}|{requestId:string|null;ok:false;code:RegistrationError}>;
const errors:readonly RegistrationError[]=['INVALID_REQUEST','UNAVAILABLE','BUSY','CANCELLED','STALE','REGISTRATION_FAILED'];
function exact(v:unknown,keys:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||Object.keys(v).some(k=>!keys.includes(k)))throw Error('REGISTRATION_SCHEMA_INVALID');}
export function normalizeProjectRegistrationRequest(raw:unknown):StudioRegisterProjectRequest{
 exact(raw,['requestId','name']);const v={...raw};
 if(!validId(v.requestId)||typeof v.name!=='string'||v.name.length<1||v.name.length>128||v.name.trim()!==v.name||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(v.name)||Array.from(v.name).some(c=>{const n=c.codePointAt(0)!;return n>=0xd800&&n<=0xdfff;}))throw Error('REGISTRATION_SCHEMA_INVALID');
 return Object.freeze({requestId:v.requestId,name:v.name});
}
export function decodeProjectRegistrationRequest(wire:unknown):StudioRegisterProjectRequest{if(typeof wire!=='string'||Buffer.byteLength(wire)>2048)throw Error('REGISTRATION_SCHEMA_INVALID');return normalizeProjectRegistrationRequest(JSON.parse(wire));}
export const registrationFailure=(requestId:string|null,code:RegistrationError):StudioRegisterProjectResponse=>Object.freeze({requestId,ok:false,code});
/** Fixed metadata operation; no renderer-selected path, project, roots, or commands. */
export function createProjectRegistrationBridge(projectId:string,send:(channel:typeof STUDIO_REGISTER_PROJECT_CHANNEL,request:StudioRegisterProjectRequest)=>Promise<unknown>){
 if(!validId(projectId)||typeof send!=='function')throw Error('REGISTRATION_BRIDGE_INVALID');
 return Object.freeze({async registerProject(raw:StudioRegisterProjectRequest):Promise<StudioRegisterProjectResponse>{
  let request:StudioRegisterProjectRequest;try{request=normalizeProjectRegistrationRequest(raw);}catch{return registrationFailure(null,'INVALID_REQUEST');}
  try{const rawResponse=await send(STUDIO_REGISTER_PROJECT_CHANNEL,request);if(!rawResponse||typeof rawResponse!=='object')throw Error();const v={...rawResponse} as Record<string,unknown>;if(v.requestId!==request.requestId)throw Error();
   if(v.ok===false){exact(v,['requestId','ok','code']);if(!errors.includes(v.code as RegistrationError))throw Error();return registrationFailure(request.requestId,v.code as RegistrationError);}
   exact(v,['requestId','ok','data']);if(v.ok!==true)throw Error();const data=normalizeStudioProjectView(v.data,projectId);if(data.registration!=='registered'||data.name!==request.name||data.worktrees.length!==0)throw Error();return Object.freeze({requestId:request.requestId,ok:true,data});
  }catch{return registrationFailure(request.requestId,'REGISTRATION_FAILED');}
 }});
}
