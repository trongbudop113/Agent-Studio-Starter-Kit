import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {normalizeExecutionPolicy} from '@agent-studio/provider-sdk';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {readbackFixture,budget} from './readback-helpers.ts';
import {expected,readback,receipt} from './phase3-helpers.ts';
import {managedInput} from './phase2-helpers.ts';
import {collect} from './helpers.ts';
async function fixture(){
 const f=await readbackFixture(),caps=f.fake.capabilities();f.fake.capabilities=()=>({...caps,sandbox:true});
 const run=managedInput(f.agent.id,{taskId:f.s.taskId,trust:'untrusted',externalSandboxVerified:true});
 const stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>stream});
 f.engine.save(f.s,{...f.snapshot,executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence});
 return {...f,source:run,caps};
}
const opts=()=>({executionId:randomUUID(),budget,maxContextBytes:4096});

test('policy normalization rejects missing, nonboolean, unknown and extra fields',()=>{
 for(const value of [null,{},[],{trust:'untrusted',externalSandboxVerified:1},{trust:'untrusted',externalSandboxVerified:false,extra:'ignored'},{trust:'trusted',externalSandboxVerified:true}])assert.throws(()=>normalizeExecutionPolicy(value),/INVALID_EXECUTION_POLICY/);
 assert.ok(Object.isFrozen(normalizeExecutionPolicy({trust:'untrusted',externalSandboxVerified:false})));
});

test('untrusted recovery resets old sandbox verification and requires fresh current sandbox before driver/claim',async()=>{
 const f=await fixture(),o=opts();try{
  assert.deepEqual(f.journal.policy(f.source.executionId),{trust:'untrusted',externalSandboxVerified:true});
  await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,o),/SANDBOX_REQUIRED/);assert.equal(f.counts.readback,0);assert.equal(f.journal.memory.recoveryAdmission(o.executionId),undefined);
  f.fake.capabilities=()=>f.caps;await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,{...o,externalSandboxVerified:true}),/SANDBOX_REQUIRED/);assert.equal(f.counts.readback,0);
  f.fake.capabilities=()=>({...f.caps,sandbox:true});f.hooks.run=async r=>{assert.deepEqual(r.policy,{trust:'untrusted',externalSandboxVerified:true});assert.ok(Object.isFrozen(r.policy));return readback(f.version);};
  const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,{...o,externalSandboxVerified:true});assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');assert.deepEqual(f.journal.policy(o.executionId),{trust:'untrusted',externalSandboxVerified:true});
 }finally{f.journal.close();}
});

test('raw recovery admission rejects trust upgrade, absent fresh sandbox and unsupported sandbox even with valid proof',async()=>{
 const f=await fixture(),o=opts();try{
  const prepared=await f.coordinator.prepare(f.s,expected(f.version),receipt,{...o,externalSandboxVerified:true}),p=prepared.proof;
  const context={...f.s,executionId:o.executionId,bindingId:p.bindingId,accountId:p.accountId,providerId:p.providerId},controls={modelId:p.modelId,configurationRef:p.counterRef,maxOutputTokens:p.maxOutputTokens,tools:'allowed' as const},profile={id:f.account.profileId,providerId:'fake'};
  assert.throws(()=>f.journal.begin(context,{...f.caps,sandbox:true},1000,profile,p.inputHash,controls,{trust:'trusted-fixture',externalSandboxVerified:false}),/TRUST_CHANGED/);
  assert.throws(()=>f.journal.begin(context,{...f.caps,sandbox:true},1000,profile,p.inputHash,controls,{trust:'untrusted',externalSandboxVerified:false}),/SANDBOX_REQUIRED/);
  assert.throws(()=>f.journal.begin(context,f.caps,1000,profile,p.inputHash,controls,{trust:'untrusted',externalSandboxVerified:true}),/SANDBOX_REQUIRED/);
  assert.equal(f.journal.get(o.executionId),undefined);assert.equal((await collect(prepared.events)).at(-1)?.type,'completed');
 }finally{f.journal.close();}
});

test('policy metadata immutable and migration7 missing policy defaults untrusted without losing source execution',async()=>{
 const f=await readbackFixture(),id=f.run.executionId;assert.deepEqual(f.journal.policy(id),{trust:'trusted-fixture',externalSandboxVerified:false});f.journal.close();
 const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{
  assert.throws(()=>raw.prepare("UPDATE execution_policy SET policy_json='{}' WHERE execution_id=?").run(id),/IMMUTABLE_EXECUTION_POLICY/);
  assert.throws(()=>raw.prepare('DELETE FROM execution_policy WHERE execution_id=?').run(id),/IMMUTABLE_EXECUTION_POLICY/);
  raw.exec('DROP TABLE execution_policy; PRAGMA user_version=7');
 }finally{raw.close();}
 const db=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(db.policy(id),{trust:'untrusted',externalSandboxVerified:false});assert.equal(db.get(id)?.state,'cancelled');assert.throws(()=>db.policy(randomUUID()),/NOT_FOUND/);assert.deepEqual(db.memory.recoverySource(f.s).policy,{trust:'untrusted',externalSandboxVerified:false});}finally{db.close();}
});

test('direct recover cannot inherit old verification or consume claim before fresh verification is supplied',async()=>{
 const f=await fixture(),id=randomUUID();try{
  assert.throws(()=>f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId:id,maxContextBytes:4096}),/SANDBOX_REQUIRED/);
  const events=f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId:id,maxContextBytes:4096,externalSandboxVerified:true});
  assert.equal((await collect(events)).at(-1)?.type,'completed');assert.equal(f.journal.policy(id).trust,'untrusted');
 }finally{f.journal.close();}
});


test('sandbox capability downgrade during token counting prevents untrusted readback launch',async()=>{
 const f=await fixture(),o=opts(),count=f.hooks.count;try{
  f.hooks.count=async request=>{const value=await count(request);f.fake.capabilities=()=>f.caps;return value;};
  await assert.rejects(f.coordinator.prepare(f.s,expected(f.version),receipt,{...o,externalSandboxVerified:true}),/SANDBOX_REQUIRED/);
  assert.equal(f.counts.readback,0);assert.equal(f.journal.memory.recoveryAdmission(o.executionId),undefined);
 }finally{f.journal.close();}
});
