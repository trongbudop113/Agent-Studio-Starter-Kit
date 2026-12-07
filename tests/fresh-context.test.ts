import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {hash} from '@agent-studio/memory-engine';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import {studio,managedInput} from './phase2-helpers.ts';
import {collect} from './helpers.ts';
import {content} from './phase3-helpers.ts';
async function fixture(memory=true){
 const f=await studio({ruleEnforcement:true}),taskId=randomUUID(),s={projectId:'fixture-project',agentId:f.agent.id,taskId};
 const version=memory?f.journal.memory.put(s,0,content):undefined;
 const run=managedInput(f.agent.id,{taskId}),context={...run,bindingId:f.binding.id,accountId:f.account.id,providerId:'fake'},profile={id:f.account.profileId,providerId:'fake'};
 return {...f,s,version,run,context,profile};
}

test('fresh core input contains complete verbatim authoritative context and stores exact delivered digest before events',async()=>{
 const f=await fixture();let seen='';const execute=f.fake.execute.bind(f.fake);f.fake.execute=request=>{seen=request.input;const pin=f.journal.memory.inputPin(request.executionId)!;assert.equal(pin.inputHash,hash(seen));assert.equal(pin.contextHash,f.version!.hash);return execute(request);};
 try{
  assert.equal((await collect(f.manager.execute(f.run))).at(-1)?.type,'completed');const frame=JSON.parse(seen);assert.equal(frame.kind,'fresh-context');assert.equal(frame.executionId,f.run.executionId);assert.equal(frame.request,f.run.input);assert.deepEqual(frame.context.content,f.version!.content);assert.equal(frame.context.content.decisions[0].content,content.decisions[0]!.content);
  const db=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(db.memory.inputPin(f.run.executionId),f.journal.memory.inputPin(f.run.executionId));}finally{db.close();}
  const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const rows=JSON.stringify(raw.prepare('SELECT * FROM memory_input_preparations').all())+JSON.stringify(raw.prepare('SELECT * FROM execution_memory_inputs').all());assert.equal(rows.includes(content.requirements),false);assert.equal(rows.includes(f.run.input),false);}finally{raw.close();}
 }finally{f.journal.close();}
});

for(const initiallyPresent of [true,false])test('memory '+(initiallyPresent?'changes':'first appears')+' during capabilities await blocks before lease and adapter',async()=>{
 const f=await fixture(initiallyPresent);let release!:()=>void,entered!:()=>void,launches=0;const held=new Promise<void>(r=>release=r),started=new Promise<void>(r=>entered=r),caps=f.fake.capabilities();
 (f.fake as ProviderAdapter).capabilities=async()=>{entered();await held;return caps;};f.fake.execute=async function*(){launches++;};
 try{const pending=collect(f.manager.execute(f.run)).catch(e=>e);await started;f.journal.memory.put(f.s,initiallyPresent?1:0,{...content,requirements:'Updated approved mandatory context'});release();assert.match(String(await pending),initiallyPresent?/FRESH_CONTEXT_CHANGED/:/FRESH_CONTEXT_PIN_REQUIRED/);assert.equal(launches,0);assert.equal(f.journal.get(f.run.executionId),undefined);assert.equal(f.journal.memory.inputPin(f.run.executionId),undefined);}finally{release?.();f.journal.close();}
});

test('raw begin rejects missing/unregistered/mismatched and other-execution prepared pins',async()=>{
 const f=await fixture();try{
  const begin=(inputHash?:string,pin?:ReturnType<typeof f.journal.prepareInput>['freshContext'],context=f.context)=>f.journal.begin(context,f.fake.capabilities(),1000,f.profile,inputHash,undefined,{trust:'trusted-fixture',externalSandboxVerified:false},undefined,pin);
  assert.throws(()=>begin(hash('unframed')),/PIN_REQUIRED/);
  const forged={revision:1,contextHash:f.version!.hash,inputHash:hash('unframed')};assert.throws(()=>begin(forged.inputHash,forged),/NOT_PREPARED/);
  const prepared=f.journal.prepareInput(f.context,f.run.input);assert.throws(()=>begin(hash('different'),prepared.freshContext),/INPUT_MISMATCH/);assert.throws(()=>begin(hash(prepared.input),prepared.freshContext,{...f.context,executionId:randomUUID()}),/NOT_PREPARED/);
  begin(hash(prepared.input),prepared.freshContext);assert.equal(f.journal.memory.inputPin(f.run.executionId)?.inputHash,hash(prepared.input));
 }finally{f.journal.close();}
});

test('whole UTF8 framed input byte budget is exact; no truncated context or preparation on failure',async()=>{
 const f=await fixture();try{
  const prepared=f.journal.memory.prepareFresh(f.context,'é'.repeat(20)),n=Buffer.byteLength(prepared.input);assert.equal(f.journal.memory.prepareFresh(f.context,'é'.repeat(20),n).input,prepared.input);assert.throws(()=>f.journal.memory.prepareFresh(f.context,'é'.repeat(20),n-1),/BUDGET_EXCEEDED/);
  const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const before=raw.prepare('SELECT COUNT(*) AS n FROM memory_input_preparations').get()!['n'];await assert.rejects(collect(f.manager.execute({...f.run,input:'界'.repeat(90000)})),/BUDGET_EXCEEDED/);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM memory_input_preparations').get()!['n'],before);assert.equal(f.journal.get(f.run.executionId),undefined);}finally{raw.close();}
 }finally{f.journal.close();}
});

test('late input-proof insert failure rolls back lease and execution metadata then permits same-ID retry',async()=>{
 const f=await fixture(),raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{
  raw.exec("CREATE TRIGGER fixture_input_fault BEFORE INSERT ON execution_memory_inputs BEGIN SELECT RAISE(ABORT,'SYNTHETIC_INPUT_FAILURE'); END;");await assert.rejects(collect(f.manager.execute(f.run)));assert.equal(f.journal.get(f.run.executionId),undefined);assert.equal(f.journal.memory.inputPin(f.run.executionId),undefined);assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM execution_tasks WHERE task_id=?').get(f.s.taskId)!['n'],0);raw.exec('DROP TRIGGER fixture_input_fault');assert.equal((await collect(f.manager.execute(f.run))).at(-1)?.type,'completed');
 }finally{raw.close();f.journal.close();}
});

test('genuine schema12 migration preserves historical pins and creates no retroactive input proofs',async()=>{
 const f=await fixture(false);await collect(f.manager.execute(f.run));f.journal.close();const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('DROP TABLE execution_memory_inputs; DROP TABLE memory_input_preparations; PRAGMA user_version=12');raw.close();
 const db=new SQLiteExecutionJournal(f.directory);try{assert.equal(db.get(f.run.executionId)?.state,'completed');assert.equal(db.memory.inputPin(f.run.executionId),undefined);db.memory.put(f.s,0,content);const next={...f.context,executionId:randomUUID()},prepared=db.prepareInput(next,'Next request');db.begin(next,f.fake.capabilities(),1000,f.profile,hash(prepared.input),undefined,{trust:'trusted-fixture',externalSandboxVerified:false},undefined,prepared.freshContext);assert.equal(db.memory.inputPin(next.executionId)?.contextHash,prepared.freshContext?.contextHash);}finally{db.close();}
});
