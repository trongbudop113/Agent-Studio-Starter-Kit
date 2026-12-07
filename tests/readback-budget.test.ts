import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {RecoveryCoordinator} from '@agent-studio/checkpoint-engine';
import {hash} from '@agent-studio/memory-engine';
import {collect} from './helpers.ts';
import {budget,readbackFixture} from './readback-helpers.ts';
import {expected,receipt,content,readback} from './phase3-helpers.ts';
const opts=(executionId=randomUUID())=>({executionId,budget,maxContextBytes:4096,preparationTimeoutMs:1000,cleanupTimeoutMs:50});

test('trusted synthetic token count/readback/cleanup persists proof then runs managed recovery with pinned prompt',async()=>{
  const f=await readbackFixture(),options=opts();try{
    const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,options);
    assert.equal(f.counts.token,2);assert.equal(f.counts.readback,1);assert.equal(f.counts.stop,1);
    assert.equal(f.journal.get(options.executionId),undefined);assert.deepEqual(f.journal.memory.recoveryAdmission(options.executionId),prepared.proof);
    const request=JSON.parse(f.prompts[0]!);assert.equal(JSON.parse(request.context).content.requirements,content.requirements);
    assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');assert.equal(f.journal.get(options.executionId)?.agentId,f.agent.id);
    const persisted=JSON.stringify(prepared.proof);assert.equal(persisted.includes(content.requirements),false);
    assert.equal((await f.manager.shutdown()).canCloseJournal,true);
  }finally{f.journal.close();}
});

for(const variant of ['missing','wrong-model','wrong-counter','wrong-hash','invalid-number','overflow','second-overflow'] as const)
test('counter '+variant+' cannot start readback/consume claim and can be corrected explicitly',async()=>{
  const f=await readbackFixture(),options=opts(),normal=f.hooks.count;try{
    f.hooks.count=async req=>{
      if(variant==='missing')throw Error('SYNTHETIC_PRIVATE_COUNTER');
      const value=await normal(req);
      return {...value,...(variant==='wrong-model'?{modelId:'other'}:variant==='wrong-counter'?{counterRef:'other'}:variant==='wrong-hash'?{inputHash:hash('other')}:variant==='invalid-number'?{inputTokens:NaN}:variant==='overflow'||variant==='second-overflow'&&f.counts.token===2?{inputTokens:100000}:{})};
    };
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,options));
    assert.equal(f.counts.readback,0);assert.equal(f.journal.memory.recoveryAdmission(options.executionId),undefined);
    f.hooks.count=normal;const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,options);assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');
  }finally{f.journal.close();}
});

test('output reserve and overhead included; wrong model config or byte budget fails before driver',async()=>{
  const f=await readbackFixture();try{
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,{...opts(),budget:{...budget,modelId:'other'}}),/CONFIGURATION_MISMATCH/);
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,{...opts(),maxContextBytes:1}),/BUDGET/);
    f.hooks.count=async req=>({providerId:budget.providerId,modelId:budget.modelId,counterRef:budget.counterRef,inputHash:hash(req.text),inputTokens:budget.windowTokens-budget.maxOutputTokens-budget.overheadTokens+1});
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,opts()),/TOKEN_BUDGET_EXCEEDED/);assert.equal(f.counts.readback,0);
  }finally{f.journal.close();}
});

for(const kind of ['mismatch','extra-keys','string','failure'] as const)
test('readback '+kind+' cannot claim/continue and raw diagnostics are not returned',async()=>{
  const f=await readbackFixture(),options=opts();try{
    f.hooks.run=async()=>{if(kind==='failure')throw Error('RECOVERY_SYNTHETIC_PRIVATE_ERROR');return kind==='string'?'SYNTHETIC_PRIVATE':kind==='extra-keys'?{...readback(f.version),tool:'SYNTHETIC_PRIVATE'}:{...readback(f.version),completedSteps:[]};};
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,options),error=>error instanceof Error&&!error.message.includes('SYNTHETIC_PRIVATE'));
    assert.equal(f.counts.stop,1);assert.equal(f.journal.memory.recoveryAdmission(options.executionId),undefined);assert.equal(f.journal.get(options.executionId),undefined);
  }finally{f.journal.close();}
});

for(const stage of ['count','readback'] as const)
test('deadline during '+stage+' remains bounded and has no execution or proof',async()=>{
  const f=await readbackFixture(),options={...opts(),preparationTimeoutMs:50};try{
    if(stage==='count')f.hooks.count=()=>new Promise(()=>{});else f.hooks.run=()=>new Promise(()=>{});
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,options),/PREPARATION_DEADLINE/);
    assert.equal(f.journal.get(options.executionId),undefined);assert.equal(f.journal.memory.recoveryAdmission(options.executionId),undefined);
    assert.equal((await f.manager.shutdown()).canCloseJournal,true);
  }finally{f.journal.close();}
});

