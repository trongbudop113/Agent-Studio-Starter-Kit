import {createHash} from 'node:crypto';
export type RuleScope=Readonly<{type:'global'}|{type:'project'|'role'|'workflow'|'task';id:string}>;
export interface RuleInput {readonly id:string;readonly version:number;readonly scope:RuleScope;readonly kind:'instruction'|'permission';readonly key:string;readonly value:string;readonly mandatory:boolean;readonly approvalRef:string}
export interface RuleVersion extends RuleInput {readonly hash:string}
export interface RuleContext {readonly projectId:string;readonly roleId:string;readonly workflowId:string;readonly taskId:string}
export interface Permissions {readonly network:'deny'|'allow';readonly write:'deny'|'allow';readonly commands:'deny'|'allow';readonly merge:'deny'|'approval-required'}
export interface EffectiveRules {readonly context:RuleContext;readonly versions:readonly RuleVersion[];readonly ruleVersionHashes:readonly string[];readonly instructions:Readonly<Record<string,string>>;readonly permissions:Permissions;readonly hash:string}
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(v);
function keys(value:unknown,allowed:readonly string[]):asserts value is Record<string,unknown>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!allowed.includes(k)))throw new Error('INVALID_RULE_SCHEMA');}
function normalized(input:RuleInput):RuleInput{
 keys(input,['id','version','scope','kind','key','value','mandatory','approvalRef']);
 if(!id(input.id)||!id(input.key)||!id(input.approvalRef)||!Number.isSafeInteger(input.version)||input.version<1||typeof input.mandatory!=='boolean'||!['instruction','permission'].includes(input.kind)||typeof input.value!=='string'||!input.value.trim()||input.value.length>32768)throw new Error('INVALID_RULE');
 const s=input.scope;keys(s,s?.type==='global'?['type']:['type','id']);let scope:RuleScope;
 if(s.type==='global')scope=Object.freeze({type:'global'});
 else{if(!['project','role','workflow','task'].includes(s.type)||!id(s.id))throw new Error('INVALID_RULE_SCOPE');scope=Object.freeze({type:s.type,id:s.id});}
 if(input.kind==='permission'&&(!['network','write','commands','merge'].includes(input.key)||!(input.key==='merge'?['deny','approval-required']:['deny','allow']).includes(input.value)))throw new Error('INVALID_RULE_PERMISSION');
 return Object.freeze({id:input.id,version:input.version,scope,kind:input.kind,key:input.key,value:input.value,mandatory:input.mandatory,approvalRef:input.approvalRef});
}
export function createRuleVersion(input:RuleInput):RuleVersion {const rule=normalized(input);return Object.freeze({...rule,hash:digest(rule)});}
export function verifyRuleVersion(input:RuleVersion):RuleVersion{
 keys(input,['id','version','scope','kind','key','value','mandatory','approvalRef','hash']);
 const {hash,...body}=input,rule=createRuleVersion(body);if(hash!==rule.hash)throw new Error('RULE_HASH_MISMATCH');return rule;
}
/** Pure preview/pinning, not an external permission grant or OS boundary. */
export function resolveRules(source:readonly RuleVersion[],sourceContext:RuleContext):EffectiveRules{
 keys(sourceContext,['projectId','roleId','workflowId','taskId']);if(![sourceContext.projectId,sourceContext.roleId,sourceContext.workflowId,sourceContext.taskId].every(id))throw new Error('INVALID_RULE_CONTEXT');
 const context=Object.freeze({projectId:sourceContext.projectId,roleId:sourceContext.roleId,workflowId:sourceContext.workflowId,taskId:sourceContext.taskId});
 if(!Array.isArray(source)||source.length>1000)throw new Error('RULE_SET_LIMIT');
 const clean=source.map(verifyRuleVersion),scopeIds={project:context.projectId,role:context.roleId,workflow:context.workflowId,task:context.taskId};
 const selected=clean.filter(r=>r.scope.type==='global'||scopeIds[r.scope.type]===r.scope.id).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:a.version-b.version);
 if(new Set(selected.map(r=>r.id)).size!==selected.length)throw new Error('AMBIGUOUS_RULE_VERSION');
 if(Buffer.byteLength(JSON.stringify(selected))>262144)throw new Error('RULE_SET_LIMIT');
 const chosen=new Map<string,RuleVersion>();
 for(const r of selected){const k=r.kind+':'+r.key,old=chosen.get(k);if(old&&old.value!==r.value)throw new Error(old.mandatory||r.mandatory?'MANDATORY_RULE_CONFLICT':'RULE_CONFLICT');if(!old||r.mandatory)chosen.set(k,r);}
 const permissions:Record<string,string>={network:'deny',write:'deny',commands:'deny',merge:'deny'},instructions:Record<string,string>=Object.create(null) as Record<string,string>;
 for(const r of chosen.values())if(r.kind==='permission')permissions[r.key]=r.value;else instructions[r.key]=r.value;
 const body={context,versions:Object.freeze(selected),ruleVersionHashes:Object.freeze(selected.map(r=>r.hash)),instructions:Object.freeze(instructions),permissions:Object.freeze(permissions) as unknown as Permissions};
 return Object.freeze({...body,hash:digest(body)});
}
export function verifyEffectivePin(effective:EffectiveRules,expectedHash:string):void{
 keys(effective,['context','versions','ruleVersionHashes','instructions','permissions','hash']);
 const actual=resolveRules(effective.versions,effective.context);
 if(actual.hash!==expectedHash||effective.hash!==expectedHash||JSON.stringify(actual.instructions)!==JSON.stringify(effective.instructions)||JSON.stringify(actual.permissions)!==JSON.stringify(effective.permissions)||JSON.stringify(actual.ruleVersionHashes)!==JSON.stringify(effective.ruleVersionHashes))throw new Error('RULE_PIN_MISMATCH');
}

