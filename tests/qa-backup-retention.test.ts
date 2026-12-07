import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {hash} from '@agent-studio/memory-engine';
import {memoryFixture,expected,receipt,readback} from './phase3-helpers.ts';
import {temporary,collect} from './helpers.ts';
import {managedInput} from './phase2-helpers.ts';

test('QA-B01 backup accepted by verification remains verifiable after restore canonicalization',async()=>{
  const f=await memoryFixture();
  try{
    f.engine.save(f.s,f.snapshot);const path=join(temporary(),'portable.json');
    f.engine.exportBackup(f.s,expected(f.version),path,[]);
    const bundle=JSON.parse(readFileSync(path,'utf8'));
    bundle.manifest.context=Object.fromEntries(Object.entries(bundle.manifest.context).reverse());
    bundle.sourceDigest=hash(JSON.stringify(bundle.manifest));writeFileSync(path,JSON.stringify(bundle));
    const digest=hash(readFileSync(path)),destination=join(temporary(),'restored');
    let rejected=false;try{CheckpointEngine.verifyBackup(path,digest,f.s);}catch{rejected=true;}
    if(rejected){assert.equal(existsSync(destination),false);return;}
    const restored=CheckpointEngine.restoreBackup(path,destination,digest,f.s);
    assert.ok(CheckpointEngine.verifyBackup(restored.path,restored.digest,f.s));
  }finally{f.journal.close();}
});

test('QA-B02 nested unknown manifest/context keys cannot reach restored destination despite recomputed digests',async()=>{
  for(const kind of ['manifest','context','decision'] as const){
    const f=await memoryFixture();
    try{
      f.engine.save(f.s,f.snapshot);const directory=temporary(),path=join(directory,'portable.json'),destination=join(directory,'new');
      f.engine.exportBackup(f.s,expected(f.version),path,[]);const bundle=JSON.parse(readFileSync(path,'utf8'));
      const target=kind==='manifest'?bundle.manifest:kind==='context'?bundle.manifest.context:bundle.manifest.context.content.decisions[0];
      target.authStore='SYNTHETIC_PRIVATE_METADATA';bundle.sourceDigest=hash(JSON.stringify(bundle.manifest));writeFileSync(path,JSON.stringify(bundle));
      assert.throws(()=>CheckpointEngine.restoreBackup(path,destination,hash(readFileSync(path)),f.s));
      assert.equal(existsSync(destination),false);
    }finally{f.journal.close();}
  }
});

test('QA-B03 portable export and inspection restore never reset an existing source recovery claim',async()=>{
  const f=await memoryFixture('cancelled');
  try{
    f.engine.save(f.s,f.snapshot);const claimed=randomUUID();
    f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId:claimed,maxContextBytes:4096});
    const path=join(temporary(),'portable.json'),result=f.engine.exportBackup(f.s,expected(f.version),path,[]);
    const destination=join(temporary(),'restored');CheckpointEngine.restoreBackup(path,destination,result.digest,f.s);
    assert.deepEqual(readdirSync(destination),['snapshot.json']);assert.equal(f.journal.get(claimed),undefined);
    assert.throws(()=>f.engine.recover(f.manager,f.s,expected(f.version),readback(f.version),receipt,{executionId:randomUUID(),maxContextBytes:4096}),/ALREADY_CLAIMED/);
  }finally{f.journal.close();}
});

test('QA-B04 newer checkpoint invalidates retention proposal across SQLite connections without touching bytes',async()=>{
  const f=await memoryFixture(),other=new SQLiteExecutionJournal(f.directory);
  try{
    const first=f.engine.save(f.s,f.snapshot),plan=other.memory.retentionPlan(f.s,1);
    const run=managedInput(f.agent.id,{taskId:f.s.taskId});await collect(f.manager.execute(run));
    f.engine.save(f.s,{...f.snapshot,executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,worktreeDiff:'QA next diff'});
    const files=readdirSync(join(f.root,'manifests'));
    assert.throws(()=>other.memory.archiveCheckpoints(f.s,1,plan.hash,'qa-retention-approved'),/RETENTION_PLAN_CHANGED/);
    assert.equal(other.memory.checkpointArchived(first.id),false);assert.deepEqual(readdirSync(join(f.root,'manifests')),files);
  }finally{other.close();f.journal.close();}
});
