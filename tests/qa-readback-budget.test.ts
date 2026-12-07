import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import {readbackFixture,budget} from './readback-helpers.ts';
import {expected,receipt,readback} from './phase3-helpers.ts';
import {collect} from './helpers.ts';

const options=()=>({executionId:randomUUID(),budget:{...budget},maxContextBytes:4096,preparationTimeoutMs:1000,cleanupTimeoutMs:30});

test('QA-R01 trusted readback driver receives pinned output budget and model configuration',async()=>{
  const f=await readbackFixture(),o=options();
  try{
    f.hooks.run=async request=>{
      const configuration=request as unknown as {budget?:typeof budget;selection?:{bindingId:string;accountId:string;providerId:string}};
      assert.deepEqual(configuration.budget,budget);assert.equal(Object.isFrozen(configuration.budget),true);
      assert.deepEqual(configuration.selection,{bindingId:f.binding.id,accountId:f.account.id,providerId:'fake'});
      assert.equal(Object.isFrozen(configuration.selection),true);return readback(f.version);
    };
    const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,o);
    assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');
  }finally{f.journal.close();}
});

test('QA-R02 binding changed during continuation capability await is fenced by durable proof',async()=>{
  const f=await readbackFixture(),o=options();let release!:()=>void;let pending:Promise<unknown>|undefined;
  try{
    const replacement=f.registry.createAccount({name:'QA approved replacement',providerId:'fake',profileId:'qa-readback-replacement'});
    await f.manager.connectAccount(replacement.id);
    const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,o);
    const caps=f.fake.capabilities(),held=new Promise<void>(resolve=>release=resolve);
    (f.fake as ProviderAdapter).capabilities=async()=>{await held;return caps;};
    pending=collect(prepared.events);const outcome=pending.catch(error=>error);
    f.registry.bind(f.agent.id,replacement.id,f.binding.id,{approvalId:'qa-binding-approval',policyRef:'qa-binding-policy'});
    release();assert.ok(await outcome instanceof Error);assert.equal(f.journal.get(o.executionId),undefined);
  }finally{release?.();await pending?.catch(()=>{});f.journal.close();}
});

test('QA-R03 deadline during capability selection then safe-close cannot trigger late registry reads',async()=>{
  const f=await readbackFixture(),o={...options(),preparationTimeoutMs:20};let release!:()=>void;
  try{
    const caps=f.fake.capabilities(),held=new Promise<void>(resolve=>release=resolve);
    (f.fake as ProviderAdapter).capabilities=async()=>{await held;return caps;};
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,o),/DEADLINE/);
    assert.equal(f.counts.readback,0);assert.equal((await f.manager.shutdown(20)).canCloseJournal,true);
    const original=f.registry.selection.bind(f.registry);let lateReads=0;
    f.registry.selection=(id:string)=>{lateReads++;return original(id);};
    release();await new Promise(resolve=>setTimeout(resolve,10));assert.equal(lateReads,0);
    assert.equal(f.journal.memory.recoveryAdmission(o.executionId),undefined);
  }finally{release?.();f.journal.close();}
});

test('QA-R04 cleanup false permanently blocks coordinator reuse and manager journal-close confirmation',async()=>{
  const f=await readbackFixture(),o=options();
  try{
    f.hooks.stop=async()=>false;
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,o),/CLEANUP_UNCONFIRMED/);
    assert.equal(f.journal.memory.recoveryAdmission(o.executionId),undefined);
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,options()),/PREPARATION_BUSY/);
    assert.equal((await f.manager.shutdown(20)).canCloseJournal,false);
  }finally{f.journal.close();} // Resource-free driver fixture only; no production safe-close inferred.
});

test('QA-R05 nested structured readback extras and duplicate approved IDs cannot consume a proof',async()=>{
  for(const response of ['duplicate','nested-extra'] as const){
    const f=await readbackFixture(),o=options();
    try{
      f.hooks.run=async()=>response==='duplicate'?{...readback(f.version),approvedDecisionIds:['ADR-fixture','ADR-fixture']}:
        {...readback(f.version),completedSteps:[{text:'step-one',raw:'SYNTHETIC_PRIVATE'}]};
      await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,o));
      assert.equal(f.journal.memory.recoveryAdmission(o.executionId),undefined);assert.equal(f.journal.get(o.executionId),undefined);
    }finally{f.journal.close();}
  }
});

test('QA-R06 aggregate readback response limit blocks large valid-shaped lists before claim and allows explicit correction',async()=>{
  const f=await readbackFixture(),o=options();
  try{
    f.hooks.run=async()=>({...readback(f.version),completedSteps:Array.from({length:10},()=> 'x'.repeat(120000))});
    await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,o),/SIZE|LIMIT|READBACK/);
    assert.equal(f.counts.stop,1);assert.equal(f.journal.memory.recoveryAdmission(o.executionId),undefined);
    f.hooks.run=async()=>readback(f.version);
    const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,o);
    assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');
  }finally{f.journal.close();}
});
