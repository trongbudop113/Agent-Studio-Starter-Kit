import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {memoryFixture,content,expected,receipt} from './phase3-helpers.ts';
import {readbackFixture,budget} from './readback-helpers.ts';
import {managedInput} from './phase2-helpers.ts';
import {temporary,collect} from './helpers.ts';
async function fixture(){const f=await memoryFixture('cancelled');f.engine.save(f.s,f.snapshot);const path=join(temporary('qa-adoption-'),'backup.json'),backup=f.engine.exportBackup(f.s,expected(f.version),path,['evidence.txt']);f.journal.memory.put(f.s,1,{...content,knowledge:['Target knowledge']});return {...f,path,digest:backup.digest};}
const raw=(directory:string)=>new DatabaseSync(join(directory,'execution.sqlite'));
function ledger(db:DatabaseSync){return Object.fromEntries(['executions','execution_tasks','execution_events','execution_controls','execution_policy','memory_checkpoints','memory_recovery_claims','memory_recovery_admission','memory_checkpoint_archive','studio_accounts','studio_account_operations','studio_bindings'].map(name=>[name,db.prepare('SELECT * FROM '+name+' ORDER BY rowid').all()]));}

test('QA-C01 real claim/proof/policy/account ledger bytes survive adoption without execution',async()=>{
 const f=await readbackFixture(),db=raw(f.directory);try{
 const path=join(temporary('qa-proof-adopt-'),'backup.json'),b=f.engine.exportBackup(f.s,expected(f.version),path,['evidence.txt']);await f.coordinator.prepare(f.s,expected(f.version),receipt,{executionId:randomUUID(),budget,maxContextBytes:4096});
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM memory_recovery_claims').get()!['n'],1);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM memory_recovery_admission').get()!['n'],1);
 f.journal.memory.put(f.s,1,{...content,knowledge:['Target knowledge']});const before=ledger(db),p=f.engine.planBackupAdoption(path,b.digest,f.s);const adopted=f.engine.adoptBackup(path,b.digest,f.s,p.hash,receipt);
 assert.deepEqual(ledger(db),before);assert.equal(adopted.sourceClaims,'unknown');assert.equal(adopted.executable,false);assert.equal(adopted.context.revision,3);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM memory_adoptions').get()!['n'],1);
 }finally{db.close();f.journal.close();}
});

test('QA-C02 claim created after plan invalidates CAS and leaves imported revision/audit absent',async()=>{
 const f=await fixture(),db=raw(f.directory);try{const run=managedInput(f.agent.id,{taskId:f.s.taskId}),stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>stream});
 const cp=f.engine.save(f.s,{...f.snapshot,executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence});const p=f.engine.planBackupAdoption(f.path,f.digest,f.s);f.journal.memory.claimRecovery(cp,randomUUID(),receipt);
 assert.throws(()=>f.engine.adoptBackup(f.path,f.digest,f.s,p.hash,receipt),/PLAN_CHANGED/);assert.equal(f.journal.memory.latest(f.s)?.revision,2);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM memory_adoptions').get()!['n'],0);
 }finally{db.close();f.journal.close();}
});

test('QA-C03 quota/auth/running states reject adoption without clearing pause or execution',async()=>{
 for(const state of ['paused_quota','paused_auth','running']){const f=await fixture(),db=raw(f.directory);try{db.prepare('UPDATE executions SET state=?,retry_after=999 WHERE execution_id=?').run(state,f.run.executionId);const before=ledger(db);assert.throws(()=>f.engine.planBackupAdoption(f.path,f.digest,f.s),/NOT_QUIESCENT/);assert.deepEqual(ledger(db),before);assert.equal(f.journal.memory.latest(f.s)?.revision,2);}finally{db.close();f.journal.close();}}
});

test('QA-C04 receipt failure and injected SQL failure rollback context/audit/barrier atomically',async()=>{
 const f=await fixture(),db=raw(f.directory);try{const p=f.engine.planBackupAdoption(f.path,f.digest,f.s);
 for(const invalid of [{approvalRef:'only-one'},{...receipt,extra:'ignored'}])assert.throws(()=>f.engine.adoptBackup(f.path,f.digest,f.s,p.hash,invalid as typeof receipt));
 db.exec("CREATE TRIGGER qa_adoption_fail BEFORE INSERT ON memory_adoption_barriers BEGIN SELECT RAISE(ABORT,'SYNTHETIC_QA_ROLLBACK'); END;");assert.throws(()=>f.engine.adoptBackup(f.path,f.digest,f.s,p.hash,receipt),/SYNTHETIC_QA_ROLLBACK/);
 assert.equal(f.journal.memory.latest(f.s)?.revision,2);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM memory_adoptions').get()!['n'],0);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM memory_adoption_barriers').get()!['n'],0);
 db.exec('DROP TRIGGER qa_adoption_fail');assert.equal(f.engine.adoptBackup(f.path,f.digest,f.s,p.hash,receipt).context.revision,3);
 assert.throws(()=>db.exec("UPDATE memory_adoptions SET approval_ref='replacement'"),/IMMUTABLE_ADOPTION/);assert.throws(()=>db.exec('DELETE FROM memory_adoptions'),/IMMUTABLE_ADOPTION/);assert.throws(()=>db.exec('UPDATE memory_adoption_barriers SET minimum_epoch=0'),/ADOPTION_BARRIER_DECREASE/);assert.throws(()=>db.exec('DELETE FROM memory_adoption_barriers'),/IMMUTABLE_ADOPTION_BARRIER/);

 }finally{db.close();f.journal.close();}
});

