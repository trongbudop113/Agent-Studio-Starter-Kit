import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync,readFileSync,readdirSync,symlinkSync,linkSync,unlinkSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {buildContext,hash} from '@agent-studio/memory-engine';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {memoryFixture,content,expected,readback,receipt} from './phase3-helpers.ts';
import {managedInput} from './phase2-helpers.ts';
import {collect,temporary} from './helpers.ts';

test('memory revisions immutable and scoped; budget keeps authoritative text verbatim or blocks',async()=>{
  const f=await memoryFixture();try{
    const built=buildContext(f.version,4096);assert.equal(JSON.parse(built.text).content.requirements,content.requirements);
    assert.throws(()=>buildContext(f.version,10),/MANDATORY_CONTEXT_BUDGET_EXCEEDED/);
    const v2=f.journal.memory.put(f.s,1,{...content,knowledge:['Revised knowledge']});
    assert.equal(v2.revision,2);assert.notEqual(v2.hash,f.version.hash);assert.deepEqual(f.journal.memory.get(f.s,1),f.version);
    assert.throws(()=>f.journal.memory.put(f.s,1,content),/CONTEXT_REVISION_CONFLICT/);
    assert.equal(f.journal.memory.latest({...f.s,projectId:'other-project'}),undefined);
    assert.throws(()=>f.journal.memory.put({...f.s,projectId:'other-project'},0,content),/MEMORY_PROJECT_MISMATCH/);
    assert.throws(()=>f.journal.memory.put(f.s,2,{...content,rawToken:'SYNTHETIC_ONLY'} as never),/INVALID_CONTEXT_SCHEMA/);
  }finally{f.journal.close();}
});

test('SQLite context/checkpoint rows immutable and checkpoint bytes verified across reopen',async()=>{
  const f=await memoryFixture();const index=f.engine.save(f.s,f.snapshot);f.journal.close();
  const sql=new DatabaseSync(join(f.directory,'execution.sqlite'));
  try{
    assert.throws(()=>sql.prepare("UPDATE memory_contexts SET hash='bad'").run(),/IMMUTABLE_CONTEXT/);
    assert.throws(()=>sql.prepare('DELETE FROM memory_checkpoints').run(),/IMMUTABLE_CHECKPOINT/);
  }finally{sql.close();}
  const db=new SQLiteExecutionJournal(f.directory);try{
    const restored=new CheckpointEngine(db,f.root).restore(f.s,expected(f.version));assert.equal(restored.index.id,index.id);
    assert.equal(restored.artifacts['requirements.txt'],content.requirements);assert.equal(restored.artifacts['worktree.diff'],'Synthetic diff');
    assert.equal(db.memory.get(f.s,1)?.hash,f.version.hash);
  }finally{db.close();}
});

test('checkpoint idempotency, sequence conflict, stale writer and running execution fail closed',async()=>{
  const f=await memoryFixture();try{
    const first=f.engine.save(f.s,f.snapshot);assert.equal(f.engine.save(f.s,f.snapshot).id,first.id);
    assert.throws(()=>f.engine.save(f.s,{...f.snapshot,worktreeDiff:'conflicting'}),/CHECKPOINT_SEQUENCE_CONFLICT/);
    const later=managedInput(f.agent.id,{taskId:f.s.taskId}),stream=f.manager.execute(later)[Symbol.asyncIterator]();await stream.next();
    assert.throws(()=>f.engine.save(f.s,{...f.snapshot,executionId:later.executionId,sequence:1}),/NOT_STABLE/);
    assert.throws(()=>f.engine.save(f.s,f.snapshot),/STALE_CHECKPOINT_WRITER/);
    await stream.return?.();
  }finally{f.journal.close();}
});

test('checkpoint corruption, changed context, rules/git and wrong scope never silently fallback',async()=>{
  for(const kind of ['manifest','artifact','context','rules','git','scope'] as const){
    const f=await memoryFixture();try{
      const index=f.engine.save(f.s,f.snapshot),pin=expected(f.version);
      if(kind==='manifest')writeFileSync(join(f.root,'manifests',index.digest),'{}');
      if(kind==='artifact')writeFileSync(join(f.root,'blobs',hash('Synthetic diff')),'corrupt');
      if(kind==='context')f.journal.memory.put(f.s,1,{...content,decisions:[{id:'new-decision',content:'new approved decision',approvalRef:'owner'}]});
      if(kind==='rules')pin.ruleVersionHashes=[];if(kind==='git')pin.gitHead='a'.repeat(40) as never;
      assert.throws(()=>f.engine.restore(kind==='scope'?{...f.s,taskId:'other'}:f.s,pin));
    }finally{f.journal.close();}
  }
});