test('caller abort and manager shutdown prevent late readback continuation; cleanup false keeps safe-close blocked',async()=>{
  for(const stopped of [true,false]){
    const f=await readbackFixture(),controller=new AbortController(),options={...opts(),signal:controller.signal};let entered!:()=>void;
    const start=new Promise<void>(r=>entered=r);try{
      f.hooks.run=async()=>{entered();return new Promise(()=>{});};f.hooks.stop=async()=>stopped;
      const pending=f.coordinator.prepare(f.s,expected(f.version),receipt,options),observed=pending.catch(e=>e);
      await start;controller.abort('SYNTHETIC_PRIVATE_ABORT');assert.match((await observed as Error).message,/CANCELLED/);
      const shutdown=await f.manager.shutdown(20);assert.equal(shutdown.canCloseJournal,stopped);
      assert.equal(f.journal.memory.recoveryAdmission(options.executionId),undefined);
    }finally{f.journal.close();} // only fixture callbacks; false-cleanup fixture has no resource or late DB callback
  }
});

test('binding/context changes during readback and after preparation are fenced before launch',async()=>{
  for(const stage of ['context-during','binding-after'] as const){
    const f=await readbackFixture(),options=opts();try{
      if(stage==='context-during'){
        f.hooks.run=async()=>{f.journal.memory.put(f.s,1,{...content,knowledge:['changed']});return readback(f.version);};
        await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,options),/CONTEXT|CHANGED/);
      }else{
        const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,options);
        const next=f.registry.createAccount({name:'Approved next fixture',providerId:'fake',profileId:'readback-next'});await f.manager.connectAccount(next.id);
        await f.manager.bind(f.agent.id,next.id,f.binding.id,{approvalId:'fixture-owner',policyRef:'fixture-policy'});
        await assert.rejects(collect(prepared.events),/BINDING_MISMATCH|PROOF_CHANGED/);
      }assert.equal(f.journal.get(options.executionId),undefined);
    }finally{f.journal.close();}
  }
});

test('shutdown aborts preparation while a pure counter remains pending without late journal access',async()=>{
  const f=await readbackFixture(),options={...opts(),budget:{...budget}},approval={...receipt};let release!:()=>void,entered!:()=>void;
  const start=new Promise<void>(r=>entered=r),held=new Promise<void>(r=>release=r),normal=f.hooks.count;try{
    f.hooks.count=async req=>{entered();await held;return normal(req);};
    const pending=f.coordinator.prepare(f.s,expected(f.version),approval,options),observed=pending.catch(e=>e);await start;
    options.budget.modelId='mutated';approval.approvalRef='mutated';
    const report=await f.manager.shutdown(20);release();const error=await observed;assert.ok(error instanceof Error);assert.match(error.message,/CANCELLED/);
    assert.equal(report.canCloseJournal,true);assert.equal((await f.manager.shutdown()).canCloseJournal,true);
  }finally{release?.();f.journal.close();}
});

test('durable proof rejects prompt tamper in raw core admission; schema5 migration preserves existing claims',async()=>{
  const f=await readbackFixture(),options=opts();try{
    const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,options),proof=prepared.proof;
    assert.throws(()=>f.journal.begin({executionId:options.executionId,taskId:f.s.taskId,projectId:f.s.projectId,agentId:f.agent.id,bindingId:proof.bindingId,accountId:proof.accountId,providerId:proof.providerId},f.fake.capabilities(),1000,{id:f.account.profileId,providerId:'fake'},hash('tampered')),/PROOF_CHANGED/);
    assert.equal(f.journal.get(options.executionId),undefined);
  }finally{f.journal.close();}
  const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('DROP TABLE memory_recovery_admission; PRAGMA user_version=5;');raw.close();
  const migrated=new SQLiteExecutionJournal(f.directory);try{
    assert.equal(migrated.memory.recoveryAdmission(options.executionId),undefined);assert.equal(migrated.memory.latest(f.s)?.hash,f.version.hash);
    assert.throws(()=>migrated.memory.claimRecovery(migrated.memory.latestCheckpoint(f.s)!,randomUUID(),receipt),/ALREADY_CLAIMED/);
  }finally{migrated.close();}
});

test('caller budget and receipt mutation during pure counter await cannot change the pinned proof',async()=>{
  const f=await readbackFixture(),options={...opts(),budget:{...budget}},approval={...receipt};let release!:()=>void,entered!:()=>void;
  const start=new Promise<void>(r=>entered=r),held=new Promise<void>(r=>release=r),normal=f.hooks.count;try{
    f.hooks.count=async req=>{entered();await held;return normal(req);};
    const pending=f.coordinator.prepare(f.s,expected(f.version),approval,options);await start;options.budget.modelId='mutated';approval.approvalRef='mutated';release();
    const prepared=await pending;assert.equal(prepared.proof.modelId,budget.modelId);
    const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.equal(raw.prepare('SELECT approval_ref FROM memory_recovery_claims WHERE execution_id=?').get(options.executionId)?.['approval_ref'],receipt.approvalRef);}finally{raw.close();}
    assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');
  }finally{release?.();f.journal.close();}
});
