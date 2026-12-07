// Managed bootstrap only. This lock gates managed UI sessions, not arbitrary external workers.
import {DatabaseSync} from 'node:sqlite';
import {lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,basename,join} from 'node:path';
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
function directory(path,privateRoot=false){for(let at=path;;at=dirname(at)){const s=lstatSync(at);if(!s.isDirectory()||s.isSymbolicLink()||s.uid!==0&&s.uid!==process.getuid?.()||(s.mode&0o022)&&at!=='/private/tmp')throw Error('MANAGED_DIRECTORY_DENIED');if(at===path&&privateRoot&&(s.uid!==process.getuid?.()||s.mode&0o077))throw Error('MANAGED_DIRECTORY_DENIED');if(dirname(at)===at)break;}if(realpathSync(path)!==path)throw Error('MANAGED_DIRECTORY_DENIED');return lstatSync(path,{bigint:true});}
function regular(path,optional=false){try{const s=lstatSync(path,{bigint:true});if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1n||s.uid!==BigInt(process.getuid?.()??-1)||(s.mode&0o022n))throw Error('MANAGED_FILE_DENIED');return s;}catch(e){if(optional&&e.code==='ENOENT')return undefined;throw e;}}
const canonical=value=>JSON.stringify(Object.fromEntries(Object.entries(value).sort(([a],[b])=>a<b?-1:a>b?1:0)))+'\n';
const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const tuple=value=>{if(typeof value!=='string'||value.length>32||!/^\d+\.\d+\.\d+$/.test(value))throw Error('MANAGED_VERSION_INVALID');return value.split('.').map(BigInt);};
function greater(a,b){a=tuple(a);b=tuple(b);for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;}
function receipts(db){const rows=db.prepare('SELECT * FROM receipts ORDER BY generation LIMIT 1001').all();if(!rows.length||rows.length>1000)throw Error('MANAGED_HISTORY_INVALID');const seen=[];
 for(const row of rows){if(typeof row.body_json!=='string'||Buffer.byteLength(row.body_json)>8192||hash(row.body_json)!==row.body_hash)throw Error('MANAGED_HISTORY_INVALID');const b=JSON.parse(row.body_json),prev=seen.at(-1);
  const keys='action,currentDigest,distributionReady,generation,journalSchema,maxVersion,mergeEnabled,nativeEnabled,operationId,previousDigest,requestHash,version';
  if(Object.keys(b).sort().join(',')!==keys||!Number.isSafeInteger(b.generation)||b.generation!==seen.length+1||row.generation!==b.generation||row.operation_id!==b.operationId||row.request_hash!==b.requestHash||typeof b.operationId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(b.operationId)||b.journalSchema!==22||[b.nativeEnabled,b.mergeEnabled,b.distributionReady].some(v=>v!==false)||!digest(b.currentDigest)||b.previousDigest!==(prev?.currentDigest??null)||canonical(b)!==row.body_json)throw Error('MANAGED_HISTORY_INVALID');
  if(hash(canonical({action:b.action,digest:b.currentDigest,expectedGeneration:b.generation-1}))!==b.requestHash)throw Error('MANAGED_REQUEST_INVALID');tuple(b.version);tuple(b.maxVersion);
  if(b.action==='install'){if(b.maxVersion!==b.version||prev&&!greater(b.version,prev.maxVersion))throw Error('MANAGED_DOWNGRADE_DENIED');}
  else if(b.action==='rollback'){if(!prev||b.currentDigest!==prev.previousDigest||b.maxVersion!==prev.maxVersion||!seen.some(x=>x.currentDigest===b.currentDigest&&x.version===b.version))throw Error('MANAGED_ROLLBACK_INVALID');}
  else throw Error('MANAGED_ACTION_INVALID');seen.push(b);
 }return seen.at(-1);}
export function inspectManagedState(statePath,quiescent=false){
 const state=directory(statePath,true),file=join(statePath,'execution.sqlite');regular(file);for(const suffix of ['-journal','-wal','-shm'])regular(file+suffix,true);
 const db=new DatabaseSync(file,{readOnly:true,timeout:0});try{
  if(db.prepare('PRAGMA user_version').get().user_version!==22)throw Error('MANAGED_JOURNAL_SCHEMA_UNSUPPORTED');
  if(quiescent&&(db.prepare("SELECT COUNT(*) AS n FROM executions WHERE state NOT IN ('completed','cancelled','failed')").get().n||db.prepare('SELECT COUNT(*) AS n FROM execution_tasks WHERE active_execution_id IS NOT NULL').get().n))throw Error('MANAGED_RECORDED_EXECUTIONS_UNRESOLVED');
 }finally{db.close();}
 const after=directory(statePath,true);if(after.dev!==state.dev||after.ino!==state.ino)throw Error('MANAGED_STATE_CHANGED');
 return {state_path:statePath,state_dev:state.dev.toString(),state_ino:state.ino.toString(),journal_schema:22};
}
export function acquireManagedLifecycle(resourcesPath,version){
 const resources=resolve(resourcesPath),contents=dirname(resources),app=dirname(contents),versionRoot=dirname(app),versions=dirname(versionRoot),root=dirname(versions),digest=basename(versionRoot);let db;
 try{
  if(basename(resources)!=='Resources'||basename(contents)!=='Contents'||basename(app)!=='Agent Studio.app'||basename(versions)!=='versions'||!/^[a-f0-9]{64}$/.test(digest))throw Error('MANAGED_INSTALL_CONTEXT_REQUIRED');
  directory(root,true);directory(resources);const path=join(root,'managed.sqlite'),before=regular(path);if(before.size>16n*1024n*1024n)throw Error('MANAGED_CATALOG_LIMIT');
  for(const suffix of ['-journal','-wal','-shm'])regular(path+suffix,true);
  db=new DatabaseSync(path,{readOnly:true,timeout:0});
  if(db.prepare('PRAGMA journal_mode').get().journal_mode!=='delete'||db.prepare('PRAGMA user_version').get().user_version!==1)throw Error('MANAGED_CATALOG_UNSUPPORTED');
  db.exec('BEGIN');const settings=db.prepare('SELECT * FROM settings WHERE singleton=1').get(),receipt=receipts(db);
  if(!settings||receipt.currentDigest!==digest||receipt.version!==version||settings.journal_schema!==22)throw Error('MANAGED_INSTALL_NOT_CURRENT');
  const state=directory(settings.state_path,true);if(state.dev.toString()!==settings.state_dev||state.ino.toString()!==settings.state_ino||process.env.APP_STUDIO_STATE_DIR!==undefined&&process.env.APP_STUDIO_STATE_DIR!==settings.state_path)throw Error('MANAGED_STATE_BINDING_CHANGED');
  inspectManagedState(settings.state_path);
  const after=regular(path);if(before.dev!==after.dev||before.ino!==after.ino)throw Error('MANAGED_CATALOG_CHANGED');
  process.env.APP_STUDIO_STATE_DIR=settings.state_path;let closed=false;
  return Object.freeze({generation:receipt.generation,digest,close(){if(!closed){closed=true;db.close();}}});
 }catch{try{db?.close();}catch{}throw Error('MANAGED_LIFECYCLE_DENIED');}
}
