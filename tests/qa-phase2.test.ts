import test from 'node:test';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {Account} from '@agent-studio/database';
import type {AccountStatus,ProviderAdapter} from '@agent-studio/provider-sdk';
import {AccountManager} from '@agent-studio/account-manager';
import {studio,managedInput} from './phase2-helpers.ts';
import {collect} from './helpers.ts';

test('QA-P2-01 approval metadata is captured before asynchronous provider validation',async()=>{
  const f=await studio();let release!:()=>void;
  try{
    const replacement=f.registry.createAccount({name:'QA replacement',providerId:'fake',profileId:'qa-replacement-profile'});
    await f.manager.connectAccount(replacement.id);
    const capabilities=f.fake.capabilities();const held=new Promise<void>(resolve=>release=resolve);
    (f.fake as ProviderAdapter).capabilities=async()=>{await held;return capabilities;};
    const approval={approvalId:'qa-before-approval',policyRef:'qa-before-policy'};
    const pending=f.manager.bind(f.agent.id,replacement.id,f.binding.id,approval);
    approval.approvalId='qa-mutated-approval';approval.policyRef='qa-mutated-policy';release();
    const binding=await pending;
    assert.deepEqual(f.registry.bindingApproval(binding.id),{approvalId:'qa-before-approval',policyRef:'qa-before-policy'});
  }finally{release?.();f.journal.close();}
});

test('QA-P2-02 disabled belongs to local account archive and cannot be accepted from provider status',async()=>{
  const f=await studio();
  try{
    const before=f.registry.getAccount(f.account.id);
    assert.throws(()=>f.registry.setAccountStatus(before.id,before.revision,
      {status:'disabled',authenticated:false,identityVerified:false} as unknown as AccountStatus),/INVALID_ACCOUNT_STATUS/);
    assert.deepEqual(f.registry.getAccount(before.id),before);
    f.fake.status=async()=>({status:'disabled',authenticated:false,identityVerified:false} as unknown as AccountStatus);
    await assert.rejects(f.manager.refreshAccount(before.id),/INVALID_ACCOUNT_STATUS/);
    assert.equal(f.registry.getAccount(before.id).revision,before.revision);
    const operation=f.registry.beginAccountOperation(before.id,before.revision);f.registry.endAccountOperation(before.id,operation);
    const unused=f.registry.createAccount({name:'QA local archive',providerId:'fake',profileId:'qa-archive-profile'});
    const archived:Account=f.registry.archiveAccount(unused.id,unused.revision);assert.equal(archived.status,'disabled');
  }finally{f.journal.close();}
});

test('QA-P2-03 pending account operation stays fail-closed across reopen without allowing bind/status override',async()=>{
  const f=await studio();const operation=f.registry.beginAccountOperation(f.account.id,f.account.revision);
  f.journal.close();const reopened=new SQLiteExecutionJournal(f.directory);
  try{
    const registry=reopened.registry,manager=new AccountManager(reopened,f.providers);
    assert.equal(reopened.bindingsRequired(),true);
    assert.throws(()=>registry.unbind(f.agent.id,f.binding.id),/ACCOUNT_OPERATION_ACTIVE/);
    await assert.rejects(collect(manager.execute(managedInput(f.agent.id))),/ACCOUNT_OPERATION_ACTIVE/);
    assert.throws(()=>registry.setAccountStatus(f.account.id,f.account.revision,
      {status:'ready',authenticated:true,identityVerified:true}),/ACCOUNT_OPERATION_ACTIVE/);
    registry.endAccountOperation(f.account.id,operation);
    assert.equal((await collect(manager.execute(managedInput(f.agent.id)))).at(-1)?.type,'completed');
  }finally{reopened.close();}
});

test('QA-P2-04 binding captured before async capabilities cannot run after another connection rebinds',async()=>{
  const f=await studio(),other=new SQLiteExecutionJournal(f.directory);let release!:()=>void;
  try{
    const replacement=f.registry.createAccount({name:'QA concurrent replacement',providerId:'fake',profileId:'qa-concurrent-profile'});
    await f.manager.connectAccount(replacement.id);
    const caps=f.fake.capabilities(),held=new Promise<void>(resolve=>release=resolve);
    (f.fake as ProviderAdapter).capabilities=async()=>{await held;return caps;};
    const run=managedInput(f.agent.id),pending=collect(f.manager.execute(run));
    other.registry.bind(f.agent.id,replacement.id,f.binding.id,{approvalId:'qa-owner-ref',policyRef:'qa-policy-ref'});
    release();await assert.rejects(pending,/EXECUTION_BINDING_MISMATCH/);
    assert.equal(f.journal.get(run.executionId),undefined);
    assert.equal(f.registry.bindingHistory(f.agent.id).length,2);
  }finally{release?.();other.close();f.journal.close();}
});

test('QA-P2-05 unbind then bind still requires persisted rebind approval references',async()=>{
  const f=await studio();
  try{
    f.registry.unbind(f.agent.id,f.binding.id);
    await assert.rejects(f.manager.bind(f.agent.id,f.account.id,null),/REBIND_APPROVAL_REQUIRED/);
    const next=await f.manager.bind(f.agent.id,f.account.id,null,{approvalId:'qa-return-approved',policyRef:'qa-return-policy'});
    assert.deepEqual(f.registry.bindingApproval(next.id),{approvalId:'qa-return-approved',policyRef:'qa-return-policy'});
    assert.equal(f.registry.bindingHistory(f.agent.id).length,2);
  }finally{f.journal.close();}
});
