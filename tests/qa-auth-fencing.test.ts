import test from 'node:test';
import assert from 'node:assert/strict';
import {studio} from './phase2-helpers.ts';

const approval={approvalId:'qa-auth-fence-approval',policyRef:'qa-auth-fence-policy'};
const stopped=async()=>({stopped:true,evidenceRef:'qa-synthetic-supervisor-stopped'});

for(const action of ['recovery','shutdown','replacement-operation'] as const)
test('QA-AF held authenticate '+action+' prevents subsequent status and preserves replacement reservation',async()=>{
  const f=await studio();let release!:()=>void,started!:()=>void;
  const held=new Promise<void>(resolve=>release=resolve),entered=new Promise<void>(resolve=>started=resolve);
  let authCalls=0,statusCalls=0,replacement:string|undefined;
  let pending:Promise<unknown>|undefined;
  try{
    f.fake.authenticate=async()=>{authCalls++;started();await held;return {authenticated:true,identityVerified:true};};
    f.fake.status=async()=>{statusCalls++;return {status:'ready',authenticated:true,identityVerified:true};};
    pending=f.manager.connectAccount(f.account.id);const outcome=pending.catch(error=>error);
    await entered;
    const old=f.registry.pendingAccountOperations()[0]!.operationId;
    if(action==='recovery'){
      const recovered=await f.manager.recoverAccountOperation(f.account.id,old,approval,stopped);
      replacement=f.registry.beginAccountOperation(f.account.id,recovered.revision);
    }else if(action==='replacement-operation'){
      // Trusted registry replacing an operation without changing revision tests
      // exact-operation fencing independently from the revision check.
      f.registry.endAccountOperation(f.account.id,old);
      replacement=f.registry.beginAccountOperation(f.account.id,f.account.revision);
    }else{
      const report=await f.manager.shutdown(20);
      assert.equal(report.canCloseJournal,false);assert.equal(report.pendingLocalOperations,1);
    }
    release();const error=await outcome;
    assert.ok(error instanceof Error);
    assert.equal(error.message,action==='shutdown'?'ACCOUNT_MANAGER_CLOSING':'ACCOUNT_OPERATION_FENCED');
    assert.equal(authCalls,1);assert.equal(statusCalls,0);
    if(replacement){
      assert.equal(f.registry.pendingAccountOperations()[0]?.operationId,replacement);
      f.registry.endAccountOperation(f.account.id,replacement);
    }else assert.equal(f.registry.pendingAccountOperations().length,0);
    if(action==='recovery')assert.equal(f.registry.getAccount(f.account.id).status,'unknown');
    if(action==='shutdown')assert.equal((await f.manager.shutdown(20)).canCloseJournal,true);
  }finally{release?.();await pending?.catch(()=>{});f.journal.close();}
});

test('QA-AF normal held authenticate proceeds once to status and commits metadata after release',async()=>{
  const f=await studio();let release!:()=>void,started!:()=>void;
  const held=new Promise<void>(resolve=>release=resolve),entered=new Promise<void>(resolve=>started=resolve);
  let authCalls=0,statusCalls=0;let pending:Promise<unknown>|undefined;
  try{
    f.fake.authenticate=async()=>{authCalls++;started();await held;return {authenticated:true,identityVerified:true};};
    f.fake.status=async()=>{statusCalls++;return {status:'ready',authenticated:true,identityVerified:true};};
    const before=f.registry.getAccount(f.account.id);pending=f.manager.connectAccount(f.account.id);await entered;
    assert.equal(statusCalls,0);assert.equal(f.registry.pendingAccountOperations().length,1);
    release();await pending;
    const after=f.registry.getAccount(f.account.id);
    assert.equal(authCalls,1);assert.equal(statusCalls,1);assert.equal(after.revision,before.revision+1);
    assert.equal(after.status,'ready');assert.equal(f.registry.pendingAccountOperations().length,0);
    assert.equal((await f.manager.shutdown(20)).canCloseJournal,true);
  }finally{release?.();await pending?.catch(()=>{});f.journal.close();}
});

test('QA-AF failed held authenticate does not launch status and retains recovered unknown state',async()=>{
  const f=await studio();let release!:()=>void,started!:()=>void;
  const held=new Promise<void>(resolve=>release=resolve),entered=new Promise<void>(resolve=>started=resolve);
  let statusCalls=0;let pending:Promise<unknown>|undefined;
  try{
    f.fake.authenticate=async()=>{started();await held;throw Error('SYNTHETIC_PRIVATE_AUTH_ERROR');};
    f.fake.status=async()=>{statusCalls++;return {status:'ready',authenticated:true,identityVerified:true};};
    pending=f.manager.connectAccount(f.account.id);const observed=pending.catch(error=>error);await entered;
    const operation=f.registry.pendingAccountOperations()[0]!.operationId;
    await f.manager.recoverAccountOperation(f.account.id,operation,approval,stopped);
    release();const error=await observed;
    assert.ok(error instanceof Error);assert.equal(error.message,'ACCOUNT_SYNC_FAILED');assert.equal(statusCalls,0);
    assert.equal(f.registry.getAccount(f.account.id).status,'unknown');assert.equal(f.registry.pendingAccountOperations().length,0);
  }finally{release?.();await pending?.catch(()=>{});f.journal.close();}
});