test('artifact names/size/reserved files and symlink/hardlink store paths are rejected',async()=>{
  const f=await memoryFixture();try{
    for(const artifacts of [{'../outside':'x'},{'requirements.txt':'overwrite'},{'large.txt':'x'.repeat(2097153)}])assert.throws(()=>f.engine.save(f.s,{...f.snapshot,artifacts:artifacts as Record<string,string>}));
    const index=f.engine.save(f.s,f.snapshot),target=join(f.root,'manifests',index.digest),backup=readFileSync(target);
    unlinkSync(target);const outside=join(temporary(),'synthetic.json');writeFileSync(outside,backup,{mode:0o600});symlinkSync(outside,target);assert.throws(()=>f.engine.restore(f.s,expected(f.version)));
    unlinkSync(target);linkSync(outside,target);assert.throws(()=>f.engine.restore(f.s,expected(f.version)));
    const shared=temporary();chmodSync(shared,0o777);assert.throws(()=>new CheckpointEngine(f.journal,shared),/DIRECTORY_DENIED/);
  }finally{f.journal.close();}
});

for(const stage of ['blob-fsynced','blob-linked','blob-published','manifest-fsynced','manifest-linked','manifest-published','before-db-commit','after-db-commit'])
test('forced SIGKILL at '+stage+' only exposes DB-committed immutable snapshots',async()=>{
  const f=await memoryFixture();f.journal.close();
  const child=spawnSync(process.execPath,[fileURLToPath(new URL('./phase3-crash-worker.mjs',import.meta.url)),f.directory,f.root,JSON.stringify({scope:f.s,snapshot:f.snapshot}),stage],{encoding:'utf8',timeout:5000});
  assert.equal(child.signal,'SIGKILL',child.stderr);
  const db=new SQLiteExecutionJournal(f.directory);try{
    const engine=new CheckpointEngine(db,f.root),index=db.memory.latestCheckpoint(f.s);
    if(stage==='after-db-commit'){assert.ok(index);assert.equal(engine.restore(f.s,expected(f.version)).manifest.context.hash,f.version.hash);}
    else{assert.equal(index,undefined);assert.throws(()=>engine.restore(f.s,expected(f.version)),/NO_CHECKPOINT/);}
    if(stage!=='after-db-commit'){assert.ok(engine.save(f.s,f.snapshot));assert.equal(engine.restore(f.s,expected(f.version)).manifest.context.hash,f.version.hash);}
  }finally{db.close();}
});

test('portable recovery validates readback/receipt before claim, uses same agent/task and new approved binding once',async()=>{
  const f=await memoryFixture('cancelled');try{
    f.engine.save(f.s,f.snapshot);const executionId=randomUUID();
    assert.throws(()=>f.engine.recover(f.manager,f.s,expected(f.version),{...readback(f.version),completedSteps:[]},receipt,{maxContextBytes:4096,executionId}),/READBACK_MISMATCH/);
    assert.throws(()=>f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),{...receipt,sideEffectsRef:''},{maxContextBytes:4096,executionId}),/INVALID_RECOVERY_RECEIPT/);
    const b=f.registry.createAccount({name:'Authorized synthetic replacement',providerId:'fake',profileId:'fixture-replacement'});await f.manager.connectAccount(b.id);
    const binding=await f.manager.bind(f.agent.id,b.id,f.binding.id,{approvalId:'fixture-rebind-approval',policyRef:'fixture-policy'});
    const events=await collect(f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId}));
    assert.equal(events.at(-1)?.type,'completed');const run=f.journal.get(executionId)!;assert.equal(run.agentId,f.agent.id);assert.equal(run.taskId,f.s.taskId);assert.equal(run.bindingId,binding.id);
    assert.throws(()=>f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId:randomUUID()}),/NOT_INTERRUPTED|ALREADY_CLAIMED/);
  }finally{f.journal.close();}
});

