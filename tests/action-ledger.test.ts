import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {existsSync,readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {RuleHostGateway} from '@agent-studio/provider-headless';
import {actionFixture,actionReceipt} from './action-ledger-helpers.ts';
const signal=()=>new AbortController().signal;

test('durable write commits intent/outcome without payload and prevents replay after reopen/new execution',async()=>{
 const f=await actionFixture();try{
  const action={executionId:f.context.executionId,actionId:'first',kind:'write' as const,path:'result.txt',text:'SYNTHETIC_PRIVATE_OUTPUT'};
  assert.equal(f.gateway.durability,'persistent');await f.gateway.dispatch(action,signal());const record=f.journal.actions.get(action.executionId,action.actionId)!;
  assert.equal(record.outcome,'completed');assert.equal(JSON.stringify(record).includes(action.text),false);assert.equal(JSON.stringify(record).includes(action.path),false);
  const other=new SQLiteExecutionJournal(f.directory,{clock:()=>1000});try{await assert.rejects(new RuleHostGateway({...f.options,ledger:other.actions}).dispatch({...action,actionId:'second'},signal()),/LEDGER_DENIED/);assert.deepEqual(other.actions.get(action.executionId,action.actionId),record);}finally{other.close();}
  f.cancel();const next=f.begin();await assert.rejects(new RuleHostGateway({...f.options,execution:next.run}).dispatch({...action,executionId:next.run.executionId,actionId:'third'},signal()),/LEDGER_DENIED/);assert.equal(readFileSync(join(f.workspace,'result.txt'),'utf8'),action.text);
 }finally{f.journal.close();}
});

test('permission/schema/preabort failures have no durable intent, missing durable ledger fails closed',async()=>{
 const f=await actionFixture();try{
  const action={executionId:f.context.executionId,actionId:'denied',kind:'command' as const,commandId:'fixture-check'};
  await assert.rejects(new RuleHostGateway({...f.options,tools:'none'}).dispatch(action,signal()),/TOOLS_DISABLED/);assert.equal(f.journal.actions.get(action.executionId,action.actionId),undefined);
  const controller=new AbortController();controller.abort();await assert.rejects(f.gateway.dispatch(action,controller.signal),/CANCELLED/);assert.equal(f.journal.actions.pending(f.context.taskId),false);
  const {ledger:ignored,...withoutLedger}=f.options;void ignored;assert.throws(()=>new RuleHostGateway(withoutLedger),/DURABLE_LEDGER_REQUIRED/);assert.equal(new RuleHostGateway({...withoutLedger,requireDurableLedger:false}).durability,'memory-only');
 }finally{f.journal.close();}
});

test('unknown outcome blocks task admission and fresh dispatch until fenced exact reconciliation; no replay after not-applied',async()=>{
 const f=await actionFixture();try{
  const action={executionId:f.context.executionId,actionId:'unknown',kind:'command' as const,commandId:'fixture-check'};
  await assert.rejects(new RuleHostGateway({...f.options,command:async()=>{throw Error('PRIVATE_CALLBACK');}}).dispatch(action,signal()),/^Error: HOST_EFFECT_OUTCOME_UNKNOWN$/);
  const record=f.journal.actions.get(action.executionId,action.actionId)!;assert.equal(record.outcome,'unknown');const receipt=actionReceipt(action.executionId,action.actionId,record.intentHash);
  assert.throws(()=>f.journal.actions.reconcile(receipt),/NOT_FENCED/);f.expire();assert.throws(()=>f.begin(),/RECONCILIATION_REQUIRED/);
  assert.throws(()=>f.journal.actions.reconcile({...receipt,intentHash:'0'.repeat(64)}),/CONFLICT/);
  f.journal.actions.reconcile({...receipt,resolution:'not-applied'});assert.equal(f.journal.actions.pending(f.context.taskId),false);
  assert.throws(()=>f.journal.actions.reconcile(receipt),/CONFLICT/);assert.throws(()=>f.journal.actions.finish({executionId:record.executionId,actionId:record.actionId,effectiveHash:record.effectiveHash,effectHash:record.effectHash,kind:record.kind,intentHash:record.intentHash},'completed'),/STALE/);
  const next=f.begin(),gateway=new RuleHostGateway({...f.options,execution:next.run});await assert.rejects(gateway.dispatch({...action,executionId:next.run.executionId,actionId:'again'},signal()),/LEDGER_DENIED/);
  assert.equal((await gateway.dispatch({...action,executionId:next.run.executionId,actionId:'different',commandId:'fixture-other'},signal())).kind,'command');
 }finally{f.journal.close();}
});

test('cancel while handler pending keeps unknown fenced; late completion cannot acknowledge after reconciliation',async()=>{
 const f=await actionFixture();let release!:()=>void;try{
  const controller=new AbortController(),gateway=new RuleHostGateway({...f.options,command:async()=>{await new Promise<void>(r=>release=r);return {exitCode:0};}}),action={executionId:f.context.executionId,actionId:'held',kind:'command' as const,commandId:'fixture-check'};
  const promise=gateway.dispatch(action,controller.signal);assert.equal(gateway.idle,false);f.cancel();controller.abort();assert.throws(()=>f.begin(),/RECONCILIATION_REQUIRED/);
  const record=f.journal.actions.get(action.executionId,action.actionId)!;assert.equal(record.outcome,'pending');
  // Synthetic supervisor receipt only; real caller must terminate the old worker first.
  f.journal.actions.reconcile(actionReceipt(action.executionId,action.actionId,record.intentHash));release();await assert.rejects(promise,/UNKNOWN/);assert.equal(gateway.idle,false);assert.equal(f.journal.actions.get(action.executionId,action.actionId)?.outcome,'pending');
 }finally{release?.();f.journal.close();}
});

test('outcome acknowledgement failure never reports success and retains pending evidence',async()=>{
 const f=await actionFixture();try{
  const gateway=new RuleHostGateway({...f.options,ledger:{reserve:f.journal.actions.reserve.bind(f.journal.actions),finish(){throw Error('PRIVATE_STORAGE');}}});
  await assert.rejects(gateway.dispatch({executionId:f.context.executionId,actionId:'ack',kind:'write',path:'result.txt',text:'SYNTHETIC'},signal()),/^Error: HOST_EFFECT_OUTCOME_UNKNOWN$/);assert.equal(existsSync(join(f.workspace,'result.txt')),true);assert.equal(f.journal.actions.get(f.context.executionId,'ack')?.outcome,'pending');assert.equal(gateway.idle,false);f.expire();assert.throws(()=>f.begin(),/RECONCILIATION_REQUIRED/);
 }finally{f.journal.close();}
});

for(const mode of ['before-effect','after-effect','completed'])test('SIGKILL '+mode+' persists reservation/outcome and prevents automatic replay',async()=>{
 const f=await actionFixture();const child=spawn(process.execPath,[fileURLToPath(new URL('./action-ledger-worker.mjs',import.meta.url)),f.directory,f.workspace,f.context.executionId,mode],{stdio:['ignore','pipe','pipe'],env:{PATH:'/usr/bin:/bin',TMPDIR:'/private/tmp'}});let stderr='';child.stderr!.on('data',x=>stderr+=x);
 try{
  await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('CHILD_READY_TIMEOUT '+stderr)),5000);child.stdout!.on('data',x=>{if(String(x).includes('ACTION_READY')){clearTimeout(timer);resolve();}});child.once('exit',()=>{clearTimeout(timer);reject(Error('EARLY_EXIT '+stderr));});child.once('error',reject);});
  const exited=once(child,'exit');child.kill('SIGKILL');await exited;
  const other=new SQLiteExecutionJournal(f.directory,{clock:()=>1200});try{
   const record=other.actions.get(f.context.executionId,'worker-action')!;assert.equal(record.outcome,mode==='completed'?'completed':'pending');assert.equal(existsSync(join(f.workspace,'marker.txt')),mode==='after-effect');assert.equal(existsSync(join(f.workspace,'result.txt')),mode==='completed');other.recoverInterrupted();
   if(mode!=='completed'){assert.throws(()=>f.begin(),/RECONCILIATION_REQUIRED/);other.actions.reconcile({...actionReceipt(record.executionId,record.actionId,record.intentHash),resolution:mode==='after-effect'?'applied':'not-applied'});}
   const next=f.begin(),gateway=new RuleHostGateway({...f.options,execution:next.run});await assert.rejects(gateway.dispatch(mode==='completed'?{executionId:next.run.executionId,actionId:'retry',kind:'write',path:'result.txt',text:'SYNTHETIC_EFFECT'}:{executionId:next.run.executionId,actionId:'retry',kind:'command',commandId:'fixture-check'},signal()),/LEDGER_DENIED/);
  }finally{other.close();}
 }finally{if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}f.journal.close();}
});

