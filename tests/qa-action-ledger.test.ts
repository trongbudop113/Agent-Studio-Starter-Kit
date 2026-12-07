import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {existsSync,readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {RuleHostGateway} from '@agent-studio/provider-headless';
import {CheckpointEngine,RecoveryCoordinator} from '@agent-studio/checkpoint-engine';
import {AccountManager} from '@agent-studio/account-manager';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import type {HostActionIntent,HostActionReservation} from '@agent-studio/rule-engine';
import {actionFixture,actionReceipt} from './action-ledger-helpers.ts';
import {temporary} from './helpers.ts';
import {content,expected,receipt} from './phase3-helpers.ts';
import {budget} from './readback-helpers.ts';
const signal=()=>new AbortController().signal;
const reservation=(record:HostActionReservation):HostActionReservation=>({executionId:record.executionId,actionId:record.actionId,effectiveHash:record.effectiveHash,effectHash:record.effectHash,kind:record.kind,intentHash:record.intentHash});
const intent=(f:Awaited<ReturnType<typeof actionFixture>>,actionId='qa-intent',effectHash='a'.repeat(64)):HostActionIntent=>({executionId:f.context.executionId,actionId,effectiveHash:f.rules.hash,effectHash,kind:'command'});
const db=(directory:string)=>new DatabaseSync(join(directory,'execution.sqlite'));

 test('QA-AL01 intent transaction failure dispatches zero effects and leaves no durable pending row',async()=>{
 const f=await actionFixture(),raw=db(f.directory);let effects=0;try{raw.exec("CREATE TRIGGER qa_reserve_failure BEFORE INSERT ON host_action_intents BEGIN SELECT RAISE(ABORT,'SYNTHETIC_PRIVATE_STORAGE'); END;");const g=new RuleHostGateway({...f.options,command:async()=>{effects++;return {exitCode:0};}});await assert.rejects(g.dispatch({executionId:f.context.executionId,actionId:'reserve-fails',kind:'command',commandId:'fixture-check'},signal()),e=>e instanceof Error&&e.message==='HOST_LEDGER_DENIED');assert.equal(effects,0);assert.equal(f.journal.actions.pending(f.context.taskId),false);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM host_action_intents').get()!['n'],0);}finally{raw.close();f.journal.close();}
});

test('QA-AL02 raw DB outcomes contain no write text, paths, query strings or handler results',async()=>{
 const f=await actionFixture(),raw=db(f.directory);try{const text='SYNTHETIC_PRIVATE_LEDGER_PAYLOAD',path='ledger-artifact.txt',url='https://fixture.example/resource?opaque=SYNTHETIC_PRIVATE_QUERY';await f.gateway.dispatch({executionId:f.context.executionId,actionId:'private-write',kind:'write',path,text},signal());await f.gateway.dispatch({executionId:f.context.executionId,actionId:'private-url',kind:'network',url},signal());const tables=['host_action_intents','host_action_outcomes','host_action_reconciliations'],serialized=JSON.stringify(tables.map(t=>raw.prepare('SELECT * FROM '+t).all()));for(const secret of [text,path,url,'SYNTHETIC_PRIVATE_QUERY'])assert.equal(serialized.includes(secret),false);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM host_action_intents').get()!['n'],2);assert.equal(readFileSync(join(f.workspace,path),'utf8'),text);}finally{raw.close();f.journal.close();}
});

test('QA-AL03 actual process/connection race admits one reservation and blocks other task effect',async()=>{
 const f=await actionFixture(),raw=db(f.directory);try{const worker=fileURLToPath(new URL('./qa-action-ledger-worker.mjs',import.meta.url));const run=(i:HostActionIntent)=>new Promise<Record<string,string>>((resolve,reject)=>{const child=spawn(process.execPath,[worker,f.directory,JSON.stringify(i)],{env:{PATH:'/usr/bin:/bin',HOME:temporary('qa-action-worker-home-'),TMPDIR:'/private/tmp'},stdio:['ignore','pipe','pipe']});let out='';child.stdout.on('data',b=>out+=b.toString());child.on('error',reject);child.on('close',code=>{try{assert.equal(code,0);resolve(JSON.parse(out));}catch(e){reject(e);}});});const outcomes=await Promise.all([run(intent(f,'race-a','a'.repeat(64))),run(intent(f,'race-b','b'.repeat(64)))]);assert.equal(outcomes.filter(o=>o['status']==='reserved').length,1);assert.equal(outcomes.filter(o=>o['reason']==='ACTION_RECONCILIATION_REQUIRED').length,1);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM host_action_intents').get()!['n'],1);}finally{raw.close();f.journal.close();}
});

test('QA-AL04 repository rejects wrong pin, terminal/expired lease and stored no-tools even without gateway',async()=>{
 for(const mode of ['pin','expired','terminal','tools'] as const){const f=await actionFixture();try{let i=intent(f);if(mode==='pin')i={...i,effectiveHash:'0'.repeat(64)};else if(mode==='expired')f.expire();else if(mode==='terminal')f.cancel();else{f.cancel();const executionId=randomUUID(),controls={modelId:'qa-model',configurationRef:'qa-config',maxOutputTokens:10,tools:'none' as const},caps={...f.caps,executionControls:[{...controls,tools:['none'] as const}]};f.journal.begin({...f.context,executionId},caps,100,f.context.profile,undefined,controls,{trust:'trusted-fixture',externalSandboxVerified:false},f.pin);i={...i,executionId};}assert.throws(()=>f.journal.actions.reserve(i),mode==='pin'?/RULE_PIN_MISMATCH/:mode==='tools'?/PERMISSION_DENIED/:/STALE_EXECUTION/);assert.equal(f.journal.actions.pending(f.context.taskId),false);}finally{f.journal.close();}}
});

test('QA-AL05 outcome insert failure after effect stays pending and keeps gateway cleanup unconfirmed',async()=>{
 const f=await actionFixture(),raw=db(f.directory);try{raw.exec("CREATE TRIGGER qa_ack_failure BEFORE INSERT ON host_action_outcomes BEGIN SELECT RAISE(ABORT,'PRIVATE_ACK_FAILURE'); END;");await assert.rejects(f.gateway.dispatch({executionId:f.context.executionId,actionId:'ack-fails',kind:'write',path:'ack-result.txt',text:'Synthetic'},signal()),e=>e instanceof Error&&e.message==='HOST_EFFECT_OUTCOME_UNKNOWN');assert.equal(existsSync(join(f.workspace,'ack-result.txt')),true);assert.equal(f.journal.actions.get(f.context.executionId,'ack-fails')?.outcome,'pending');assert.equal(f.gateway.idle,false);f.expire();assert.throws(()=>f.begin(),/RECONCILIATION_REQUIRED/);}finally{raw.close();f.journal.close();}
});

test('QA-AL06 immutable unknown + not-applied receipt never frees fingerprint for another execution',async()=>{
 const f=await actionFixture(),raw=db(f.directory);try{const r=f.journal.actions.reserve(intent(f));f.journal.actions.finish(r,'unknown');f.journal.actions.finish(r,'unknown');assert.throws(()=>f.journal.actions.finish(r,'completed'),/OUTCOME_CONFLICT/);f.cancel();assert.throws(()=>f.journal.actions.reconcile({...actionReceipt(r.executionId,r.actionId,r.intentHash),evidenceRef:''}),/SCHEMA_INVALID/);assert.equal(f.journal.actions.pending(f.context.taskId),true);f.journal.actions.reconcile({...actionReceipt(r.executionId,r.actionId,r.intentHash),resolution:'not-applied'});const next=f.begin();assert.throws(()=>f.journal.actions.reserve({...intent(f,'new-id'),executionId:next.run.executionId}),/ALREADY_CONSUMED/);assert.throws(()=>raw.exec('DELETE FROM host_action_reconciliations'),/IMMUTABLE/);assert.throws(()=>f.journal.actions.finish(r,'completed'),/STALE_EXECUTION|MISMATCH/);}finally{raw.close();f.journal.close();}
});

test('QA-AL07 recovery unresolved gate runs before tokenizer/driver/claim and preserves requested recovery ID',async()=>{
 const f=await actionFixture(),raw=db(f.directory);try{const s={projectId:f.context.projectId,agentId:f.context.agentId,taskId:f.context.taskId},version=f.journal.memory.put(s,0,{...content,workflowVersion:f.pin.workflowId,ruleVersionHashes:f.rules.ruleVersionHashes});f.cancel();const engine=new CheckpointEngine(f.journal,temporary('qa-actions-recovery-'));const index=engine.save(s,{executionId:f.context.executionId,sequence:1,gitHead:null,worktreeDiff:'Synthetic',artifacts:{},testEvidence:['fixture'],modelSettings:{model:null}});const next=f.begin(),r=f.journal.actions.reserve({...intent(f,'unresolved-recovery'),executionId:next.run.executionId});f.journal.actions.finish(r,'unknown');f.journal.append(next.lease,{type:'error',code:'CANCELLED',executionId:next.run.executionId,sequence:1,timestamp:new Date().toISOString()},'cancelled',null);let counters=0,drivers=0;const manager=new AccountManager(f.journal,new ProviderRegistry()),coordinator=new RecoveryCoordinator({journal:f.journal,engine,manager,counter:{async count(){counters++;throw Error('must not count');}},driver:{providerId:'fake',modelId:budget.modelId,configurationRef:budget.counterRef,ruleEnforcement:true,async run(){drivers++;throw Error('must not run');},async stop(){return true;}}}),id=randomUUID();await assert.rejects(coordinator.prepare(s,expected(version),receipt,{executionId:id,budget,maxContextBytes:4096,rulePin:f.pin}),/ACTION_RECONCILIATION_REQUIRED/);assert.equal(counters,0);assert.equal(drivers,0);assert.equal(f.journal.memory.recoveryAdmission(id),undefined);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM memory_recovery_claims').get()!['n'],0);assert.throws(()=>f.journal.memory.claimRecovery(index,id,receipt,undefined,next.run.executionId,f.pin),/RECONCILIATION_REQUIRED/);f.journal.actions.reconcile(actionReceipt(r.executionId,r.actionId,r.intentHash));f.journal.memory.claimRecovery(index,id,receipt,undefined,next.run.executionId,f.pin);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM memory_recovery_claims').get()!['n'],1);}finally{raw.close();f.journal.close();}
});

test('QA-AL08 true schema11 absence migrates without altering source pin or auto-generating intents',async()=>{
 const f=await actionFixture(),pin=f.journal.rules.execution(f.context.executionId)!.hash;f.journal.close();const raw=db(f.directory);raw.exec('DROP TABLE host_action_reconciliations; DROP TABLE host_action_outcomes; DROP TABLE host_action_intents; PRAGMA user_version=11');raw.close();const journal=new SQLiteExecutionJournal(f.directory,{clock:()=>1000});try{assert.equal(journal.rules.execution(f.context.executionId)?.hash,pin);assert.equal(journal.actions.pending(f.context.taskId),false);const r=journal.actions.reserve(intent(f));assert.equal(journal.actions.get(r.executionId,r.actionId)?.outcome,'pending');}finally{journal.close();}
});

test('QA-AL09 gateway ledger methods snapshot and optional absence explicitly reports memory-only',async()=>{
 const f=await actionFixture();try{f.journal.actions.reserve=()=>{throw Error('MUTATED_RESERVE');};f.journal.actions.finish=()=>{throw Error('MUTATED_FINISH');};await f.gateway.dispatch({executionId:f.context.executionId,actionId:'snapshot-ledger',kind:'command',commandId:'fixture-check'},signal());assert.equal(f.journal.actions.get(f.context.executionId,'snapshot-ledger')?.outcome,'completed');const {ledger:ignored,...base}=f.options;void ignored;assert.throws(()=>new RuleHostGateway(base),/DURABLE_LEDGER_REQUIRED/);assert.equal(new RuleHostGateway({...base,requireDurableLedger:false}).durability,'memory-only');}finally{f.journal.close();}
});

test('QA-AL10 completed outcome cannot be reconciled contradictory; separate connections see immutable outcome',async()=>{
 const f=await actionFixture();try{const r=f.journal.actions.reserve(intent(f));f.journal.actions.finish(r,'completed');f.cancel();const other=new SQLiteExecutionJournal(f.directory,{clock:()=>1000});try{assert.equal(other.actions.get(r.executionId,r.actionId)?.outcome,'completed');assert.throws(()=>other.actions.reconcile({...actionReceipt(r.executionId,r.actionId,r.intentHash),resolution:'not-applied'}),/RECONCILIATION_CONFLICT/);assert.equal(other.actions.get(r.executionId,r.actionId)?.reconciliation,null);const original=reservation(r);assert.throws(()=>other.actions.finish(original,'unknown'),/STALE_EXECUTION|OUTCOME_CONFLICT/);}finally{other.close();}}finally{f.journal.close();}
});
