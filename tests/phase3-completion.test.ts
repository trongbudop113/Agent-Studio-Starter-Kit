import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {CheckpointEngine,RecoveryCoordinator} from '@agent-studio/checkpoint-engine';
import {hash} from '@agent-studio/memory-engine';
import {memoryFixture,content,expected,readback,receipt} from './phase3-helpers.ts';
import {studio,managedInput} from './phase2-helpers.ts';
import {temporary,collect} from './helpers.ts';
import {processProvider} from './portability-helpers.ts';

for(const scenario of ['complete','quota','cancel','mismatch'] as const)
test('portable recovery across distinct SDK process providers: '+scenario,async()=>{
 const f=await studio(),a=processProvider('fixture-a','hang'),b=processProvider('fixture-b',scenario==='quota'?'quota':scenario==='cancel'?'hang':'complete');
 try{
  for(const p of [a,b])f.providers.register({id:p.adapter.providerId,state:'enabled',policy:'verified',reason:'Synthetic process fixture',adapter:p.adapter});
  const aa=f.registry.createAccount({providerId:'fixture-a',profileId:'source-profile',name:'Source fixture'}),bb=f.registry.createAccount({providerId:'fixture-b',profileId:'target-profile',name:'Target fixture'});await f.manager.connectAccount(aa.id);await f.manager.connectAccount(bb.id);
  const bindA=await f.manager.bind(f.agent.id,aa.id,f.binding.id,{approvalId:'owner-source',policyRef:'fixture-policy'});
  const s={projectId:'fixture-project',agentId:f.agent.id,taskId:randomUUID()},version=f.journal.memory.put(s,0,content),run=managedInput(f.agent.id,{taskId:s.taskId});
  const it=f.manager.execute(run)[Symbol.asyncIterator]();await it.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>it});
  const engine=new CheckpointEngine(f.journal,temporary('portable-store-'));engine.save(s,{executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,gitHead:null,worktreeDiff:'fixture diff',artifacts:{'evidence.txt':'fixture'},testEvidence:['fixture'],modelSettings:{model:null}});
  const bindB=await f.manager.bind(f.agent.id,bb.id,bindA.id,{approvalId:'owner-target',policyRef:'fixture-policy'}),id=randomUUID();
  const coordinator=new RecoveryCoordinator({journal:f.journal,engine,manager:f.manager,counter:{async count({text,budget}){return {providerId:budget.providerId,modelId:budget.modelId,counterRef:budget.counterRef,inputHash:hash(text),inputTokens:Buffer.byteLength(text)};}},driver:{providerId:'fixture-b',modelId:'fixture-model',configurationRef:'completion-v1',async run(){return {...readback(version),...(scenario==='mismatch'?{completedSteps:[]}:{})};},async stop(){return true;}}});
  const options={executionId:id,maxContextBytes:4096,budget:{providerId:'fixture-b',modelId:'fixture-model',counterRef:'completion-v1',windowTokens:100000,maxOutputTokens:2048,overheadTokens:100}};
  if(scenario==='mismatch'){await assert.rejects(coordinator.prepare(s,expected(version),receipt,options),/READBACK_MISMATCH/);assert.equal(b.counts.opened,0);}
  else{
   const p=await coordinator.prepare(s,expected(version),receipt,options);
   if(scenario==='cancel'){const stream=p.events[Symbol.asyncIterator]();await stream.next();f.manager.cancel(id);await collect({[Symbol.asyncIterator]:()=>stream});}
   else await collect(p.events);
   const record=f.journal.get(id)!;assert.equal(record.agentId,s.agentId);assert.equal(record.taskId,s.taskId);assert.equal(record.providerId,'fixture-b');assert.equal(record.bindingId,bindB.id);assert.equal(record.state,scenario==='complete'?'completed':scenario==='quota'?'paused_quota':'cancelled');
   assert.equal(f.journal.policy(id).trust,'trusted-fixture');assert.equal(f.journal.memory.latest(s)?.hash,version.hash);assert.equal(b.counts.opened,1);
   await assert.rejects(coordinator.prepare(s,expected(version),receipt,{...options,executionId:randomUUID()}));assert.equal(b.counts.opened,1);
  }
  assert.equal(await a.adapter.waitForIdle!({id:'source-profile',providerId:'fixture-a'},1000),true);assert.equal(await b.adapter.waitForIdle!({id:'target-profile',providerId:'fixture-b'},1000),true);
  assert.equal(a.counts.opened,1);assert.equal(a.counts.closed,1);assert.equal(b.counts.closed,b.counts.opened);assert.equal((await f.manager.shutdown()).canCloseJournal,true);
 }finally{f.journal.close();}
});

