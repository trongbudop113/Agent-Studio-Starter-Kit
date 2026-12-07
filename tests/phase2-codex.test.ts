import test from 'node:test';
import assert from 'node:assert/strict';
import {CodexAdapter} from '@agent-studio/provider-codex';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {AccountManager} from '@agent-studio/account-manager';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {codexRuntime} from './codex-runtime-helpers.ts';
import {managedInput} from './phase2-helpers.ts';
import {collect,temporary} from './helpers.ts';
for(const mode of ['complete','quota','cancel'] as const)
test('Phase2 managed binding -> core -> Codex child fixture -> journal '+mode,async()=>{
  const f=codexRuntime({'fixture-codex-a':mode},temporary('agent-studio-phase2-codex-'),{requireBindings:true});
  const providers=new ProviderRegistry(),adapter=new CodexAdapter({factory:f.factory,notificationTimeoutMs:1000});
  providers.register({id:'codex',state:'enabled',policy:'verified',reason:'Synthetic server fixture only',adapter});
  const manager=new AccountManager(f.journal,providers),r=f.journal.registry,role=r.createRole({name:'Developer'}),agent=r.createAgent({name:'Fixture Codex agent',roleId:role.id});
  let account=r.createAccount({name:'Fixture account',providerId:'codex',profileId:'fixture-codex-a'});const run=managedInput(agent.id);
  try{
    account=await manager.refreshAccount(account.id);assert.equal(account.identityVerified,true);assert.equal(account.authenticated,true);
    const binding=await manager.bind(agent.id,account.id,null);
    if(mode==='cancel'){
      const iterator=manager.execute(run)[Symbol.asyncIterator]();await iterator.next();assert.equal((await iterator.next()).value?.type,'message');
      assert.throws(()=>r.unbind(agent.id,binding.id),/REGISTRY_EXECUTION_ACTIVE/);
      assert.equal(manager.cancel(run.executionId),true);await collect({[Symbol.asyncIterator]:()=>iterator});
    }else await collect(manager.execute(run));
    await f.drained();assert.equal(f.counts.closed,f.counts.opened);
    const record=f.journal.get(run.executionId)!;assert.equal(record.state,mode==='complete'?'completed':mode==='quota'?'paused_quota':'cancelled');
    assert.equal(record.agentId,agent.id);assert.equal(record.bindingId,binding.id);assert.equal(record.accountId,account.id);assert.equal(record.providerId,'codex');
    assert.equal(r.executionIdentity(run.executionId)?.roleId,role.id);
    assert.equal(JSON.stringify([record,f.journal.events(run.executionId),r.getAccount(account.id)]).includes('fixture@example.invalid'),false);
    if(mode==='quota'){
      const count=f.counts.opened;await assert.rejects(collect(manager.execute(managedInput(agent.id))),/REGISTRY_QUOTA_PAUSED/);assert.equal(f.counts.opened,count);
    }
  }finally{await f.cleanup();}
  const reopen=new SQLiteExecutionJournal(f.directory);try{assert.equal(reopen.get(run.executionId)?.agentId,agent.id);assert.equal(reopen.registry.executionIdentity(run.executionId)?.roleName,'Developer');}finally{reopen.close();}
});