test('crashed next-step execution restores prior committed checkpoint after fence; unconsumed recovery claim is durable, never auto replayed',async()=>{
  const f=await memoryFixture();f.engine.save(f.s,f.snapshot);
  const next=managedInput(f.agent.id,{taskId:f.s.taskId}),caps=f.fake.capabilities();
  const context={...next,bindingId:f.binding.id,accountId:f.account.id,providerId:'fake'},prepared=f.journal.prepareInput(context,next.input);
  f.journal.begin(context,caps,1,{id:f.account.profileId,providerId:'fake'},hash(prepared.input),undefined,{trust:'trusted-fixture',externalSandboxVerified:false},undefined,prepared.freshContext);
  await new Promise(resolve=>setTimeout(resolve,5));assert.equal(f.journal.recoverInterrupted(),1);
  const executionId=randomUUID();f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId});
  assert.equal(f.journal.get(executionId),undefined); // recovery stream not consumed, no launch
  f.journal.close();const db=new SQLiteExecutionJournal(f.directory);try{
    const engine=new CheckpointEngine(db,f.root),manager=new AccountManager(db,f.providers);
    assert.throws(()=>engine.recover(manager,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId:randomUUID()}),/RECOVERY_ALREADY_CLAIMED/);
    assert.equal(db.get(executionId),undefined);
  }finally{db.close();}
});

test('schema v3 to v4 preserves account bindings/executions and empty memory scope',async()=>{
  const f=await memoryFixture();f.journal.close();const sql=new DatabaseSync(join(f.directory,'execution.sqlite'));
  sql.exec('DROP TABLE execution_memory_inputs; DROP TABLE memory_input_preparations; DROP TABLE memory_recovery_claims; DROP TABLE memory_checkpoints; DROP TABLE memory_contexts; PRAGMA user_version=3;');sql.close();
  const db=new SQLiteExecutionJournal(f.directory);try{assert.equal(db.get(f.run.executionId)?.state,'completed');assert.equal(db.registry.activeBinding(f.agent.id)?.id,f.binding.id);assert.equal(db.memory.latest(f.s),undefined);}finally{db.close();}
});

test('actual execution worker SIGKILL fences durable running state and resumes only from previous committed checkpoint',{timeout:5000},async()=>{
  const {fork}=await import('node:child_process');const f=await memoryFixture();f.engine.save(f.s,f.snapshot);
  const request=managedInput(f.agent.id,{taskId:f.s.taskId});
  const child=fork(fileURLToPath(new URL('./phase3-execution-worker.mjs',import.meta.url)),[f.directory,JSON.stringify({request,profile:{id:f.account.profileId,providerId:'fake'}})],{execArgv:[],stdio:['ignore','ignore','ignore','ipc']});
  try{
    await new Promise<void>((resolve,reject)=>{child.once('message',()=>resolve());child.once('error',reject);child.once('exit',()=>reject(new Error('WORKER_EXIT_BEFORE_STARTED')));});
    assert.equal(f.journal.get(request.executionId)?.state,'running');const exit=new Promise(resolve=>child.once('exit',resolve));child.kill('SIGKILL');await exit;
  }finally{child.kill();f.journal.close();}
  const db=new SQLiteExecutionJournal(f.directory,{clock:()=>Date.now()+40000});try{
    assert.equal(db.recoverInterrupted(),1);assert.equal(db.get(request.executionId)?.state,'interrupted');
    const manager=new AccountManager(db,f.providers),engine=new CheckpointEngine(db,f.root),executionId=randomUUID();
    const events=await collect(engine.recover(manager,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId}));
    assert.equal(events.at(-1)?.type,'completed');assert.equal(db.get(executionId)?.agentId,f.agent.id);
    assert.equal(db.events(f.run.executionId).filter(e=>e.type==='completed').length,1);assert.equal(db.events(request.executionId).length,1);
    assert.equal((await manager.shutdown()).canCloseJournal,true);
  }finally{db.close();}
});

test('recovery refuses another journal manager before consuming claim or launching',async()=>{
  const f=await memoryFixture('cancelled'),other=new SQLiteExecutionJournal(temporary(),{requireBindings:true});try{
    f.engine.save(f.s,f.snapshot);const wrong=new AccountManager(other,f.providers),executionId=randomUUID();
    assert.throws(()=>f.engine.recover(wrong,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId}),/JOURNAL_MISMATCH/);
    assert.equal((await collect(f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId}))).at(-1)?.type,'completed');
  }finally{other.close();f.journal.close();}
});

test('recovery prepared before a newer completed run cannot replay stale pending actions',async()=>{
  const f=await memoryFixture('cancelled');try{
    f.engine.save(f.s,f.snapshot);const executionId=randomUUID();
    const pending=f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{maxContextBytes:4096,executionId});
    await collect(f.manager.execute(managedInput(f.agent.id,{taskId:f.s.taskId})));
    await assert.rejects(collect(pending),/RECOVERY_CONTEXT_CHANGED_AT_ADMISSION/);assert.equal(f.journal.get(executionId),undefined);
  }finally{f.journal.close();}
});
