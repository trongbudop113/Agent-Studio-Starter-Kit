import type {EffectiveRules,Permissions} from '@agent-studio/rule-engine';
export interface SkillAdmission {readonly runId:string;readonly pinHash:string}
export interface WorkflowStepPin {readonly executionId:string;readonly stepHash:string}
export interface WorkflowExecutionCeiling {readonly runId:string;readonly nodeId:string;readonly revision:number;readonly permissions:Permissions}
export function normalizeWorkflowCeiling(v:unknown):WorkflowExecutionCeiling{
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('INVALID_WORKFLOW_CEILING');const x=v as Record<string,unknown>,p=x['permissions'] as Record<string,unknown>;
 if(Object.keys(x).some(k=>!['runId','nodeId','revision','permissions'].includes(k))||!validId(x['runId'])||!validId(x['nodeId'])||!Number.isSafeInteger(x['revision'])||Number(x['revision'])<0||!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!['write','commands','network','merge'].includes(k))||!['write','commands','network'].every(k=>p[k]==='allow'||p[k]==='deny')||p['merge']!=='deny')throw Error('INVALID_WORKFLOW_CEILING');
 return Object.freeze({runId:x['runId'],nodeId:x['nodeId'],revision:Number(x['revision']),permissions:Object.freeze({write:p['write'],commands:p['commands'],network:p['network'],merge:'deny'}) as Permissions});
}
export function normalizeWorkflowStepPin(v:unknown):WorkflowStepPin{
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('INVALID_WORKFLOW_STEP_PIN');const x=v as Record<string,unknown>;
 if(Object.keys(x).some(k=>!['executionId','stepHash'].includes(k))||!validId(x['executionId'])||typeof x['stepHash']!=='string'||!/^[a-f0-9]{64}$/.test(x['stepHash']))throw Error('INVALID_WORKFLOW_STEP_PIN');return Object.freeze({executionId:x['executionId'],stepHash:x['stepHash']});
}
export interface FreshContextPin {readonly revision:number;readonly contextHash:string;readonly inputHash:string}
export interface PreparedExecutionInput {readonly input:string;readonly freshContext?:FreshContextPin}
export function normalizeFreshContextPin(value:unknown):FreshContextPin{
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('INVALID_FRESH_CONTEXT_PIN');const v=value as Record<string,unknown>;
 if(Object.keys(v).some(k=>!['revision','contextHash','inputHash'].includes(k))||!Number.isSafeInteger(v['revision'])||Number(v['revision'])<1||![v['contextHash'],v['inputHash']].every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)))throw new Error('INVALID_FRESH_CONTEXT_PIN');
 return Object.freeze({revision:Number(v['revision']),contextHash:v['contextHash'] as string,inputHash:v['inputHash'] as string});
}
export type Capability = 'streaming' | 'cancel' | 'nativeResume' | 'usage' | 'structuredOutput' | 'sandbox';
export type AuthMode = 'official-login' | 'api' | 'fake';
export interface ExecutionPolicy {readonly trust:'trusted-fixture'|'untrusted';readonly externalSandboxVerified:boolean}
export function normalizeExecutionPolicy(value:unknown):ExecutionPolicy{
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('INVALID_EXECUTION_POLICY');
  const v=value as Record<string,unknown>;
  if(Object.keys(v).some(k=>k!=='trust'&&k!=='externalSandboxVerified')||(v['trust']!=='trusted-fixture'&&v['trust']!=='untrusted')||typeof v['externalSandboxVerified']!=='boolean')throw new Error('INVALID_EXECUTION_POLICY');
  return Object.freeze({trust:v['trust'],externalSandboxVerified:v['externalSandboxVerified']});
}
export function requireExecutionPolicy(capabilities:Capabilities,policy:ExecutionPolicy):void{
  const p=normalizeExecutionPolicy(policy);
  if(p.trust==='untrusted'&&(!p.externalSandboxVerified||capabilities.sandbox!==true))throw new Error('SANDBOX_REQUIRED');
}
export interface ExecutionControls {readonly modelId:string;readonly configurationRef:string;readonly maxOutputTokens:number;readonly tools:'none'|'allowed'}
export interface ExecutionControlSupport {readonly modelId:string;readonly configurationRef:string;readonly maxOutputTokens:number;readonly tools:readonly ('none'|'allowed')[]}
export type Capabilities = Readonly<Record<Capability, boolean | null> & { authModes: readonly AuthMode[];workflowEnforcement?:boolean|null;ruleEnforcement?:boolean|null;executionControls?:readonly ExecutionControlSupport[]|null }>;
export interface ProfileReference { readonly id: string; readonly providerId: string }
export interface AuthResult { readonly authenticated: boolean; readonly identityVerified: boolean }
export interface AccountStatus extends AuthResult { readonly status: 'ready' | 'signed_out' | 'unknown' }
export interface ExecutionRequest {
  readonly executionId: string; readonly taskId: string; readonly agentId: string; readonly projectId: string;
  readonly bindingId: string; readonly profile: ProfileReference; readonly input: string; readonly signal: AbortSignal;
  readonly rules?:EffectiveRules;
  readonly workflow?:WorkflowExecutionCeiling;
  readonly controls?:ExecutionControls;
}
export type ErrorCode = 'PROVIDER_ERROR' | 'RATE_LIMIT' | 'AUTH_REQUIRED' | 'CANCELLED' |
  'INVALID_EVENT' | 'STREAM_CLOSED' | 'DEADLINE_EXCEEDED';
