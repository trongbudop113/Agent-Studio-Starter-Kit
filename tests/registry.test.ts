import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {ExecutionService} from '@agent-studio/agent-core';
import {AccountManager} from '@agent-studio/account-manager';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {studio,managedInput} from './phase2-helpers.ts';
import {collect,input,temporary} from './helpers.ts';
const approval={approvalId:'fixture-owner-approval',policyRef:'fixture-policy-review'};

test('Phase2 role/agent/account CRUD metadata persists UUID/revisions/archive without deleting history',async()=>{
  const f=await studio();try{
    assert.match(f.agent.id,/^[a-f0-9-]{36}$/);assert.notEqual(f.agent.id,f.account.id);
    const designer=f.registry.createRole({name:'Designer'});const agent=f.registry.createAgent({name:'Design fixture',roleId:designer.id});
    const updated=f.registry.updateAgent(agent.id,agent.revision,{name:'Design v2',roleId:f.role.id});assert.equal(updated.id,agent.id);
    assert.throws(()=>f.registry.updateAgent(agent.id,1,{name:'Stale',roleId:f.role.id}),/REVISION_CONFLICT/);
    f.registry.archiveAgent(agent.id,updated.revision);f.registry.archiveRole(designer.id,designer.revision);
    assert.throws(()=>f.registry.createAgent({name:'Invalid',roleId:designer.id}),/ARCHIVED/);
    const account=f.registry.createAccount({name:'Unused',providerId:'fake',profileId:'unused-profile'});
    const renamed=f.registry.updateAccount(account.id,1,{name:'Renamed'});f.registry.archiveAccount(account.id,renamed.revision);
    assert.equal(f.registry.getAccount(account.id).status,'disabled');
    assert.equal(f.registry.listAccounts().length,2);assert.equal(f.registry.listAgents().length,2);
    assert.throws(()=>f.registry.archiveRole(f.role.id,f.role.revision),/ROLE_IN_USE/);
  }finally{f.journal.close();}
  const reopened=new SQLiteExecutionJournal(f.directory);try{
    assert.equal(reopened.bindingsRequired(),true);assert.equal(reopened.registry.getAgent(f.agent.id).name,f.agent.name);
    assert.equal(reopened.registry.bindingHistory(f.agent.id).length,1);
  }finally{reopened.close();}
});

test('Phase2 rebind is atomic with approval, immutable history and stable agent ID',async()=>{
  const f=await studio();try{
    const account=f.registry.createAccount({name:'Replacement',providerId:'fake',profileId:'phase2-profile-b'});await f.manager.connectAccount(account.id);
    assert.throws(()=>f.registry.bind(f.agent.id,account.id,f.binding.id),/REBIND_APPROVAL_REQUIRED/);
    assert.equal(f.registry.activeBinding(f.agent.id)?.id,f.binding.id);
    const replacement=await f.manager.bind(f.agent.id,account.id,f.binding.id,approval);
    assert.equal(replacement.agentId,f.agent.id);assert.notEqual(replacement.id,f.binding.id);
    const history=f.registry.bindingHistory(f.agent.id);assert.equal(history.length,2);assert.notEqual(history[0]?.endedAt,null);assert.equal(history[1]?.endedAt,null);
    assert.deepEqual(f.registry.bindingApproval(replacement.id),approval);
    assert.throws(()=>f.registry.unbind(f.agent.id,f.binding.id),/BINDING_REVISION_CONFLICT/);
    f.registry.unbind(f.agent.id,replacement.id);assert.equal(f.registry.activeBinding(f.agent.id),undefined);
    assert.equal(f.registry.bindingHistory(f.agent.id).length,2);
  }finally{f.journal.close();}
});

