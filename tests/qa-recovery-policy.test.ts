import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {readbackFixture,budget} from './readback-helpers.ts';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {hash} from '@agent-studio/memory-engine';
import {studio,managedInput} from './phase2-helpers.ts';
import {content,expected,readback,receipt} from './phase3-helpers.ts';
import {temporary,collect} from './helpers.ts';
async function untrustedSource(){
 const f=await studio(),caps=f.fake.capabilities();f.fake.capabilities=()=>({...caps,sandbox:true});
 const taskId=randomUUID(),s={projectId:'fixture-project',agentId:f.agent.id,taskId},version=f.journal.memory.put(s,0,content);
 const run=managedInput(f.agent.id,{taskId,trust:'untrusted',externalSandboxVerified:true});
 const it=f.manager.execute(run)[Symbol.asyncIterator]();await it.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>it});
 const root=temporary('qa-policy-'),engine=new CheckpointEngine(f.journal,root);
 engine.save(s,{executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,gitHead:null,worktreeDiff:'Synthetic diff',artifacts:{'evidence.txt':'Synthetic'},testEvidence:['fixture'],modelSettings:{model:null}});
 return {...f,caps,s,version,run,root,engine};
}

test('QA-P01 recovery cannot upgrade untrusted source or reuse historical sandbox attestation',async()=>{
 const f=await untrustedSource();
 try{f.fake.capabilities=()=>f.caps;const id=randomUUID();await assert.rejects(async()=>collect(f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId:id,maxContextBytes:4096})),/SANDBOX_REQUIRED|RECOVERY_POLICY/);assert.equal(f.journal.get(id),undefined);}finally{f.journal.close();}
});


test('QA-P02 source attestation is not reusable even when current sandbox capability remains true',async()=>{
 const f=await untrustedSource();try{const id=randomUUID();await assert.rejects(async()=>collect(f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId:id,maxContextBytes:4096})),/SANDBOX_REQUIRED|RECOVERY_POLICY/);assert.equal(f.journal.get(id),undefined);}finally{f.journal.close();}
});

test('QA-P03 fresh attestation permits untrusted recovery without honoring caller trust override',async()=>{
 const f=await untrustedSource();try{const id=randomUUID(),options={executionId:id,maxContextBytes:4096,externalSandboxVerified:true,trust:'trusted-fixture'};
 const events=f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,options);options.externalSandboxVerified=false;
 assert.equal((await collect(events)).at(-1)?.type,'completed');assert.deepEqual(f.journal.policy(id),{trust:'untrusted',externalSandboxVerified:true});assert.equal(Object.isFrozen(f.journal.policy(id)),true);
 }finally{f.journal.close();}
});

test('QA-P04 genuine schema7 policy absence defaults untrusted after reopen and cannot recover as trusted',async()=>{
 const f=await untrustedSource();f.journal.close();const db=new DatabaseSync(join(f.directory,'execution.sqlite'));
 for(const row of db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND tbl_name='execution_policy'").all())db.exec('DROP TRIGGER '+String(row['name']));
 db.exec('DROP TABLE execution_policy; PRAGMA user_version=7');db.close();
 const journal=new SQLiteExecutionJournal(f.directory),manager=new AccountManager(journal,f.providers),engine=new CheckpointEngine(journal,f.root);
 try{assert.deepEqual(journal.policy(f.run.executionId),{trust:'untrusted',externalSandboxVerified:false});await assert.rejects(async()=>collect(engine.recover(manager,f.s,expected(f.version),readback(f.version),receipt,{executionId:randomUUID(),maxContextBytes:4096})),/SANDBOX_REQUIRED|RECOVERY_POLICY/);}finally{journal.close();}
});

test('QA-P05 new untrusted source during capability await prevents trusted readback before any counter or driver',async()=>{
 const f=await readbackFixture(),original=f.fake.capabilities(),caps={...original,sandbox:true};let entered!:()=>void,release!:()=>void;const started=new Promise<void>(r=>entered=r),held=new Promise<void>(r=>release=r);let hold=true;
 (f.fake as ProviderAdapter).capabilities=async()=>{if(hold){entered();await held;}return caps;};
 try{const pending=f.coordinator.prepare(f.s,expected(f.version),receipt,{executionId:randomUUID(),budget,maxContextBytes:4096});const outcome=pending.catch(e=>e);await started;hold=false;
 const run=managedInput(f.agent.id,{taskId:f.s.taskId,trust:'untrusted',externalSandboxVerified:true}),stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>stream});
 release();assert.match(String(await outcome),/RECOVERY_PREPARATION_CHANGED/);assert.equal(f.counts.readback,0);assert.equal(f.counts.token,0);
 }finally{release?.();f.journal.close();}
});

test('QA-P06 driver receives frozen untrusted policy and fresh option remains pinned through token-count await',async()=>{
 const f=await readbackFixture(),caps={...f.fake.capabilities(),sandbox:true};f.fake.capabilities=()=>caps;
 let release!:()=>void,entered!:()=>void;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r);
 try{
 const run=managedInput(f.agent.id,{taskId:f.s.taskId,trust:'untrusted',externalSandboxVerified:true}),stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>stream});
 const count=f.hooks.count;let hold=true;f.hooks.count=async request=>{if(hold){hold=false;entered();await held;}return count(request);};
 f.hooks.run=async request=>{assert.deepEqual(request.policy,{trust:'untrusted',externalSandboxVerified:true});assert.equal(Object.isFrozen(request.policy),true);return readback(f.version);};
 const options={executionId:randomUUID(),budget,maxContextBytes:4096,externalSandboxVerified:true};const pending=f.coordinator.prepare(f.s,expected(f.version),receipt,options);await started;options.externalSandboxVerified=false;release();const prepared=await pending;assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');assert.deepEqual(f.journal.policy(options.executionId),{trust:'untrusted',externalSandboxVerified:true});
 }finally{release?.();f.journal.close();}
});

test('QA-P07 durable recovery admission rejects forged trust and missing current sandbox even through raw journal',async()=>{
 const f=await untrustedSource();try{
 const id=randomUUID(),checkpoint=f.journal.memory.latestCheckpoint(f.s)!;f.journal.memory.claimRecovery(checkpoint,id,receipt,undefined,f.run.executionId);
 const context={...f.run,executionId:id,bindingId:f.binding.id,accountId:f.account.id,providerId:'fake'},profile={id:f.account.profileId,providerId:'fake'};
 assert.throws(()=>f.journal.begin(context,{...f.caps,sandbox:true},1000,profile,undefined,undefined,{trust:'trusted-fixture',externalSandboxVerified:true}),/RECOVERY_TRUST_CHANGED/);
 assert.throws(()=>f.journal.begin(context,f.caps,1000,profile,undefined,undefined,{trust:'untrusted',externalSandboxVerified:true}),/SANDBOX_REQUIRED/);
 assert.throws(()=>f.journal.begin(context,{...f.caps,sandbox:true},1000,profile,undefined,undefined,{trust:'untrusted',externalSandboxVerified:false}),/SANDBOX_REQUIRED/);
 assert.equal(f.journal.get(id),undefined);const prepared=f.journal.prepareInput(context,'Synthetic legacy recovery request');f.journal.begin(context,{...f.caps,sandbox:true},1000,profile,hash(prepared.input),undefined,{trust:'untrusted',externalSandboxVerified:true},undefined,prepared.freshContext);assert.equal(f.journal.policy(id).trust,'untrusted');
 }finally{f.journal.close();}
});