export interface Envelope { readonly executionId: string; readonly sequence: number; readonly timestamp: string }
export type AgentEvent = Envelope & (
  { readonly type: 'started' } |
  { readonly type: 'message'; readonly text: string } |
  { readonly type: 'tool_request'; readonly toolName: string; readonly arguments: Readonly<Record<string, unknown>> } |
  { readonly type: 'tool_result'; readonly succeeded: boolean } |
  { readonly type: 'artifact'; readonly sha256: string } |
  { readonly type: 'usage'; readonly inputTokens: number | null; readonly outputTokens: number | null } |
  { readonly type: 'error'; readonly code: ErrorCode; readonly retryAfterSeconds?: number | null } |
  { readonly type: 'completed' }
);
export interface CancelResult { readonly found: boolean }
export interface Usage { readonly inputTokens: number | null; readonly outputTokens: number | null }
export interface ProviderAdapter {
  readonly providerId: string;
  capabilities(): Capabilities | Promise<Capabilities>;
  authenticate(profile: ProfileReference): Promise<AuthResult>;
  status(profile: ProfileReference): Promise<AccountStatus>;
  execute(request: ExecutionRequest): AsyncIterable<AgentEvent>;
  cancel(executionId: string): Promise<CancelResult>;
  // Local provider process/profile cleanup only, never remote acknowledgement.
  waitForIdle?(profile:ProfileReference,timeoutMs:number):Promise<boolean>;
  resumeNative?(sessionId: string, request: ExecutionRequest): AsyncIterable<AgentEvent>;
  usage?(profile: ProfileReference): Promise<Usage>;
}
export class ProviderUnavailableError extends Error {
  constructor(readonly reason: 'UNKNOWN_PROVIDER' | 'DISABLED_PROVIDER' | 'POLICY_UNVERIFIED' | 'UNSUPPORTED_CAPABILITY' | 'INVALID_CAPABILITIES') {
    super(reason);this.name='ProviderUnavailableError';
  }
}
export function validId(value: unknown): value is string {
  return typeof value==='string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value);
}
const capabilityNames: readonly Capability[] = ['streaming','cancel','nativeResume','usage','structuredOutput','sandbox'];
export function normalizeExecutionControls(value:unknown):ExecutionControls{
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('INVALID_EXECUTION_CONTROLS');
  const v=value as Record<string,unknown>;
  if(Object.keys(v).some(k=>!['modelId','configurationRef','maxOutputTokens','tools'].includes(k))||!validId(v['modelId'])||!validId(v['configurationRef'])||!Number.isSafeInteger(v['maxOutputTokens'])||Number(v['maxOutputTokens'])<1||Number(v['maxOutputTokens'])>10000000)throw new Error('INVALID_EXECUTION_CONTROLS');
  if(v['tools']!=='none'&&v['tools']!=='allowed')throw new Error('INVALID_EXECUTION_CONTROLS');
  return Object.freeze({modelId:v['modelId'],configurationRef:v['configurationRef'],maxOutputTokens:v['maxOutputTokens'] as number,tools:v['tools']});
}
export function requireExecutionControls(capabilities:Capabilities,controls:ExecutionControls):void{
  const c=normalizeExecutionControls(controls);
  if(!capabilities.executionControls?.some(s=>s.modelId===c.modelId&&s.configurationRef===c.configurationRef&&s.maxOutputTokens>=c.maxOutputTokens&&s.tools.includes(c.tools)))throw new Error('UNSUPPORTED_EXECUTION_CONTROLS');
}
export function normalizeCapabilities(source:unknown):Capabilities {
  if(!source||typeof source!=='object'||Array.isArray(source))throw new ProviderUnavailableError('INVALID_CAPABILITIES');
  const input=source as Record<string,unknown>;
  const copy: Record<string, unknown> = {};
  for(const name of capabilityNames) {
    const value=input[name] ?? null;
    if(value!==null && typeof value!=='boolean')throw new ProviderUnavailableError('INVALID_CAPABILITIES');
    copy[name]=value;
  }
  if(!Array.isArray(input['authModes']) || input['authModes'].some(mode=>!['official-login','api','fake'].includes(mode)))
    throw new ProviderUnavailableError('INVALID_CAPABILITIES');
  if(input['ruleEnforcement']!==undefined){if(input['ruleEnforcement']!==null&&typeof input['ruleEnforcement']!=='boolean')throw new ProviderUnavailableError('INVALID_CAPABILITIES');copy['ruleEnforcement']=input['ruleEnforcement'];}
  if(input['workflowEnforcement']!==undefined){if(input['workflowEnforcement']!==null&&typeof input['workflowEnforcement']!=='boolean')throw new ProviderUnavailableError('INVALID_CAPABILITIES');copy['workflowEnforcement']=input['workflowEnforcement'];}
  copy['authModes']=Object.freeze([...input['authModes']]);
  if(input['executionControls']!==undefined){
    const entries=input['executionControls'];
    if(entries===null)copy['executionControls']=null;
    else{
      if(!Array.isArray(entries)||entries.length>128)throw new ProviderUnavailableError('INVALID_CAPABILITIES');
      try{
        const seen=new Set<string>();
        copy['executionControls']=Object.freeze(entries.map((entry:Record<string,unknown>)=>{
          if(!entry||Object.keys(entry).some(k=>!['modelId','configurationRef','maxOutputTokens','tools'].includes(k))||!Array.isArray(entry['tools'])||!entry['tools'].length||entry['tools'].length>2||new Set(entry['tools']).size!==entry['tools'].length||entry['tools'].some(t=>t!=='none'&&t!=='allowed'))throw new Error();
          const c=normalizeExecutionControls({...entry,tools:entry['tools'][0]});const key=c.modelId+':'+c.configurationRef;if(seen.has(key))throw new Error();seen.add(key);
          return Object.freeze({...c,tools:Object.freeze([...entry['tools']])});
        }));
      }catch{throw new ProviderUnavailableError('INVALID_CAPABILITIES');}
    }
  }
  return Object.freeze(copy) as unknown as Capabilities;
}
export function snapshotCapabilities(adapter: ProviderAdapter, source: Capabilities): Capabilities {
  const copy=normalizeCapabilities(source);
  if(copy.nativeResume===true && typeof adapter.resumeNative!=='function' ||
    copy.usage===true && typeof adapter.usage!=='function' ||
    copy.cancel===true && typeof adapter.cancel!=='function')throw new ProviderUnavailableError('INVALID_CAPABILITIES');
  return copy;
}
export interface Registration {
  readonly id: string; readonly state: 'enabled' | 'disabled';
  readonly policy: 'verified' | 'unverified'; readonly reason: string;
  readonly adapter?: ProviderAdapter;
}
export class ProviderRegistry {
  readonly #entries = new Map<string, Readonly<Registration>>();
  register(entry: Registration): void {
    if(!validId(entry.id) || this.#entries.has(entry.id))throw new Error('INVALID_OR_DUPLICATE_PROVIDER');
    if(entry.adapter && entry.adapter.providerId!==entry.id)throw new Error('PROVIDER_ID_MISMATCH');
    if(entry.state==='enabled' && (!entry.adapter || entry.policy!=='verified'))throw new ProviderUnavailableError('POLICY_UNVERIFIED');
    this.#entries.set(entry.id,Object.freeze({...entry}));
  }
  list(): readonly Readonly<Pick<Registration,'id'|'state'|'policy'|'reason'>>[] {
    return Object.freeze([...this.#entries.values()].map(({id,state,policy,reason})=>Object.freeze({id,state,policy,reason})));
  }
  resolve(id: string): ProviderAdapter {
    const entry=this.#entries.get(id);
    if(!entry)throw new ProviderUnavailableError('UNKNOWN_PROVIDER');
    if(entry.state!=='enabled' || !entry.adapter)throw new ProviderUnavailableError('DISABLED_PROVIDER');
    if(entry.policy!=='verified')throw new ProviderUnavailableError('POLICY_UNVERIFIED');
    return entry.adapter;
  }
  async require(id: string, required: readonly Capability[]=[]): Promise<{adapter: ProviderAdapter; capabilities: Capabilities}> {
    const adapter=this.resolve(id);
    let capabilities:Capabilities;
    try{capabilities=snapshotCapabilities(adapter,await adapter.capabilities());}
    catch{throw new ProviderUnavailableError('INVALID_CAPABILITIES');}
    if(required.some(name=>capabilities[name]!==true))throw new ProviderUnavailableError('UNSUPPORTED_CAPABILITY');
    return {adapter,capabilities};
  }
}

export function validateEvent(event: unknown, executionId: string, sequence: number): asserts event is AgentEvent {
  if(!event || typeof event!=='object')throw new Error('INVALID_EVENT');
  const e=event as Record<string,unknown>;
  if(e['executionId']!==executionId || e['sequence']!==sequence || typeof e['timestamp']!=='string' ||
    !/^\d{4}-\d\d-\d\dT.*Z$/.test(e['timestamp']) || !Number.isFinite(Date.parse(e['timestamp'])))throw new Error('INVALID_EVENT');
  const numberOrNull=(n:unknown)=>n===null || typeof n==='number' && Number.isSafeInteger(n) && n>=0;
  switch(e['type']) {
    case 'started':case 'completed':return;
    case 'message':if(typeof e['text']==='string' && e['text'].length<=131072)return;break;
    case 'tool_request':if(validId(e['toolName']) && e['arguments'] && typeof e['arguments']==='object' && !Array.isArray(e['arguments']))return;break;
    case 'tool_result':if(typeof e['succeeded']==='boolean')return;break;
    case 'artifact':if(typeof e['sha256']==='string' && /^[a-f0-9]{64}$/.test(e['sha256']))return;break;
    case 'usage':if(numberOrNull(e['inputTokens']) && numberOrNull(e['outputTokens']))return;break;
    case 'error':
      if(typeof e['code']==='string' && ['PROVIDER_ERROR','RATE_LIMIT','AUTH_REQUIRED','CANCELLED','INVALID_EVENT','STREAM_CLOSED','DEADLINE_EXCEEDED'].includes(e['code']) &&
        (e['retryAfterSeconds']===undefined || numberOrNull(e['retryAfterSeconds'])))return;
  }
  throw new Error('INVALID_EVENT');
}

// Persistence schema deliberately excludes arbitrary text, tool args/results and raw errors.
export interface AuditEvent extends Envelope {
  readonly type: AgentEvent['type']; readonly code?: ErrorCode; readonly retryAfterSeconds?: number | null;
}
export function auditEvent(event: AgentEvent): AuditEvent {
  const base={executionId:event.executionId,sequence:event.sequence,timestamp:event.timestamp,type:event.type};
  return Object.freeze(event.type==='error'?{...base,code:event.code,
    ...(event.code==='RATE_LIMIT'?{retryAfterSeconds:event.retryAfterSeconds??null}:{})}:base);
}
export function sanitizeAuditEvent(value:AuditEvent):AuditEvent {
  if(!validId(value.executionId)||!Number.isSafeInteger(value.sequence)||value.sequence<1||
    typeof value.timestamp!=='string'||!/^\d{4}-\d\d-\d\dT.*Z$/.test(value.timestamp)||!Number.isFinite(Date.parse(value.timestamp))||
    !['started','message','tool_request','tool_result','artifact','usage','error','completed'].includes(value.type))throw new Error('INVALID_AUDIT_EVENT');
  if(value.type==='error'){
    const candidate={...value,type:'error'};
    validateEvent(candidate,value.executionId,value.sequence);
  }
  const base={executionId:value.executionId,sequence:value.sequence,timestamp:value.timestamp,type:value.type};
  if(value.type==='error')return Object.freeze({...base,code:value.code!,
    ...(value.code==='RATE_LIMIT'?{retryAfterSeconds:value.retryAfterSeconds??null}:{})});
  return Object.freeze(base);
}
export function snapshotEvent(event:AgentEvent):AgentEvent {
  const base={executionId:event.executionId,sequence:event.sequence,timestamp:event.timestamp};
  switch(event.type){
    case 'started':case 'completed':return Object.freeze({...base,type:event.type});
    case 'message':return Object.freeze({...base,type:'message',text:event.text});
    case 'tool_request':return Object.freeze({...base,type:'tool_request',toolName:event.toolName,arguments:Object.freeze(structuredClone(event.arguments))});
    case 'tool_result':return Object.freeze({...base,type:'tool_result',succeeded:event.succeeded});
    case 'artifact':return Object.freeze({...base,type:'artifact',sha256:event.sha256});
    case 'usage':return Object.freeze({...base,type:'usage',inputTokens:event.inputTokens,outputTokens:event.outputTokens});
    case 'error':return Object.freeze({...base,type:'error',code:event.code,...(event.code==='RATE_LIMIT'?{retryAfterSeconds:event.retryAfterSeconds??null}:{})});
  }
}
