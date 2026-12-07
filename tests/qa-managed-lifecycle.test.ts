import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,chmodSync,statSync,symlinkSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
// @ts-expect-error Main-only .mjs boundary is independently exercised without renderer authority.
import {acquireManagedLifecycle,inspectManagedState} from '../apps/desktop/managed-lifecycle.mjs';
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const canonical=(value:Record<string,unknown>)=>JSON.stringify(value,Object.keys(value).sort())+'\n';
function fixture(){
 const root=mkdtempSync('/private/tmp/agent-studio-qa-managed-');chmodSync(root,0o700);const state=join(root,'state');mkdirSync(state,{mode:0o700});const journal=join(state,'execution.sqlite');let db=new DatabaseSync(journal);db.exec('PRAGMA journal_mode=DELETE; PRAGMA user_version=22; CREATE TABLE executions(state TEXT); CREATE TABLE execution_tasks(active_execution_id TEXT);');db.close();chmodSync(journal,0o600);
 const digest='c'.repeat(64),resources=join(root,'versions',digest,'Agent Studio.app','Contents','Resources');mkdirSync(resources,{recursive:true});const path=join(root,'managed.sqlite');db=new DatabaseSync(path);db.exec('PRAGMA journal_mode=DELETE; PRAGMA user_version=1; CREATE TABLE settings(singleton INTEGER,state_path TEXT,state_dev TEXT,state_ino TEXT,journal_schema INTEGER); CREATE TABLE receipts(generation INTEGER PRIMARY KEY,operation_id TEXT,request_hash TEXT,body_json TEXT,body_hash TEXT);');const s=statSync(state,{bigint:true});db.prepare('INSERT INTO settings VALUES(1,?,?,?,22)').run(state,s.dev.toString(),s.ino.toString());
 const requestHash=hash(JSON.stringify({action:'install',digest,expectedGeneration:0})+'\n');const receipt={generation:1,operationId:'synthetic-install',requestHash,action:'install',previousDigest:null,currentDigest:digest,version:'1.0.0',maxVersion:'1.0.0',journalSchema:22,nativeEnabled:false,mergeEnabled:false,distributionReady:false};const body=canonical(receipt);db.prepare('INSERT INTO receipts VALUES(1,?,?,?,?)').run(receipt.operationId,requestHash,body,hash(body));db.close();chmodSync(path,0o600);
 return {root,state,journal,resources,path,receipt};
}
function isolatedEnvironment<T>(f:()=>T):T{const previous=process.env.APP_STUDIO_STATE_DIR;delete process.env.APP_STUDIO_STATE_DIR;try{return f();}finally{if(previous===undefined)delete process.env.APP_STUDIO_STATE_DIR;else process.env.APP_STUDIO_STATE_DIR=previous;}}
test('QA-ML01 shared process guard blocks exclusive updater until explicit process guard closes',()=>isolatedEnvironment(()=>{
 const f=fixture(),guard=acquireManagedLifecycle(f.resources,'1.0.0');const writer=new DatabaseSync(f.path,{timeout:0});try{assert.throws(()=>writer.exec('BEGIN EXCLUSIVE'),/locked|busy/);guard.close();writer.exec('BEGIN EXCLUSIVE');writer.exec('ROLLBACK');}finally{guard.close();writer.close();}
}));
test('QA-ML02 exclusive updater denies startup with no state writes',()=>isolatedEnvironment(()=>{
 const f=fixture(),before=readFileSync(f.journal),writer=new DatabaseSync(f.path);try{writer.exec('BEGIN EXCLUSIVE');assert.throws(()=>acquireManagedLifecycle(f.resources,'1.0.0'),/MANAGED_LIFECYCLE_DENIED/);assert.deepEqual(readFileSync(f.journal),before);}finally{writer.exec('ROLLBACK');writer.close();}
}));
test('QA-ML03 wrong state environment cannot silently rebind managed state',()=>isolatedEnvironment(()=>{
 const f=fixture();process.env.APP_STUDIO_STATE_DIR=join(f.root,'different-state');assert.throws(()=>acquireManagedLifecycle(f.resources,'1.0.0'),/MANAGED_LIFECYCLE_DENIED/);assert.equal(process.env.APP_STUDIO_STATE_DIR,join(f.root,'different-state'));
}));
test('QA-ML04 quiescence rejects every nonterminal and active task even with terminal execution',()=>{
 for(const state of ['running','paused_quota','paused_auth','interrupted','synthetic-unknown']){const f=fixture(),db=new DatabaseSync(f.journal);db.prepare('INSERT INTO executions VALUES(?)').run(state);db.close();assert.throws(()=>inspectManagedState(f.state,true),/UNRESOLVED/);}
 const f=fixture(),db=new DatabaseSync(f.journal);db.exec("INSERT INTO executions VALUES('completed'); INSERT INTO execution_tasks VALUES('synthetic-active')");db.close();assert.throws(()=>inspectManagedState(f.state,true),/UNRESOLVED/);
});
test('QA-ML05 journal sidecar alias fails before SQLite can touch synthetic target',()=>{
 const f=fixture(),target=join(f.root,'synthetic-sentinel');writeFileSync(target,'synthetic-only');symlinkSync(target,f.journal+'-wal');assert.throws(()=>inspectManagedState(f.state,true),/MANAGED_FILE_DENIED/);assert.equal(readFileSync(target,'utf8'),'synthetic-only');
});
test('QA-ML06 rehashed receipt generation must match authoritative SQL generation at startup',()=>isolatedEnvironment(()=>{
 const f=fixture(),db=new DatabaseSync(f.path);const receipt={...f.receipt,generation:999};const body=canonical(receipt);db.prepare('UPDATE receipts SET body_json=?,body_hash=?').run(body,hash(body));db.close();let guard:ReturnType<typeof acquireManagedLifecycle>|undefined;try{assert.throws(()=>{guard=acquireManagedLifecycle(f.resources,'1.0.0');},/MANAGED_LIFECYCLE_DENIED/);}finally{guard?.close();}
}));
test('QA-ML07 future state schema refuses before exact database bytes change',()=>{
 const f=fixture(),db=new DatabaseSync(f.journal);db.exec('PRAGMA user_version=23');db.close();const before=readFileSync(f.journal);assert.throws(()=>inspectManagedState(f.state,true),/SCHEMA_UNSUPPORTED/);assert.deepEqual(readFileSync(f.journal),before);
});
test('QA-ML08 canonical rehashed receipt action/request/maxVersion corruption fails closed',()=>isolatedEnvironment(()=>{
 for(const change of [{action:'rollback'},{maxVersion:'9.0.0'},{requestHash:'f'.repeat(64)}]){const f=fixture(),db=new DatabaseSync(f.path);const receipt={...f.receipt,...change},body=canonical(receipt);db.prepare('UPDATE receipts SET body_json=?,body_hash=?,request_hash=?').run(body,hash(body),receipt.requestHash);db.close();let guard:ReturnType<typeof acquireManagedLifecycle>|undefined;try{assert.throws(()=>{guard=acquireManagedLifecycle(f.resources,'1.0.0');},/MANAGED_LIFECYCLE_DENIED/);}finally{guard?.close();}}
}));