test('Phase2 two SQLite connections contend on binding CAS and exclusive account admission',async()=>{
  const f=await studio(),other=new SQLiteExecutionJournal(f.directory);try{
    const second=f.registry.createAccount({name:'B',providerId:'fake',profileId:'profile-b'});await f.manager.connectAccount(second.id);
    const bound=f.registry.bind(f.agent.id,second.id,f.binding.id,approval);
    assert.throws(()=>other.registry.bind(f.agent.id,f.account.id,f.binding.id,approval),/BINDING_REVISION_CONFLICT/);
    const peer=f.registry.createAgent({name:'Peer',roleId:f.role.id});
    assert.throws(()=>other.registry.bind(peer.id,second.id,null),/ACCOUNT_ALREADY_BOUND/);
    assert.equal(other.registry.activeBinding(f.agent.id)?.id,bound.id);assert.equal(other.registry.activeBinding(peer.id),undefined);
  }finally{other.close();f.journal.close();}
});

test('Phase2 active execution blocks rebind/unbind/archive/status even if lease clock expires until reconcile',async()=>{
  const directory=temporary();let now=1000;const journal=new SQLiteExecutionJournal(directory,{requireBindings:true,clock:()=>now});
  const r=journal.registry,role=r.createRole({name:'Dev'}),agent=r.createAgent({name:'Agent',roleId:role.id});
  const a=r.createAccount({name:'A',providerId:'fake',profileId:'profile'});r.setAccountStatus(a.id,1,{status:'ready',authenticated:true,identityVerified:true});
  const b=r.bind(agent.id,a.id,null),context={executionId:randomUUID(),taskId:randomUUID(),projectId:'fixture',agentId:agent.id,bindingId:b.id,accountId:a.id,providerId:'fake'};
  try{
    journal.begin(context,{streaming:true,cancel:true,nativeResume:false,usage:false,structuredOutput:false,sandbox:false,authModes:[]},1,{id:a.profileId,providerId:'fake'});now=5000;
    for(const attempt of [()=>r.unbind(agent.id,b.id),()=>r.archiveAccount(a.id,2),()=>r.archiveAgent(agent.id,1),()=>r.updateAgent(agent.id,1,{name:'x',roleId:role.id}),()=>r.setAccountStatus(a.id,2,{status:'signed_out',authenticated:false,identityVerified:false})])assert.throws(attempt,/REGISTRY_EXECUTION_ACTIVE/);
    assert.equal(journal.recoverInterrupted(),1);r.unbind(agent.id,b.id);assert.equal(r.activeBinding(agent.id),undefined);
    assert.equal(journal.get(context.executionId)?.state,'interrupted');
  }finally{journal.close();}
});

test('Phase2 adding Designer and renaming role during execution preserves pinned role snapshot',async()=>{
  const f=await studio({delayMs:20}),run=managedInput(f.agent.id);try{
    const stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();
    const before=f.registry.executionIdentity(run.executionId)!;
    f.registry.createRole({name:'Designer'});f.registry.updateRole(f.role.id,1,{name:'Developer renamed'});
    assert.deepEqual(f.registry.executionIdentity(run.executionId),before);assert.equal(before.roleName,'Developer');
    assert.equal((await collect({[Symbol.asyncIterator]:()=>stream})).at(-1)?.type,'completed');
    const later=managedInput(f.agent.id);await collect(f.manager.execute(later));assert.equal(f.registry.executionIdentity(later.executionId)?.roleRevision,2);
    assert.equal(f.journal.get(later.executionId)?.agentId,run.agentId);
  }finally{f.journal.close();}
});

