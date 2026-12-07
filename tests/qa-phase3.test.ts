import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {linkSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {hash} from '@agent-studio/memory-engine';
import type {ProviderAdapter} from '@agent-studio/provider-sdk';
import {memoryFixture,expected,readback,receipt,content} from './phase3-helpers.ts';
import {collect} from './helpers.ts';

test('QA-P3 context changed after recovery preparation cannot launch stale approved instructions',async()=>{
  const f=await memoryFixture('cancelled');
  try{
    f.engine.save(f.s,f.snapshot);const executionId=randomUUID();
    const recovery=f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId,maxContextBytes:4096});
    f.journal.memory.put(f.s,1,{...content,requirements:'New approved requirements must govern this task'});
    await assert.rejects(collect(recovery),/CONTEXT|RECOVERY/);
    assert.equal(f.journal.get(executionId),undefined);
  }finally{f.journal.close();}
});

test('QA-P3 context changed during capability await cannot bypass recovery launch fence',async()=>{
  const f=await memoryFixture('cancelled');let release!:()=>void;let pending:Promise<unknown>|undefined;
  try{
    f.engine.save(f.s,f.snapshot);const executionId=randomUUID();
    const caps=f.fake.capabilities(),held=new Promise<void>(resolve=>release=resolve);
    (f.fake as ProviderAdapter).capabilities=async()=>{await held;return caps;};
    pending=collect(f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId,maxContextBytes:4096}));
    const result=pending.catch(error=>error);
    f.journal.memory.put(f.s,1,{...content,decisions:[{id:'new-approved',content:'Do not run old pending instruction',approvalRef:'qa-owner'}]});
    release();assert.ok(await result instanceof Error);assert.equal(f.journal.get(executionId),undefined);
  }finally{release?.();await pending?.catch(()=>{});f.journal.close();}
});

test('QA-P3 retry reconciles a crash-created pending hardlink without overwriting digest bytes',async()=>{
  const f=await memoryFixture();
  try{
    // Exact filesystem state if killed after link(pending,digest), before unlink.
    const bytes='Synthetic diff',digest=hash(bytes),target=join(f.root,'blobs',digest);
    const pending=join(f.root,'blobs','.'+randomUUID()+'.pending');
    writeFileSync(pending,bytes,{mode:0o600});linkSync(pending,target);
    const engine=new CheckpointEngine(f.journal,f.root);
    engine.save(f.s,f.snapshot);
    assert.equal(engine.restore(f.s,expected(f.version)).artifacts['worktree.diff'],bytes);
    assert.equal(readFileSync(target,'utf8'),bytes);
  }finally{f.journal.close();}
});

test('QA-P3 failed readback or byte budget never consumes the one-shot recovery claim',async()=>{
  const f=await memoryFixture('cancelled');
  try{
    f.engine.save(f.s,f.snapshot);const executionId=randomUUID();
    assert.throws(()=>f.engine.recover(f.manager,f.s,expected(f.version),{...readback(f.version),contextHash:hash('wrong')},receipt,{executionId,maxContextBytes:4096}),/READBACK/);
    assert.throws(()=>f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId,maxContextBytes:1}),/BUDGET/);
    assert.equal(f.journal.get(executionId),undefined);
    assert.equal((await collect(f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId,maxContextBytes:4096}))).at(-1)?.type,'completed');
  }finally{f.journal.close();}
});

test('QA-P3 context input and restored snapshot mutations cannot alter authoritative persisted decisions',async()=>{
  const f=await memoryFixture();
  try{
    const index=f.engine.save(f.s,f.snapshot),first=f.engine.restore(f.s,expected(f.version));
    (first.manifest.context.content.decisions as unknown as {content:string}[])[0]!.content='SYNTHETIC_MUTATED_READBACK';
    const again=f.engine.restore(f.s,expected(f.version));
    assert.equal(again.index.id,index.id);assert.equal(again.manifest.context.content.decisions[0]?.content,content.decisions[0]?.content);
    assert.equal(f.journal.memory.latest(f.s)?.hash,f.version.hash);
  }finally{f.journal.close();}
});

test('QA-P3 two connections cannot overwrite the same context revision or reclaim one checkpoint',async()=>{
  const f=await memoryFixture('cancelled'),other=new SQLiteExecutionJournal(f.directory);
  try{
    const index=f.engine.save(f.s,f.snapshot),first=randomUUID();
    other.memory.claimRecovery(index,first,receipt);
    assert.throws(()=>f.journal.memory.claimRecovery(index,randomUUID(),receipt),/RECOVERY_ALREADY_CLAIMED/);
    const next=f.journal.memory.put(f.s,1,{...content,knowledge:['new synthetic knowledge']});
    assert.throws(()=>other.memory.put(f.s,1,content),/CONTEXT_REVISION_CONFLICT/);
    assert.equal(other.memory.latest(f.s)?.hash,next.hash);
    assert.equal(f.journal.get(first),undefined); // claim is never auto execution
  }finally{other.close();f.journal.close();}
});
