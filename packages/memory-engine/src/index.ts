import {createHash} from 'node:crypto';
export interface MemoryScope {readonly projectId:string;readonly agentId:string;readonly taskId:string}
export interface Decision {readonly id:string;readonly content:string;readonly approvalRef:string}
export interface ContextContent {
  readonly requirements:string;readonly decisions:readonly Decision[];readonly ruleVersionHashes:readonly string[];
  readonly workflowVersion:string;readonly knowledge:readonly string[];readonly completedSteps:readonly string[];readonly pendingActions:readonly string[];
}
export interface ContextVersion extends MemoryScope {readonly revision:number;readonly hash:string;readonly content:ContextContent}
export const hash=(value:string|Buffer):string=>createHash('sha256').update(value).digest('hex');
export function validKey(value:unknown):value is string{return typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value);}
export function scope(source:MemoryScope):MemoryScope{
  if(!source||!['projectId','agentId','taskId'].every(key=>validKey((source as unknown as Record<string,unknown>)[key])))throw new Error('INVALID_MEMORY_SCOPE');
  return Object.freeze({projectId:source.projectId,agentId:source.agentId,taskId:source.taskId});
}
export function strictKeys(value:unknown,allowed:readonly string[]):asserts value is Record<string,unknown>{
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!allowed.includes(k)))throw new Error('INVALID_CONTEXT_SCHEMA');
}
function text(value:unknown):asserts value is string{if(typeof value!=='string'||!value.trim()||value.length>131072)throw new Error('INVALID_CONTEXT_TEXT');}
export function normalizeContext(source:ContextContent):ContextContent{
  strictKeys(source,['requirements','decisions','ruleVersionHashes','workflowVersion','knowledge','completedSteps','pendingActions']);
  text(source.requirements);if(!validKey(source.workflowVersion))throw new Error('INVALID_WORKFLOW_VERSION');
  const list=(value:unknown):readonly string[]=>{
    if(!Array.isArray(value)||value.length>1000)throw new Error('INVALID_CONTEXT_LIST');value.forEach(text);return Object.freeze([...value] as string[]);
  };
  if(!Array.isArray(source.decisions)||source.decisions.length>1000)throw new Error('INVALID_DECISIONS');
  const decisions=source.decisions.map(d=>{
    strictKeys(d,['id','content','approvalRef']);if(!validKey(d.id)||!validKey(d.approvalRef))throw new Error('INVALID_DECISIONS');text(d.content);
    return Object.freeze({id:d.id,content:d.content,approvalRef:d.approvalRef});
  });if(new Set(decisions.map(d=>d.id)).size!==decisions.length)throw new Error('DUPLICATE_DECISION');
  const rules=list(source.ruleVersionHashes);if(rules.some(h=>!/^[a-f0-9]{64}$/.test(h))||new Set(rules).size!==rules.length)throw new Error('INVALID_RULE_HASH');
  const result=Object.freeze({requirements:source.requirements,decisions:Object.freeze(decisions),ruleVersionHashes:rules,workflowVersion:source.workflowVersion,
    knowledge:list(source.knowledge),completedSteps:list(source.completedSteps),pendingActions:list(source.pendingActions)});
  if(Buffer.byteLength(JSON.stringify(result))>1048576)throw new Error('CONTEXT_SIZE_LIMIT');return result;
}
export function contextHash(s:MemoryScope,revision:number,content:ContextContent):string{
  if(!Number.isSafeInteger(revision)||revision<1)throw new Error('INVALID_CONTEXT_REVISION');
  return hash(JSON.stringify({...scope(s),revision,content:normalizeContext(content)}));
}
/** Conservative UTF-8 byte budget, not a claim to match any model tokenizer. */
export function buildContext(version:ContextVersion,maxBytes:number):Readonly<{text:string;sourceHash:string;revision:number;byteLength:number}>{
  if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>2097152)throw new Error('INVALID_CONTEXT_BUDGET');
  if(contextHash(version,version.revision,version.content)!==version.hash)throw new Error('CONTEXT_CHECKSUM_MISMATCH');
  // Whole authoritative snapshot is always included. Nothing is silently truncated.
  const body=JSON.stringify({source:scope(version),revision:version.revision,sourceHash:version.hash,content:normalizeContext(version.content)});
  const byteLength=Buffer.byteLength(body);if(byteLength>maxBytes)throw new Error('MANDATORY_CONTEXT_BUDGET_EXCEEDED');
  return Object.freeze({text:body,sourceHash:version.hash,revision:version.revision,byteLength});
}
export {normalizeBudget,validateCount,normalizeRecoveryProof} from './token-budget.js';
export type {TokenBudget,CountResult,TokenCounter,RecoveryAdmissionProof} from './token-budget.js';