test('Phase2 quota persists across restart and blocks rebind, unbind, status reset, new task and raw account override',async()=>{
  const f=await studio({scenario:'quota',retryAfterSeconds:0}),run=managedInput(f.agent.id);try{await collect(f.manager.execute(run));assert.equal(f.journal.get(run.executionId)?.state,'paused_quota');}finally{f.journal.close();}
  const db=new SQLiteExecutionJournal(f.directory),r=db.registry,manager=new AccountManager(db,f.providers);try{
    const other=r.createAccount({name:'B',providerId:'fake',profileId:'new-profile'});r.setAccountStatus(other.id,1,{status:'ready',authenticated:true,identityVerified:true});
    assert.throws(()=>r.bind(f.agent.id,other.id,f.binding.id,approval),/REGISTRY_QUOTA_PAUSED/);
    assert.throws(()=>r.unbind(f.agent.id,f.binding.id),/REGISTRY_QUOTA_PAUSED/);
    assert.throws(()=>r.setAccountStatus(f.account.id,f.account.revision,{status:'ready',authenticated:true,identityVerified:true}),/REGISTRY_QUOTA_PAUSED/);
    await assert.rejects(collect(manager.execute(managedInput(f.agent.id))),/REGISTRY_QUOTA_PAUSED/);
    await assert.rejects(collect(manager.execute(managedInput(f.agent.id,{taskId:run.taskId}))),/TASK_PAUSED_QUOTA/);
    assert.throws(()=>manager.execute({...managedInput(f.agent.id),accountId:other.id} as never),/OVERRIDE_DENIED/);
    assert.equal(r.bindingHistory(f.agent.id).length,1);
  }finally{db.close();}
});

test('Phase2 managed gate cannot be disabled on reopen or bypassed with raw journal/core identities',async()=>{
  const f=await studio();try{
    const raw=new ExecutionService(f.providers,f.journal);
    const source=input({agentId:f.agent.id,bindingId:f.binding.id,accountId:f.account.id,profile:{id:'wrong-profile',providerId:'fake'}});
    await assert.rejects(collect(raw.execute(source)),/EXECUTION_BINDING_MISMATCH/);assert.equal(f.journal.get(source.executionId),undefined);
    const missing=input();await assert.rejects(collect(raw.execute(missing)),/INVALID_REGISTRY_ID/);
  }finally{f.journal.close();}
  const reopen=new SQLiteExecutionJournal(f.directory,{requireBindings:false});try{
    assert.equal(reopen.bindingsRequired(),true);
    assert.throws(()=>reopen.begin(input(),{authModes:[],streaming:null,cancel:null,nativeResume:null,usage:null,structuredOutput:null,sandbox:null},100),/INVALID_REGISTRY_ID/);
  }finally{reopen.close();}
});

test('Phase2 rejects credential-shaped extra fields, duplicate profile, unverified identity and archived refs',async()=>{
  const f=await studio();try{
    assert.throws(()=>f.registry.createAccount({name:'Bad',providerId:'fake',profileId:'abc',accessToken:'SYNTHETIC_PRIVATE'} as never),/INVALID_REGISTRY_FIELDS/);
    assert.throws(()=>f.registry.createAccount({name:'Duplicate',providerId:'fake',profileId:f.account.profileId}),/PROFILE_ALREADY_REGISTERED/);
    const a=f.registry.createAccount({name:'Unverified',providerId:'fake',profileId:'unverified'});
    f.registry.setAccountStatus(a.id,1,{status:'ready',authenticated:true,identityVerified:false});
    assert.throws(()=>f.registry.bind(f.agent.id,a.id,f.binding.id,approval),/ACCOUNT_NOT_READY/);
    assert.equal(readFileSync(join(f.directory,'execution.sqlite')).includes(Buffer.from('SYNTHETIC_PRIVATE')),false);
  }finally{f.journal.close();}
});

test('Phase2 migration preserves v1 execution records and blocks managed adoption while legacy work unresolved',()=>{
  const dir=temporary(),old=new SQLiteExecutionJournal(dir),c=input();
  const caps={streaming:true,cancel:true,nativeResume:false,usage:false,structuredOutput:false,sandbox:false,authModes:[]};
  const lease=old.begin(c,caps,100);old.append(lease,{executionId:c.executionId,sequence:1,timestamp:new Date().toISOString(),type:'completed'},'completed',null);old.close();
  // Recreate v1 catalog by removing only newly added empty registry tables in a disposable DB.
  const legacy=new DatabaseSync(join(dir,'execution.sqlite'));legacy.exec('DROP TABLE studio_operation_recovery; DROP TABLE studio_execution_identity; DROP TABLE studio_binding_approvals; DROP TABLE studio_bindings; DROP TABLE studio_account_operations; DROP TABLE studio_accounts; DROP TABLE studio_agents; DROP TABLE studio_roles; DROP TABLE studio_settings; PRAGMA user_version=1;');legacy.close();
  const migrated=new SQLiteExecutionJournal(dir,{requireBindings:true});try{assert.equal(migrated.get(c.executionId)?.state,'completed');assert.equal(migrated.events(c.executionId).length,1);assert.equal(migrated.bindingsRequired(),true);}finally{migrated.close();}
  const activeDir=temporary(),active=new SQLiteExecutionJournal(activeDir);active.begin(input(),caps,1000);active.close();
  assert.throws(()=>new SQLiteExecutionJournal(activeDir,{requireBindings:true}),/LEGACY_EXECUTIONS_REQUIRE_RECONCILIATION/);
});

