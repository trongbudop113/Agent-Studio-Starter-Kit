import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync,readFileSync,readdirSync,mkdirSync,chmodSync,symlinkSync,linkSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {hash} from '@agent-studio/memory-engine';
import {memoryFixture,expected,content,receipt} from './phase3-helpers.ts';
import {managedInput} from './phase2-helpers.ts';
import {collect,temporary} from './helpers.ts';

async function history(){
  const f=await memoryFixture('cancelled');const first=f.engine.save(f.s,f.snapshot);
  f.journal.memory.claimRecovery(first,randomUUID(),receipt);
  const indexes=[first];
  for(let i=0;i<2;i++){
    const run=managedInput(f.agent.id,{taskId:f.s.taskId});await collect(f.manager.execute(run));
    indexes.push(f.engine.save(f.s,{...f.snapshot,executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,worktreeDiff:'Synthetic diff '+i}));
  }
  return {...f,indexes};
}

test('backup exports only selected verified artifacts, excludes fake auth/profile/DB, clean read-only restore survives reopen',async()=>{
  const f=await memoryFixture();try{
    const extra={...f.snapshot,artifacts:{'evidence.txt':'Selected evidence','other.txt':'Unselected data','auth.json':'SYNTHETIC_SECRET_DO_NOT_EXPORT'}};
    f.engine.save(f.s,extra);writeFileSync(join(f.root,'auth.json'),'SYNTHETIC_EXTERNAL_AUTH_DO_NOT_EXPORT');
    mkdirSync(join(f.root,'profile'));writeFileSync(join(f.root,'profile','token.json'),'SYNTHETIC_PROFILE_TOKEN_DO_NOT_EXPORT');
    const path=join(temporary(),'backup.json'),exported=f.engine.exportBackup(f.s,expected(f.version),path,['evidence.txt']);
    const text=readFileSync(path,'utf8');for(const marker of ['SYNTHETIC_SECRET_DO_NOT_EXPORT','SYNTHETIC_EXTERNAL_AUTH_DO_NOT_EXPORT','SYNTHETIC_PROFILE_TOKEN_DO_NOT_EXPORT','Unselected data',f.account.id,f.binding.id])assert.equal(text.includes(marker),false);
    const verified=CheckpointEngine.verifyBackup(path,exported.digest,f.s);assert.deepEqual(Object.keys(verified.artifacts).sort(),['evidence.txt','requirements.txt','worktree.diff']);
    const destination=join(temporary(),'new-snapshot'),restored=CheckpointEngine.restoreBackup(path,destination,exported.digest,f.s);
    assert.equal(restored.readOnly,true);assert.deepEqual(readdirSync(destination),['snapshot.json']);
    assert.equal(CheckpointEngine.verifyBackup(restored.path,restored.digest,f.s).manifest.context.hash,f.version.hash);
    const clean=new SQLiteExecutionJournal(temporary(),{requireBindings:true});try{assert.equal(clean.memory.latestCheckpoint(f.s),undefined);assert.equal(clean.registry.listAccounts().length,0);}finally{clean.close();}
  }finally{f.journal.close();}
});

test('backup cannot overwrite existing file or write within source store, unselected secret-shaped names rejected',async()=>{
  const f=await memoryFixture();try{
    f.engine.save(f.s,f.snapshot);const path=join(temporary(),'backup.json');f.engine.exportBackup(f.s,expected(f.version),path,[]);
    const bytes=readFileSync(path);assert.throws(()=>f.engine.exportBackup(f.s,expected(f.version),path,[]));assert.deepEqual(readFileSync(path),bytes);
    assert.throws(()=>f.engine.exportBackup(f.s,expected(f.version),join(f.root,'backup.json'),[]),/INSIDE_SOURCE_STORE/);
    for(const names of [['../outside'],['auth.json'],['access-token.txt'],['.env'],['missing.txt'],['evidence.txt','evidence.txt']])assert.throws(()=>f.engine.exportBackup(f.s,expected(f.version),join(temporary(),'backup.json'),names));
    const existing=join(temporary(),'existing');mkdirSync(existing,{mode:0o700});
    assert.throws(()=>CheckpointEngine.restoreBackup(path,existing,hash(bytes),f.s),/DESTINATION_NOT_NEW/);
  }finally{f.journal.close();}
});

for(const mutation of ['digest','scope','schema','artifact','missing-required','secret-extra','source-manifest'] as const)
test('backup verify rejects '+mutation+' without writing destination',async()=>{
  const f=await memoryFixture();try{
    f.engine.save(f.s,f.snapshot);const root=temporary(),path=join(root,'backup.json'),exported=f.engine.exportBackup(f.s,expected(f.version),path,['evidence.txt']);
    const bundle=JSON.parse(readFileSync(path,'utf8'));
    if(mutation==='schema')bundle.accounts=[{accessToken:'SYNTHETIC_ONLY'}];
    if(mutation==='artifact')bundle.artifacts['evidence.txt']='changed';
    if(mutation==='missing-required')delete bundle.artifacts['requirements.txt'];
    if(mutation==='secret-extra')bundle.artifacts['auth.json']='SYNTHETIC_ONLY';
    if(mutation==='source-manifest')bundle.manifest.context.content.requirements='Changed requirements';
    writeFileSync(path,JSON.stringify(bundle));const digest=mutation==='digest'?'0'.repeat(64):hash(readFileSync(path));
    assert.throws(()=>CheckpointEngine.verifyBackup(path,digest,mutation==='scope'?{...f.s,agentId:'other-agent'}:f.s));
    assert.equal(readdirSync(root).length,1);assert.ok(exported.digest);
  }finally{f.journal.close();}
});

