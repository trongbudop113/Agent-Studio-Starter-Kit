import {validId} from '@agent-studio/provider-sdk';
export const registryUuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
export interface RegistryMutation {readonly requestId:string;readonly entity:'role'|'agent';readonly action:'create'|'update'|'archive';readonly id:string|null;readonly revision:number;readonly name:string|null;readonly roleId:string|null;readonly roleRevision:number|null}
export interface RegistryEntity {readonly id:string;readonly name:string;readonly revision:number;readonly archived:boolean;readonly roleId:string|null}
export interface RegistryPlan {readonly projectId:string;readonly scope:'global';readonly request:RegistryMutation;readonly target:RegistryEntity|null;readonly selectedRole:RegistryEntity|null;readonly guardHash:string;readonly planHash:string}
export interface RegistryReceipt {readonly projectId:string;readonly request:RegistryMutation;readonly planHash:string;readonly after:RegistryEntity;readonly receiptHash:string}
export function registryExact(v:unknown,keys:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||Object.keys(v).some(k=>!keys.includes(k)))throw Error('REGISTRY_UI_INVALID');}
export const registryLabel=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=80&&!!v.trim()&&!/[\x00-\x1f\x7f\u0085\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(v)&&!Array.from(v).some(c=>{const n=c.codePointAt(0)!;return n>=0xd800&&n<=0xdfff;});
export const registryName=(v:unknown):v is string=>registryLabel(v)&&v.trim()===v;
export function normalizeRegistryMutation(raw:unknown):RegistryMutation{
 registryExact(raw,['requestId','entity','action','id','revision','name','roleId','roleRevision']);const v={...raw};if(!validId(v.requestId)||!['role','agent'].includes(v.entity as string)||!['create','update','archive'].includes(v.action as string)||!Number.isSafeInteger(v.revision))throw Error('REGISTRY_UI_INVALID');
 if(v.action==='create'?v.id!==null||v.revision!==0:!registryUuid(v.id)||Number(v.revision)<1)throw Error('REGISTRY_UI_INVALID');
 if(v.action==='archive'?v.name!==null:!registryName(v.name))throw Error('REGISTRY_UI_INVALID');
 if(v.entity==='agent'&&v.action!=='archive'){if(!registryUuid(v.roleId)||!Number.isSafeInteger(v.roleRevision)||Number(v.roleRevision)<1)throw Error('REGISTRY_UI_INVALID');}else if(v.roleId!==null||v.roleRevision!==null)throw Error('REGISTRY_UI_INVALID');
 return Object.freeze({requestId:v.requestId,entity:v.entity as RegistryMutation['entity'],action:v.action as RegistryMutation['action'],id:v.id as string|null,revision:Number(v.revision),name:v.name as string|null,roleId:v.roleId as string|null,roleRevision:v.roleRevision as number|null});
}
export function normalizeRegistryEntity(raw:unknown):RegistryEntity{registryExact(raw,['id','name','revision','archived','roleId']);const v={...raw};if(!registryUuid(v.id)||!registryLabel(v.name)||!Number.isSafeInteger(v.revision)||Number(v.revision)<1||typeof v.archived!=='boolean'||v.roleId!==null&&!registryUuid(v.roleId))throw Error('REGISTRY_UI_INVALID');return Object.freeze({id:v.id,name:v.name,revision:Number(v.revision),archived:v.archived,roleId:v.roleId as string|null});}
