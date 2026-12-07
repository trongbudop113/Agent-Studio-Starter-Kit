import test from 'node:test';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import {studio,managedInput} from './phase2-helpers.ts';
import {collect} from './helpers.ts';
const approval={approvalId:'fixture-owner',policyRef:'fixture-policy'};
const stopped=async()=>({stopped:true,evidenceRef:'fixture-supervisor-stopped'});

test('stale account operation recovery requires stopped-worker proof, invalidates status and persists receipt on reopen',async()=>{
  const f=await studio(),operation=f.registry.beginAccountOperation(f.account.id,f.account.revision);
  try{
    await assert.rejects(f.manager.recoverAccountOperation(f.account.id,operation,approval,async()=>({stopped:false,evidenceRef:'unknown'})),/NOT_CONFIRMED_STOPPED/);
    assert.equal(f.registry.pendingAccountOperations().length,1);
    const account=await f.manager.recoverAccountOperation(f.account.id,operation,approval,stopped);
    assert.equal(account.status,'unknown');assert.equal(account.identityVerified,false);assert.equal(account.revision,f.account.revision+1);
    await assert.rejects(collect(f.manager.execute(managedInput(f.agent.id))),/ACCOUNT_NOT_READY/);
    assert.equal(f.registry.pendingAccountOperations().length,0);
    assert.equal(f.registry.operationRecovery(operation)?.approvalId,approval.approvalId);
    await f.manager.refreshAccount(account.id);assert.equal((await collect(f.manager.execute(managedInput(f.agent.id)))).at(-1)?.type,'completed');
  }finally{f.journal.close();}
  const reopen=new SQLiteExecutionJournal(f.directory);try{assert.equal(reopen.registry.operationRecovery(operation)?.supervisorRef,'fixture-supervisor-stopped');}finally{reopen.close();}
});

test('late old auth/status completion cannot overwrite recovered revision or remove a new reservation',async()=>{
  const f=await studio();let release!:()=>void;
  try{
    const original=f.fake.status.bind(f.fake),held=new Promise<void>(resolve=>release=resolve);f.fake.status=async p=>{await held;return original(p);};
    const pending=f.manager.refreshAccount(f.account.id);await Promise.resolve();
    const operation=f.registry.pendingAccountOperations()[0]!.operationId;
    const recovered=await f.manager.recoverAccountOperation(f.account.id,operation,approval,stopped);
    const next=f.registry.beginAccountOperation(f.account.id,recovered.revision);release();
    await assert.rejects(pending,/REGISTRY_REVISION_CONFLICT/);
    assert.equal(f.registry.pendingAccountOperations()[0]?.operationId,next);
    assert.equal(f.registry.getAccount(f.account.id).status,'unknown');f.registry.endAccountOperation(f.account.id,next);
  }finally{release?.();f.journal.close();}
});

test('concurrent recovery CAS has one winner and does not silently clear a replaced operation',async()=>{
  const f=await studio(),op=f.registry.beginAccountOperation(f.account.id,f.account.revision),other=new SQLiteExecutionJournal(f.directory);
  try{
    const a=new AccountManager(other,f.providers),results=await Promise.allSettled([
      f.manager.recoverAccountOperation(f.account.id,op,approval,stopped),a.recoverAccountOperation(f.account.id,op,approval,stopped)]);
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(f.registry.pendingAccountOperations().length,0);
    assert.ok(f.registry.operationRecovery(op));
  }finally{other.close();f.journal.close();}
});

test('shutdown cancels/drains paused consumer, waits local provider idle and rejects new operations',async()=>{
  const f=await studio({scenario:'hang'}),run=managedInput(f.agent.id);try{
    const stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();
    const result=await f.manager.shutdown();assert.deepEqual(result,{streamsClosed:true,providerCleanupConfirmed:true,pendingAccountOperations:0,pendingLocalOperations:0,canCloseJournal:true});
    assert.equal(f.journal.get(run.executionId)?.state,'cancelled');
    assert.throws(()=>f.manager.execute(managedInput(f.agent.id)),/MANAGER_CLOSING/);
    await assert.rejects(f.manager.refreshAccount(f.account.id),/MANAGER_CLOSING/);
    assert.equal((await f.manager.shutdown()).canCloseJournal,true);
  }finally{f.journal.close();}
});