test('backup private canonical file boundary rejects symlink/hardlink/shared permissions and huge source',async()=>{
  const f=await memoryFixture();try{
    f.engine.save(f.s,f.snapshot);const dir=temporary(),path=join(dir,'backup.json'),exported=f.engine.exportBackup(f.s,expected(f.version),path,[]);
    const alias=join(dir,'alias.json');symlinkSync(path,alias);assert.throws(()=>CheckpointEngine.verifyBackup(alias,exported.digest,f.s));
    const hard=join(dir,'hard.json');linkSync(path,hard);assert.throws(()=>CheckpointEngine.verifyBackup(hard,exported.digest,f.s));
    const shared=join(temporary(),'shared.json');writeFileSync(shared,readFileSync(path),{mode:0o644});assert.throws(()=>CheckpointEngine.verifyBackup(shared,exported.digest,f.s),/FILE_DENIED/);
    const huge=join(temporary(),'huge.json');writeFileSync(huge,'x'.repeat(8388609),{mode:0o600});assert.throws(()=>CheckpointEngine.verifyBackup(huge,'a'.repeat(64),f.s),/FILE_DENIED/);
    const target=temporary();chmodSync(target,0o777);assert.throws(()=>f.engine.exportBackup(f.s,expected(f.version),join(target,'backup.json'),[]),/PATH_DENIED/);
  }finally{f.journal.close();}
});

test('backup refuses corrupt source checkpoint instead of exporting partial files',async()=>{
  const f=await memoryFixture();try{
    const index=f.engine.save(f.s,f.snapshot);writeFileSync(join(f.root,'manifests',index.digest),'{}');
    const dir=temporary();assert.throws(()=>f.engine.exportBackup(f.s,expected(f.version),join(dir,'backup.json'),[]),/CHECKSUM/);assert.deepEqual(readdirSync(dir),[]);
  }finally{f.journal.close();}
});

test('retention approved archive protects newest checkpoint and every one-shot claim while preserving all bytes/history',async()=>{
  const f=await history();try{
    const beforeBlobs=readdirSync(join(f.root,'blobs')),beforeManifests=readdirSync(join(f.root,'manifests')),plan=f.journal.memory.retentionPlan(f.s,1);
    assert.deepEqual(new Set(plan.protectedIds),new Set([f.indexes[0]!.id,f.indexes[2]!.id]));assert.deepEqual(plan.archiveIds,[f.indexes[1]!.id]);
    assert.equal(f.journal.memory.archiveCheckpoints(f.s,1,plan.hash,'owner-archive-ref'),1);
    assert.equal(f.journal.memory.checkpointArchived(f.indexes[1]!.id),true);assert.equal(f.journal.memory.checkpointHistory(f.s).length,3);
    assert.equal(f.engine.restore(f.s,expected(f.version)).index.id,f.indexes[2]!.id);
    assert.deepEqual(readdirSync(join(f.root,'blobs')),beforeBlobs);assert.deepEqual(readdirSync(join(f.root,'manifests')),beforeManifests);
    assert.equal(f.journal.memory.retentionPlan(f.s,1).archiveIds.length,0);
    assert.throws(()=>f.journal.memory.retentionPlan(f.s,0),/INVALID_RETENTION_POLICY/);
  }finally{f.journal.close();}
  const reopened=new SQLiteExecutionJournal(f.directory);try{assert.equal(reopened.memory.checkpointArchived(f.indexes[1]!.id),true);}finally{reopened.close();}
});

test('retention rejects stale context/plan and two connections cannot apply old mutation twice',async()=>{
  const f=await history(),other=new SQLiteExecutionJournal(f.directory);try{
    const old=f.journal.memory.retentionPlan(f.s,1);f.journal.memory.put(f.s,1,{...content,knowledge:['new context']});
    assert.throws(()=>other.memory.archiveCheckpoints(f.s,1,old.hash,'owner-ref'),/PLAN_CHANGED/);
    const plan=other.memory.retentionPlan(f.s,1);assert.equal(other.memory.archiveCheckpoints(f.s,1,plan.hash,'owner-ref'),1);
    assert.throws(()=>f.journal.memory.archiveCheckpoints(f.s,1,plan.hash,'owner-ref'),/PLAN_CHANGED/);
  }finally{other.close();f.journal.close();}
});

test('schema4 to5 preserves checkpoint/context/claims and starts with no archive decisions',async()=>{
  const f=await history();f.journal.close();const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));raw.exec('DROP TABLE memory_checkpoint_archive; PRAGMA user_version=4;');raw.close();
  const db=new SQLiteExecutionJournal(f.directory);try{
    assert.equal(db.memory.checkpointHistory(f.s).length,3);assert.equal(db.memory.latest(f.s)?.hash,f.version.hash);
    assert.equal(db.memory.retentionPlan(f.s,1).protectedIds.includes(f.indexes[0]!.id),true);assert.equal(db.memory.checkpointArchived(f.indexes[1]!.id),false);
  }finally{db.close();}
});
