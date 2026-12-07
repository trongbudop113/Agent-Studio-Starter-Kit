import {hash,validKey,strictKeys} from './index.js';
export interface TokenBudget {readonly providerId:string;readonly modelId:string;readonly counterRef:string;readonly windowTokens:number;readonly maxOutputTokens:number;readonly overheadTokens:number}
export interface CountResult {readonly providerId:string;readonly modelId:string;readonly counterRef:string;readonly inputHash:string;readonly inputTokens:number}
export interface TokenCounter {count(input:Readonly<{text:string;budget:TokenBudget;signal:AbortSignal}>):Promise<CountResult>}
export function normalizeBudget(source:TokenBudget):TokenBudget{
  strictKeys(source,['providerId','modelId','counterRef','windowTokens','maxOutputTokens','overheadTokens']);
  if(![source.providerId,source.modelId,source.counterRef].every(validKey)||![source.windowTokens,source.maxOutputTokens,source.overheadTokens].every(Number.isSafeInteger)||source.windowTokens<1||source.windowTokens>10000000||source.maxOutputTokens<1||source.overheadTokens<0||source.maxOutputTokens+source.overheadTokens>=source.windowTokens)throw new Error('INVALID_TOKEN_BUDGET');
  return Object.freeze({providerId:source.providerId,modelId:source.modelId,counterRef:source.counterRef,windowTokens:source.windowTokens,maxOutputTokens:source.maxOutputTokens,overheadTokens:source.overheadTokens});
}
export function validateCount(raw:CountResult,text:string,budget:TokenBudget):CountResult{
  strictKeys(raw,['providerId','modelId','counterRef','inputHash','inputTokens']);
  if(raw.providerId!==budget.providerId||raw.modelId!==budget.modelId||raw.counterRef!==budget.counterRef||raw.inputHash!==hash(text)||!Number.isSafeInteger(raw.inputTokens)||raw.inputTokens<1)throw new Error('TOKEN_COUNT_UNVERIFIED');
  if(raw.inputTokens+budget.overheadTokens+budget.maxOutputTokens>budget.windowTokens)throw new Error('MANDATORY_TOKEN_BUDGET_EXCEEDED');
  return Object.freeze({providerId:raw.providerId,modelId:raw.modelId,counterRef:raw.counterRef,inputHash:raw.inputHash,inputTokens:raw.inputTokens});
}
export interface RecoveryAdmissionProof extends TokenBudget {
  readonly bindingId:string;readonly accountId:string;readonly contextHash:string;readonly inputHash:string;
  readonly inputTokens:number;readonly readbackInputHash:string;readonly readbackTokens:number;readonly readbackHash:string;
}
export function normalizeRecoveryProof(source:RecoveryAdmissionProof):RecoveryAdmissionProof{
  strictKeys(source,['providerId','modelId','counterRef','windowTokens','maxOutputTokens','overheadTokens','bindingId','accountId','contextHash','inputHash','inputTokens','readbackInputHash','readbackTokens','readbackHash']);
  const budget=normalizeBudget({providerId:source.providerId,modelId:source.modelId,counterRef:source.counterRef,windowTokens:source.windowTokens,maxOutputTokens:source.maxOutputTokens,overheadTokens:source.overheadTokens});
  if(![source.bindingId,source.accountId].every(validKey)||![source.contextHash,source.inputHash,source.readbackInputHash,source.readbackHash].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v))||
    ![source.inputTokens,source.readbackTokens].every(v=>Number.isSafeInteger(v)&&v>=1&&v+budget.overheadTokens+budget.maxOutputTokens<=budget.windowTokens))throw new Error('INVALID_RECOVERY_PROOF');
  return Object.freeze({...budget,bindingId:source.bindingId,accountId:source.accountId,contextHash:source.contextHash,inputHash:source.inputHash,inputTokens:source.inputTokens,readbackInputHash:source.readbackInputHash,readbackTokens:source.readbackTokens,readbackHash:source.readbackHash});
}
