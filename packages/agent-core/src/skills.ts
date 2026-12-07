/** Immutable instruction data only. Catalog/profile callers do not gain execution authority. */
import {createHash} from 'node:crypto';
import {types} from 'node:util';
export interface SkillInput {readonly id:string;readonly version:number;readonly name:string;readonly kind:'instruction';readonly sourceRef:string;readonly roleIds:readonly string[];readonly text:string}
export interface SkillVersion extends SkillInput {readonly hash:string}
export interface SkillRef {readonly skillId:string;readonly version:number;readonly hash:string}
export interface SkillCatalog {readonly schemaVersion:1;readonly skills:readonly SkillVersion[];readonly hash:string}
export interface RoleSkillProfile {readonly roleId:string;readonly version:number;readonly purpose:string;readonly skills:readonly SkillRef[];readonly hash:string}
export interface SkillContext {readonly projectId:string;readonly runId:string;readonly taskId:string;readonly taskHash:string;readonly agentId:string;readonly roleId:string}
export interface SkillPin {readonly schemaVersion:1;readonly context:SkillContext;readonly catalog:SkillCatalog;readonly profile:RoleSkillProfile;readonly selected:readonly SkillRef[];readonly hash:string}
const sha=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(v);
const digest=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const version=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1;
function record(v:unknown,names:readonly string[]):asserts v is Record<string,unknown>{
 if(types.isProxy(v)||!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v)))throw Error('SKILL_RECORD_INVALID');
 const keys=Reflect.ownKeys(v);if(keys.length!==names.length||keys.some(k=>typeof k!=='string'||!names.includes(k)))throw Error('SKILL_FIELDS_INVALID');
 for(const key of names){const d=Object.getOwnPropertyDescriptor(v,key);if(!d||!('value'in d)||!d.enumerable)throw Error('SKILL_DATA_REQUIRED');}
}
function list<T>(v:unknown,max:number,clean:(v:unknown)=>T):T[]{
 if(types.isProxy(v)||!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length>max||Reflect.ownKeys(v).length!==v.length+1)throw Error('SKILL_LIST_INVALID');
 const result:T[]=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!('value'in d)||!d.enumerable)throw Error('SKILL_LIST_INVALID');result.push(clean(d.value));}return result;
}
function text(v:unknown,max:number):string{if(typeof v!=='string'||v.length>max||!v.trim()||v.includes('\0')||Buffer.byteLength(v)>max)throw Error('SKILL_TEXT_INVALID');return v;}
function identifier(v:unknown):string{if(!id(v))throw Error('SKILL_ID_INVALID');return v;}
function reference(v:unknown):SkillRef{record(v,['skillId','version','hash']);if(!id(v['skillId'])||!version(v['version'])||!digest(v['hash']))throw Error('SKILL_REFERENCE_INVALID');return Object.freeze({skillId:v['skillId'],version:v['version'],hash:v['hash']});}
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
export function createSkillVersion(input:unknown):SkillVersion{
 record(input,['id','version','name','kind','sourceRef','roleIds','text']);if(!id(input['id'])||!version(input['version'])||input['kind']!=='instruction')throw Error('SKILL_VERSION_INVALID');
 const roles=list(input['roleIds'],64,identifier).sort(compare);if(!roles.length||new Set(roles).size!==roles.length)throw Error('SKILL_ROLES_INVALID');
 const body={id:input['id'],version:input['version'],name:text(input['name'],256),kind:'instruction' as const,sourceRef:text(input['sourceRef'],512),roleIds:Object.freeze(roles),text:text(input['text'],16384)};
 return Object.freeze({...body,hash:sha(body)});
}
export function verifySkillVersion(value:unknown):SkillVersion{record(value,['id','version','name','kind','sourceRef','roleIds','text','hash']);const {hash,...body}=value,skill=createSkillVersion(body);if(!digest(hash)||hash!==skill.hash)throw Error('SKILL_HASH_MISMATCH');return skill;}
export function createSkillCatalog(source:unknown):SkillCatalog{
 const skills=list(source,128,verifySkillVersion).sort((a,b)=>compare(a.id,b.id)||a.version-b.version);if(new Set(skills.map(s=>s.id+':'+s.version)).size!==skills.length)throw Error('SKILL_CATALOG_DUPLICATE');
 const body={schemaVersion:1 as const,skills:Object.freeze(skills)};if(Buffer.byteLength(JSON.stringify(body))>196608)throw Error('SKILL_CATALOG_LIMIT');return Object.freeze({...body,hash:sha(body)});
}
export function verifySkillCatalog(value:unknown):SkillCatalog{record(value,['schemaVersion','skills','hash']);if(value['schemaVersion']!==1)throw Error('SKILL_CATALOG_SCHEMA');const catalog=createSkillCatalog(value['skills']);if(value['hash']!==catalog.hash)throw Error('SKILL_CATALOG_CHANGED');return catalog;}
export function createRoleSkillProfile(input:unknown,source:SkillCatalog):RoleSkillProfile{
 record(input,['roleId','version','purpose','skills']);if(!id(input['roleId'])||!version(input['version']))throw Error('SKILL_PROFILE_INVALID');const catalog=verifySkillCatalog(source);
 const skills=list(input['skills'],32,reference).sort((a,b)=>compare(a.skillId,b.skillId));if(new Set(skills.map(s=>s.skillId)).size!==skills.length)throw Error('SKILL_PROFILE_AMBIGUOUS');
 for(const ref of skills){const skill=catalog.skills.find(s=>s.id===ref.skillId&&s.version===ref.version&&s.hash===ref.hash);if(!skill||!skill.roleIds.includes(input['roleId']))throw Error('SKILL_PROFILE_NOT_ALLOWED');}
 const body={roleId:input['roleId'],version:input['version'],purpose:text(input['purpose'],4096),skills:Object.freeze(skills)};return Object.freeze({...body,hash:sha(body)});
}
export function verifyRoleSkillProfile(value:unknown,catalog:SkillCatalog):RoleSkillProfile{record(value,['roleId','version','purpose','skills','hash']);const {hash,...body}=value,profile=createRoleSkillProfile(body,catalog);if(hash!==profile.hash)throw Error('SKILL_PROFILE_CHANGED');return profile;}
function context(input:unknown):SkillContext{record(input,['projectId','runId','taskId','taskHash','agentId','roleId']);for(const key of ['projectId','runId','taskId','agentId','roleId'])if(!id(input[key]))throw Error('SKILL_CONTEXT_INVALID');if(!digest(input['taskHash']))throw Error('SKILL_CONTEXT_INVALID');return Object.freeze({projectId:input['projectId'] as string,runId:input['runId'] as string,taskId:input['taskId'] as string,taskHash:input['taskHash'],agentId:input['agentId'] as string,roleId:input['roleId'] as string});}
/** Explicit requested IDs only: no auto-latest, account rotation, tool dispatch or permission derivation. */
export function pinSkills(source:SkillCatalog,profileInput:RoleSkillProfile,sourceContext:SkillContext,requested:readonly string[]):SkillPin{
 const catalog=verifySkillCatalog(source),profile=verifyRoleSkillProfile(profileInput,catalog),bound=context(sourceContext);if(profile.roleId!==bound.roleId)throw Error('SKILL_ROLE_MISMATCH');
 const ids=list(requested,32,identifier).sort(compare);if(new Set(ids).size!==ids.length)throw Error('SKILL_SELECTION_DUPLICATE');let bytes=0;
 const selected=ids.map(id=>{const ref=profile.skills.find(s=>s.skillId===id);if(!ref)throw Error('SKILL_SELECTION_NOT_ALLOWED');const skill=catalog.skills.find(s=>s.id===ref.skillId&&s.version===ref.version&&s.hash===ref.hash)!;bytes+=Buffer.byteLength(skill.text);return ref;});
 if(bytes>65536)throw Error('SKILL_INSTRUCTION_BUDGET');const body={schemaVersion:1 as const,context:bound,catalog,profile,selected:Object.freeze(selected)};
 if(Buffer.byteLength(JSON.stringify(body))>262144)throw Error('SKILL_PIN_LIMIT');return Object.freeze({...body,hash:sha(body)});
}
export function verifySkillPin(value:unknown,expectedHash:string,expectedContext:SkillContext):SkillPin{
 record(value,['schemaVersion','context','catalog','profile','selected','hash']);if(value['schemaVersion']!==1||!digest(expectedHash))throw Error('SKILL_PIN_INVALID');
 const selected=list(value['selected'],32,reference),actual=pinSkills(verifySkillCatalog(value['catalog']),value['profile'] as RoleSkillProfile,context(value['context']),selected.map(s=>s.skillId));
 if(actual.hash!==value['hash']||actual.hash!==expectedHash||JSON.stringify(actual.selected)!==JSON.stringify(selected)||JSON.stringify(actual.context)!==JSON.stringify(context(expectedContext)))throw Error('SKILL_PIN_MISMATCH');return actual;
}