test('Phase2 account synchronization is explicit, metadata-only, guarded across awaits and provider diagnostics sanitized',async()=>{
  const f=await studio();try{
    let release!:()=>void;const waiting=new Promise<void>(resolve=>release=resolve),original=f.fake.status.bind(f.fake);
    f.fake.status=async profile=>{await waiting;return {...await original(profile),raw:'SYNTHETIC_PRIVATE'};};
    const pending=f.manager.refreshAccount(f.account.id);await Promise.resolve();
    assert.throws(()=>f.registry.unbind(f.agent.id,f.binding.id),/ACCOUNT_OPERATION_ACTIVE/);
    await assert.rejects(collect(f.manager.execute(managedInput(f.agent.id))),/ACCOUNT_OPERATION_ACTIVE/);
    release();const result=await pending;assert.equal(JSON.stringify(result).includes('SYNTHETIC_PRIVATE'),false);
    f.fake.status=async()=>{throw new Error('SYNTHETIC_PRIVATE');};await assert.rejects(f.manager.refreshAccount(f.account.id),/^Error: ACCOUNT_SYNC_FAILED$/);
    assert.equal(f.registry.getAccount(f.account.id).revision,result.revision);
    const operation=f.registry.beginAccountOperation(f.account.id,result.revision);f.registry.endAccountOperation(f.account.id,operation);
  }finally{f.journal.close();}
});

test('Phase2 separate processes race rebind with one winner and one CAS conflict',{timeout:5000},async()=>{
  const {fork}=await import('node:child_process'),{fileURLToPath}=await import('node:url');
  const f=await studio(),children:ReturnType<typeof fork>[]=[];
  try{
    const a=f.registry.createAccount({name:'B',providerId:'fake',profileId:'profile-b'}),b=f.registry.createAccount({name:'C',providerId:'fake',profileId:'profile-c'});
    await f.manager.connectAccount(a.id);await f.manager.connectAccount(b.id);
    const tasks=[a,b].map(account=>{
      const child=fork(fileURLToPath(new URL('./registry-binding-worker.mjs',import.meta.url)),[f.directory,f.agent.id,account.id,f.binding.id],{execArgv:[],stdio:['ignore','ignore','ignore','ipc']});children.push(child);
      let ready!:()=>void,result!:(value:{ok:boolean;code?:string})=>void;
      const started=new Promise<void>(resolve=>ready=resolve),finished=new Promise<{ok:boolean;code?:string}>(resolve=>result=resolve);
      child.on('message',(message:unknown)=>{const event=message as {type:string;ok:boolean;code?:string};if(event.type==='ready')ready();else if(event.type==='result')result(event);});
      return {child,started,finished};
    });
    await Promise.all(tasks.map(t=>t.started));for(const t of tasks)t.child.send('go');
    const results=await Promise.all(tasks.map(t=>t.finished));assert.equal(results.filter(r=>r.ok).length,1);
    assert.equal(results.find(r=>!r.ok)?.code,'BINDING_REVISION_CONFLICT');assert.equal(f.registry.bindingHistory(f.agent.id).length,2);
  }finally{for(const child of children)child.kill();f.journal.close();}
});