test('QA-C05 every mandatory authority field is preserved; absent current authority cannot import',async()=>{
 for(const key of ['requirements','decisions','ruleVersionHashes','workflowVersion','completedSteps','pendingActions'] as const){const f=await fixture();try{const changed={...content,[key]:key==='requirements'?'Different requirement':key==='workflowVersion'?'different-workflow':[]};f.journal.memory.put(f.s,2,changed);assert.throws(()=>f.engine.planBackupAdoption(f.path,f.digest,f.s),/AUTHORITY_MISMATCH/);}finally{f.journal.close();}}
 const f=await fixture();try{assert.throws(()=>f.journal.memory.adoptionPlan({...f.s,taskId:randomUUID()},content,'a'.repeat(64),'b'.repeat(64)),/AUTHORITY_REQUIRED/);}finally{f.journal.close();}
});

test('QA-C06 genuine schema8 migration preserves ledger then durable barrier rejects old execution after reopen',async()=>{
 const f=await fixture();f.journal.close();const db=raw(f.directory);const before=ledger(db);db.exec('DROP TABLE memory_adoption_barriers; DROP TABLE memory_adoptions; PRAGMA user_version=8');db.close();
 const journal=new SQLiteExecutionJournal(f.directory),engine=new CheckpointEngine(journal,f.root),read=raw(f.directory);try{assert.deepEqual(ledger(read),before);const p=engine.planBackupAdoption(f.path,f.digest,f.s);engine.adoptBackup(f.path,f.digest,f.s,p.hash,receipt);assert.throws(()=>engine.save(f.s,f.snapshot),/PREADOPTION/);}finally{read.close();journal.close();}
 const again=new SQLiteExecutionJournal(f.directory);try{const e=new CheckpointEngine(again,f.root);assert.throws(()=>e.save(f.s,f.snapshot),/PREADOPTION/);assert.throws(()=>e.planBackupAdoption(f.path,f.digest,f.s),/ALREADY_APPLIED/);}finally{again.close();}
});

test('QA-C07 plan stale after new terminal execution; fresh publication needs new epoch after adoption',async()=>{
 const f=await fixture();try{const plan=f.engine.planBackupAdoption(f.path,f.digest,f.s),before=managedInput(f.agent.id,{taskId:f.s.taskId});await collect(f.manager.execute(before));assert.throws(()=>f.engine.adoptBackup(f.path,f.digest,f.s,plan.hash,receipt),/PLAN_CHANGED/);
 const p=f.engine.planBackupAdoption(f.path,f.digest,f.s);f.engine.adoptBackup(f.path,f.digest,f.s,p.hash,receipt);assert.throws(()=>f.engine.save(f.s,{...f.snapshot,executionId:before.executionId,sequence:f.journal.get(before.executionId)!.lastSequence}),/PREADOPTION/);
 const fresh=managedInput(f.agent.id,{taskId:f.s.taskId});await collect(f.manager.execute(fresh));assert.equal(f.engine.save(f.s,{...f.snapshot,executionId:fresh.executionId,sequence:f.journal.get(fresh.executionId)!.lastSequence}).contextRevision,3);
 }finally{f.journal.close();}
});

test('QA-C08 semantic source snapshot is one-shot even with whitespace-reencoded backup envelope',async()=>{
 const f=await fixture();try{const p=f.engine.planBackupAdoption(f.path,f.digest,f.s);f.engine.adoptBackup(f.path,f.digest,f.s,p.hash,receipt);
 const {readFileSync,writeFileSync}=await import('node:fs'),{hash}=await import('@agent-studio/memory-engine');const text=JSON.stringify(JSON.parse(readFileSync(f.path,'utf8')),null,2),path=join(temporary('qa-adoption-reencoded-'),'backup.json');writeFileSync(path,text,{mode:0o600});assert.notEqual(hash(text),f.digest);assert.throws(()=>f.engine.planBackupAdoption(path,hash(text),f.s),/ALREADY_APPLIED/);assert.equal(f.journal.memory.latest(f.s)?.revision,3);
 }finally{f.journal.close();}
});