test('schema11 migration creates immutable ledger without altering execution pins',async()=>{
 const f=await actionFixture();await f.gateway.dispatch({executionId:f.context.executionId,actionId:'done',kind:'command',commandId:'fixture-check'},signal());const record=f.journal.actions.get(f.context.executionId,'done');f.journal.close();
 const db=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.throws(()=>db.exec('DELETE FROM host_action_intents'),/IMMUTABLE/);assert.throws(()=>db.exec('UPDATE host_action_outcomes SET outcome=\'unknown\''),/IMMUTABLE/);db.exec('PRAGMA user_version=11');}finally{db.close();}
 const journal=new SQLiteExecutionJournal(f.directory,{clock:()=>1000});try{assert.deepEqual(journal.actions.get(f.context.executionId,'done'),record);assert.equal(journal.rules.execution(f.context.executionId)?.hash,f.rules.hash);}finally{journal.close();}
 const legacy=await actionFixture();legacy.journal.close();const old=new DatabaseSync(join(legacy.directory,'execution.sqlite'));old.exec('DROP TABLE host_action_reconciliations; DROP TABLE host_action_outcomes; DROP TABLE host_action_intents; PRAGMA user_version=11');old.close();
 const migrated=new SQLiteExecutionJournal(legacy.directory,{clock:()=>1000});try{assert.equal(migrated.actions.pending(legacy.context.taskId),false);await new RuleHostGateway({...legacy.options,ledger:migrated.actions}).dispatch({executionId:legacy.context.executionId,actionId:'migrated',kind:'command',commandId:'fixture-check'},signal());assert.equal(migrated.actions.get(legacy.context.executionId,'migrated')?.outcome,'completed');assert.equal(migrated.rules.execution(legacy.context.executionId)?.hash,legacy.rules.hash);}finally{migrated.close();}
});