test('shutdown preserves pending account reservations and prevents claiming journal is safe to close',async()=>{
  const f=await studio(),op=f.registry.beginAccountOperation(f.account.id,f.account.revision);try{
    const result=await f.manager.shutdown();assert.equal(result.canCloseJournal,false);assert.equal(result.pendingAccountOperations,1);
    await f.manager.recoverAccountOperation(f.account.id,op,approval,stopped);assert.equal((await f.manager.shutdown()).canCloseJournal,true);
  }finally{f.journal.close();}
});

test('shutdown rejects a bind which was pending asynchronous capability validation',async()=>{
  const f=await studio();let release!:()=>void;try{
    const caps=f.fake.capabilities(),held=new Promise<void>(resolve=>release=resolve);
    (f.fake as ProviderAdapter).capabilities=async()=>{await held;return caps;};
    const pending=f.manager.bind(f.agent.id,f.account.id,f.binding.id,approval);
    await f.manager.shutdown(50);release();await assert.rejects(pending,/MANAGER_CLOSING/);
    assert.equal(f.registry.activeBinding(f.agent.id)?.id,f.binding.id);
  }finally{release?.();f.journal.close();}
});

test('v2 to v3 migration preserves registry history and pending auth reservation without auto-recovery',async()=>{
  const {DatabaseSync}=await import('node:sqlite'),{join}=await import('node:path');
  const f=await studio(),op=f.registry.beginAccountOperation(f.account.id,f.account.revision);f.journal.close();
  const old=new DatabaseSync(join(f.directory,'execution.sqlite'));old.exec('DROP TABLE studio_operation_recovery; PRAGMA user_version=2;');old.close();
  const migrated=new SQLiteExecutionJournal(f.directory);try{
    assert.equal(migrated.registry.bindingHistory(f.agent.id)[0]?.id,f.binding.id);
    assert.equal(migrated.registry.pendingAccountOperations()[0]?.operationId,op);
    const manager=new AccountManager(migrated,f.providers);await manager.recoverAccountOperation(f.account.id,op,approval,stopped);
    assert.equal(migrated.registry.getAccount(f.account.id).status,'unknown');
  }finally{migrated.close();}
});

test('shutdown stays bounded and cannot confirm an adapter with absent or hanging local cleanup support',async()=>{
  for(const absent of [true,false]){
    const f=await studio();try{
      await collect(f.manager.execute(managedInput(f.agent.id)));
      if(absent)Object.defineProperty(f.fake,'waitForIdle',{value:undefined});else f.fake.waitForIdle=()=>new Promise<boolean>(()=>{});
      const report=await f.manager.shutdown(20);assert.equal(report.streamsClosed,true);assert.equal(report.providerCleanupConfirmed,false);assert.equal(report.canCloseJournal,false);
    }finally{f.journal.close();} // fixture provider has no external resources; no production close is inferred
  }
});

// Each manager owns lifecycle of its journal instance; another manager must open
// its own SQLite connection so pending local callbacks cannot evade close guards.
test('one journal instance cannot have two independent lifecycle managers',async()=>{
  const f=await studio();try{assert.throws(()=>new AccountManager(f.journal,f.providers),/JOURNAL_MANAGER_ALREADY_OWNED/);}finally{f.journal.close();}
});

test('recovery or shutdown fences auth not yet launched during asynchronous provider lookup',async()=>{
  for(const action of ['recover','shutdown'] as const){
    const f=await studio();let release!:()=>void;let authCalls=0,statusCalls=0;
    try{
      const capabilities=f.fake.capabilities(),held=new Promise<void>(resolve=>release=resolve);
      (f.fake as ProviderAdapter).capabilities=async()=>{await held;return capabilities;};
      f.fake.authenticate=async()=>{authCalls++;return {authenticated:true,identityVerified:true};};
      f.fake.status=async()=>{statusCalls++;return {status:'ready',authenticated:true,identityVerified:true};};
      const pending=f.manager.connectAccount(f.account.id),operation=f.registry.pendingAccountOperations()[0]!.operationId;
      if(action==='recover')await f.manager.recoverAccountOperation(f.account.id,operation,approval,stopped);
      else assert.equal((await f.manager.shutdown(20)).canCloseJournal,false);
      release();await assert.rejects(pending,action==='recover'?/ACCOUNT_OPERATION_FENCED/:/ACCOUNT_MANAGER_CLOSING/);
      assert.equal(authCalls,0);assert.equal(statusCalls,0);assert.equal(f.registry.pendingAccountOperations().length,0);
    }finally{release?.();f.journal.close();}
  }
});