async function adoptionFixture(claimId?:string){const f=await memoryFixture('cancelled');f.engine.save(f.s,f.snapshot);const path=join(temporary('adoption-backup-'),'backup.json'),exported=f.engine.exportBackup(f.s,expected(f.version),path,['evidence.txt']);if(claimId)f.journal.memory.claimRecovery(f.journal.memory.latestCheckpoint(f.s)!,claimId,receipt);f.journal.memory.put(f.s,1,{...content,knowledge:['Target newer knowledge']});return {...f,path,digest:exported.digest};}

test('backup adoption restores scoped memory into live DB, preserves claims/policy and fences preadoption publication across reopen',async()=>{
 const claimed=randomUUID(),f=await adoptionFixture(claimed),policy=f.journal.policy(f.run.executionId),checkpoint=f.journal.memory.latestCheckpoint(f.s)!;
 try{
  const plan=f.engine.planBackupAdoption(f.path,f.digest,f.s),adopted=f.engine.adoptBackup(f.path,f.digest,f.s,plan.hash,receipt);
  assert.equal(adopted.sourceClaims,'unknown');assert.equal(adopted.executable,false);assert.equal(adopted.context.revision,3);assert.deepEqual(adopted.context.content.knowledge,content.knowledge);assert.deepEqual(f.journal.policy(f.run.executionId),policy);
  assert.throws(()=>f.journal.memory.claimRecovery(checkpoint,randomUUID(),receipt),/CONTEXT_CHANGED|ALREADY_CLAIMED/);
  assert.throws(()=>f.engine.save(f.s,f.snapshot),/PREADOPTION/);assert.throws(()=>f.engine.planBackupAdoption(f.path,f.digest,f.s),/ALREADY_APPLIED/);
 }finally{f.journal.close();}
 const db=new SQLiteExecutionJournal(f.directory);try{const engine=new CheckpointEngine(db,f.root);assert.equal(db.memory.latest(f.s)?.revision,3);assert.throws(()=>engine.save(f.s,f.snapshot),/PREADOPTION/);assert.equal(db.get(claimed),undefined);}finally{db.close();}
});

test('backup adoption CAS rejects stale plan and changed mandatory authority without writes',async()=>{
 const f=await adoptionFixture();try{
  const plan=f.engine.planBackupAdoption(f.path,f.digest,f.s);f.journal.memory.put(f.s,2,{...content,knowledge:['Changed after plan']});assert.throws(()=>f.engine.adoptBackup(f.path,f.digest,f.s,plan.hash,receipt),/PLAN_CHANGED/);assert.equal(f.journal.memory.latest(f.s)?.revision,3);
  f.journal.memory.put(f.s,3,{...content,completedSteps:['new completed effect']});assert.throws(()=>f.engine.planBackupAdoption(f.path,f.digest,f.s),/AUTHORITY_MISMATCH/);
 }finally{f.journal.close();}
});

test('after approved adoption only a newly admitted execution can publish a new checkpoint',async()=>{
 const f=await adoptionFixture();try{
  const p=f.engine.planBackupAdoption(f.path,f.digest,f.s);f.engine.adoptBackup(f.path,f.digest,f.s,p.hash,receipt);const run=managedInput(f.agent.id,{taskId:f.s.taskId});await collect(f.manager.execute(run));
  const index=f.engine.save(f.s,{...f.snapshot,executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence});assert.equal(index.contextRevision,3);
 }finally{f.journal.close();}
});