export interface RuleAdmission {readonly workflowId:string;readonly effectiveHash:string}
export interface HostActionIntent {readonly executionId:string;readonly actionId:string;readonly effectiveHash:string;readonly effectHash:string;readonly kind:'write'|'command'|'network'}
export interface HostActionReservation extends HostActionIntent {readonly intentHash:string}
/** Trusted persistence boundary, synchronous commit before dispatch. No payloads. */
export interface HostActionLedger {
 reserve(intent:HostActionIntent):HostActionReservation;
 finish(reservation:HostActionReservation,outcome:'completed'|'unknown'):void;
}
export function normalizeRuleAdmission(value:unknown):RuleAdmission {
 keys(value,['workflowId','effectiveHash']);if(!id(value['workflowId'])||typeof value['effectiveHash']!=='string'||!/^[a-f0-9]{64}$/.test(value['effectiveHash']))throw new Error('INVALID_RULE_ADMISSION');
 return Object.freeze({workflowId:value['workflowId'],effectiveHash:value['effectiveHash']});
}

export interface HostInstructionEnvelope {readonly schemaVersion:1;readonly effectiveHash:string;readonly context:RuleContext;readonly ruleVersionHashes:readonly string[];readonly instructions:readonly Readonly<{key:string;text:string}>[];readonly permissions:Permissions;readonly content:string}
/** Structured host input only. Never writes provider instruction files. */
export function compileHostInstructions(source:EffectiveRules,expectedHash:string):HostInstructionEnvelope{
 verifyEffectivePin(source,expectedHash);const pin=resolveRules(source.versions,source.context);
 const instructions=Object.freeze(Object.entries(pin.instructions).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,text])=>Object.freeze({key,text})));
 const body={schemaVersion:1 as const,effectiveHash:pin.hash,context:pin.context,ruleVersionHashes:pin.ruleVersionHashes,instructions,permissions:pin.permissions};
 return Object.freeze({...body,content:JSON.stringify(body)});
}
