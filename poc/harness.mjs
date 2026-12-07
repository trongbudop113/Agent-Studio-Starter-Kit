// Disposable Phase 0 harness. Not a production security or orchestration layer.
import {randomUUID, createHash} from 'node:crypto';
import {mkdirSync, writeFileSync, readFileSync, renameSync, realpathSync} from 'node:fs';
import {join, relative, isAbsolute} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {DatabaseSync} from 'node:sqlite';

export const hash = value => createHash('sha256').update(value).digest('hex');
export function safePath(root, path) {
  const base = realpathSync(root), target = realpathSync(path), rel = relative(base, target);
  if (rel === '..' || rel.startsWith('../') || isAbsolute(rel)) throw Error('PATH_DENIED');
  return target;
}
// Event persistence allowlist: discard arbitrary provider payloads, including message text.
export function auditEvent(event) {
  const types = ['started','message','error','completed'];
  if (!types.includes(event.type)) throw Error('UNKNOWN_EVENT');
  if(typeof event.executionId!=='string' || !/^[a-zA-Z0-9-]{1,80}$/.test(event.executionId) ||
    !Number.isSafeInteger(event.sequence) || event.sequence<1 || typeof event.timestamp!=='string' ||
    !Number.isFinite(Date.parse(event.timestamp))) throw Error('EVENT_METADATA');
  if(event.type==='error' && !['RATE_LIMIT','CANCELLED','PROVIDER_ERROR'].includes(event.code)) throw Error('ERROR_CODE');
  const retryAfter=event.retryAfter??null;
  if(event.code==='RATE_LIMIT' && retryAfter!==null && (!Number.isSafeInteger(retryAfter) || retryAfter<0)) throw Error('RETRY_AFTER_INVALID');
  return {type:event.type, executionId:event.executionId, sequence:event.sequence,
    timestamp:event.timestamp, ...(event.type==='error' ? {code:event.code} : {}),
    ...(event.code === 'RATE_LIMIT' ? {retryAfter} : {})};
}
export class FakeProvider {
  #runs = new Map();
  capabilities() { return {streaming:true,cancel:true,nativeResume:false,usage:false,structuredOutput:false,sandbox:false,authModes:['fake']}; }
  // Deterministic fixture response, not a claim of model understanding.
  async readback(fixture) { return structuredClone(fixture); }
  require(name) { if (this.capabilities()[name] !== true) throw Error('UNSUPPORTED:'+name); }
  cancel(runId) {
    const controller=this.#runs.get(runId);
    if(!controller) return false;
    controller.abort(); return true;
  }
  async *execute({executionId,signal,mode='ok'}) {
    if(this.#runs.has(executionId)) throw Error('DUPLICATE_EXECUTION');
    const controller=new AbortController();this.#runs.set(executionId,controller);
    const cancelled=()=>signal?.aborted || controller.signal.aborted;
    try {
    let sequence = 0;
    const event = (type, extra={}) => ({type,executionId,sequence:++sequence,timestamp:new Date().toISOString(),...extra});
    yield event('started');
    await new Promise(resolve=>setTimeout(resolve,5));
    if (cancelled()) { yield event('error',{code:'CANCELLED'}); return; }
    if (mode === 'quota') { yield event('error',{code:'RATE_LIMIT',retryAfter:60}); return; }
    if (mode === 'error') { yield event('error',{code:'PROVIDER_ERROR'}); return; }
    yield event('message',{text:'FAKE_OUTPUT'});
    if (cancelled()) { yield event('error',{code:'CANCELLED'}); return; }
    yield event('completed');
    } finally {this.#runs.delete(executionId);}
  }
}
export class Registry {
  providers = new Map(); accounts = new Map(); roles = new Map(); agents = new Map();
  bindings = []; active = new Set();
  addRole(name) { const id=randomUUID(); this.roles.set(id,{id,name}); return id; }
  addAgent(roleId) {
    if (!this.roles.has(roleId)) throw Error('ROLE_UNKNOWN');
    const agent={id:randomUUID(),roleId}; this.agents.set(agent.id,agent); return agent;
  }
  bind(agentId,accountId,{approved=false,reason='replacement'}={}) {
    if (!approved || reason === 'quota') throw Error('APPROVAL_OR_POLICY_DENIED');
    if (this.active.has(agentId)) throw Error('ACTIVE_LEASE');
    const account=this.accounts.get(accountId);
    if (!this.agents.has(agentId) || !account || !this.providers.has(account.providerId)) throw Error('UNKNOWN_ID');
    const old=this.bindings.find(b=>b.agentId===agentId && b.endedAt===null);
    if (old) old.endedAt=new Date().toISOString();
    this.bindings.push({id:randomUUID(),agentId,accountId,startedAt:new Date().toISOString(),endedAt:null});
  }
  snapshotWorkflow(roleIds) {
    if (roleIds.some(id=>!this.roles.has(id))) throw Error('ROLE_UNKNOWN');
    return Object.freeze({version:randomUUID(),roleIds:Object.freeze([...roleIds])});
  }
}
export async function run(provider,request) {
  const events=[]; let status='running', retryAfter=null;
  for await (const e of provider.execute(request)) {
    const persisted=auditEvent(e);
    if(e.executionId!==request.executionId || e.sequence!==events.length+1) throw Error('EVENT_ORDER_OR_ID');
    events.push(persisted);
    if (e.type==='error') { status=e.code==='RATE_LIMIT'?'paused_quota':e.code==='CANCELLED'?'cancelled':'failed'; retryAfter=persisted.retryAfter??null; break; }
    if (e.type==='completed') {status='completed'; break;}
  }
  if(status==='running') status='failed';
  return {events,status,retryAfter,accountId:request.accountId};
}
export const qaFailure = count => ({attempts:count+1,status:count+1>=3?'paused_owner':'development'});
export function mergeGuard(head, approval) {
  if (typeof head!=='string' || !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(head) || !approval || approval.actor!=='owner' || approval.hash!==head || approval.decision!=='approve') throw Error('MERGE_DENIED');
  return true;
}
export function journal(path) {
  const db=new DatabaseSync(path);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS leases(task TEXT PRIMARY KEY, epoch INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS effects(task TEXT, key TEXT, value TEXT, PRIMARY KEY(task,key));');
  return db;
}
export function fence(db,task) {
  return db.prepare('INSERT INTO leases VALUES (?,1) ON CONFLICT(task) DO UPDATE SET epoch=epoch+1 RETURNING epoch').get(task).epoch;
}
export function effect(db,task,epoch,key,value) {
  db.exec('BEGIN IMMEDIATE');
  try {
    if (db.prepare('SELECT epoch FROM leases WHERE task=?').get(task)?.epoch!==epoch) throw Error('STALE_WORKER');
    const old=db.prepare('SELECT value FROM effects WHERE task=? AND key=?').get(task,key);
    if (old && old.value!==value) throw Error('EFFECT_MISMATCH');
    if (!old) db.prepare('INSERT INTO effects VALUES (?,?,?)').run(task,key,value);
    db.exec('COMMIT'); return !old;
  } catch(e) { db.exec('ROLLBACK'); throw e; }
}
export function saveCheckpoint(dir,manifest,artifacts) {
  if(!artifacts || typeof artifacts!=='object' || Array.isArray(artifacts)) throw Error('INVALID_ARTIFACTS');
  const artifactHashes={};
  for (const [name,content] of Object.entries(artifacts)) {
    if (!/^[a-z.-]+$/.test(name)) throw Error('INVALID_ARTIFACT_NAME');
    if(typeof content!=='string') throw Error('INVALID_ARTIFACT_CONTENT');
    const digest=hash(content); artifactHashes[name]=digest;
  }
  validateManifest({...manifest,schemaVersion:1,artifactHashes});
  mkdirSync(dir,{recursive:true});
  for (const [name,content] of Object.entries(artifacts)) {
    const target=join(dir,artifactHashes[name]);
    try {writeFileSync(target,content,{mode:0o600,flag:'wx'});}
    catch(e) {
      if(e.code!=='EEXIST') throw e;
      if(hash(readFileSync(target))!==artifactHashes[name]) throw Error('ARTIFACT_HASH');
    }
  }
  const body=JSON.stringify({...manifest,schemaVersion:1,artifactHashes});
  const target=join(dir,'manifest.json');
  writeFileSync(target+'.pending',JSON.stringify({body,checksum:hash(body)}),{mode:0o600});
  renameSync(target+'.pending',target);
}
export function restoreCheckpoint(dir,expected) {
  const envelope=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
  if (hash(envelope.body)!==envelope.checksum) throw Error('CHECKSUM');
  const m=JSON.parse(envelope.body);
  validateManifest(m);
  for (const key of ['agentId','taskId','requirementsHash','ruleVersionHashes','workflowVersion','approvedDecisionIds','gitHead']) {
    if (!isDeepStrictEqual(m[key],expected[key])) throw Error('CONTEXT_MISMATCH:'+key);
  }
  for (const digest of Object.values(m.artifactHashes)) {
    if (!/^[0-9a-f]{64}$/.test(digest) || hash(readFileSync(join(dir,digest)))!==digest) throw Error('ARTIFACT_HASH');
  }
  return m;
}
export function validateManifest(m) {
  if (m?.schemaVersion!==1) throw Error('SCHEMA_VERSION');
  for (const key of ['agentId','taskId','executionId','workflowVersion'])
    if(typeof m[key]!=='string' || !m[key]) throw Error('MANIFEST_FIELD:'+key);
  for (const key of ['requirementsHash','gitHead'])
    if(typeof m[key]!=='string' || !(key==='gitHead'?/^[0-9a-f]{40,64}$/:/^[0-9a-f]{64}$/).test(m[key])) throw Error('MANIFEST_FIELD:'+key);
  for (const key of ['ruleVersionHashes','approvedDecisionIds','completedSteps','pendingActions'])
    if(!Array.isArray(m[key]) || m[key].some(x=>typeof x!=='string' || !x)) throw Error('MANIFEST_FIELD:'+key);
  if(!m.ruleVersionHashes.length || m.ruleVersionHashes.some(x=>!/^[0-9a-f]{64}$/.test(x))) throw Error('MANIFEST_FIELD:ruleVersionHashes');
  if(!Number.isSafeInteger(m.lastEventSequence) || m.lastEventSequence<0) throw Error('MANIFEST_FIELD:lastEventSequence');
  if(!m.artifactHashes || typeof m.artifactHashes!=='object' || Array.isArray(m.artifactHashes) || !Object.keys(m.artifactHashes).length) throw Error('MANIFEST_FIELD:artifactHashes');
  for(const [name,digest] of Object.entries(m.artifactHashes))
    if(!/^[a-z.-]+$/.test(name) || typeof digest!=='string' || !/^[0-9a-f]{64}$/.test(digest)) throw Error('MANIFEST_FIELD:artifactHashes');
}
export function validateReadback(manifest,readback) {
  validateManifest(manifest);
  if(!readback || typeof readback!=='object' || Array.isArray(readback)) throw Error('READBACK_MISMATCH:shape');
  for (const key of ['agentId','taskId','approvedDecisionIds','completedSteps','pendingActions']) {
    if (!isDeepStrictEqual(manifest[key],readback[key])) throw Error('READBACK_MISMATCH:'+key);
  }
  return true;
}
// Backup contains only validated checkpoint files, never a recursive profile copy.
export function backup(dir,dest,expected) {
  const m=restoreCheckpoint(dir,expected); mkdirSync(dest,{recursive:true});
  for (const name of ['manifest.json',...Object.values(m.artifactHashes)])
    writeFileSync(join(dest,name),readFileSync(join(dir,name)),{mode:0o600});
}
