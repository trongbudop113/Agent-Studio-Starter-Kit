import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,realpathSync,symlinkSync,linkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {DurableCheckpointStore,crashStages} from './durable-checkpoint.mjs';
import {hash,journal,fence,effect,validateReadback,FakeProvider} from './harness.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const evidence=process.argv[2] || join(here,'results/hardening-2026-11-28/dev/durability.json');
mkdirSync(dirname(evidence),{recursive:true});
const root=realpathSync(mkdtempSync(join(tmpdir(),'agent-studio-durable-')));
const records=[];
async function test(id,expected,fn) {
  const started=performance.now();
  try {records.push({id,expected,actual:await fn(),status:'PASS',durationMs:Math.round(performance.now()-started)});}
  catch(e){records.push({id,expected,actual:e.message,status:'FAIL'});}
}
const seed={agentId:'fake-agent',taskId:'fake-task',executionId:'fake-execution',
  requirementsHash:hash('fake-requirements'),ruleVersionHashes:[hash('fake-rule')],workflowVersion:'fake-workflow',
  approvedDecisionIds:['fake-approved'],gitHead:'a'.repeat(40),lastEventSequence:1,
  completedSteps:['step-1'],pendingActions:['step-2'],testEvidence:['synthetic-test'],modelSettings:{provider:'fake',model:null}};
const artifacts={'requirements.txt':'fake-requirements','decisions.txt':'fake-approved','worktree.diff':'synthetic-diff'};
await test('D01','Immutable history, idempotency, DB immutability guard and exact manifest/blob integrity',()=>{
  const s=new DurableCheckpointStore(join(root,'history'));try {
    const epoch=s.fence(seed.taskId,seed.agentId),first=s.save(seed,artifacts,epoch);
    assert.equal(s.save(seed,artifacts,epoch).duplicate,true);
    const second=s.save({...seed,lastEventSequence:2,completedSteps:['step-1','step-2'],pendingActions:[]},artifacts,epoch);
    assert.equal(s.history(seed.taskId,seed.agentId).length,2);assert.notEqual(first.digest,second.digest);
    assert.equal(s.restore(seed).manifest.lastEventSequence,2);
    assert.throws(()=>s.db.exec('DELETE FROM snapshots'),/IMMUTABLE_SNAPSHOT/);
    assert.throws(()=>s.save({...seed,lastEventSequence:2,pendingActions:['different']},artifacts,epoch),/CONFLICT/);
    assert.throws(()=>s.save(seed,artifacts,epoch),/REGRESSION/);
    return 'Two immutable publications; duplicate safe; conflict/regression rejected';
  } finally {s.close();}
});
await test('D02','Fencing is checked inside SQLite publication transaction; scope is task+agent',()=>{
  const dir=join(root,'fence'),a=new DurableCheckpointStore(dir),b=new DurableCheckpointStore(dir);try {
    const old=a.fence(seed.taskId,seed.agentId),fresh=b.fence(seed.taskId,seed.agentId);
    assert.throws(()=>a.save(seed,artifacts,old),/STALE_CHECKPOINT_WRITER/);
    b.save(seed,artifacts,fresh);
    assert.throws(()=>a.fence(seed.taskId,'other-agent'),/AGENT_SCOPE_MISMATCH/);
    assert.throws(()=>a.restore({...seed,taskId:'other-task'}),/NO_VALID_CHECKPOINT/);
    return 'Stale writer and cross-scope recovery denied';
  } finally {a.close();b.close();}
});
await test('D03','Corrupt latest may fall back only with explicit opt-in, valid newer decisions never bypassed',()=>{
  const dir=join(root,'fallback'),s=new DurableCheckpointStore(dir);try {
    const epoch=s.fence(seed.taskId,seed.agentId);s.save(seed,artifacts,epoch);
    const next=s.save({...seed,lastEventSequence:2},artifacts,epoch);
    const file=join(s.manifests,next.digest),body=readFileSync(file);
    writeFileSync(file,'corrupt-synthetic');
    assert.throws(()=>s.restore(seed),/CORRUPT_CHECKPOINT/);
    const fallback=s.restore(seed,{allowCorruptionFallback:true});assert.equal(fallback.manifest.lastEventSequence,1);
    assert.equal(fallback.rejectedPublications.length,1);writeFileSync(file,body);
    s.save({...seed,lastEventSequence:3,approvedDecisionIds:['new-approved']},artifacts,epoch);
    assert.throws(()=>s.restore(seed,{allowCorruptionFallback:true}),/CONTEXT_MISMATCH/);
    return 'Explicit integrity fallback works; approved-context mismatch pauses';
  } finally {s.close();}
});
await test('D04','Backup exports only selected validated snapshot, excludes profile markers and unrelated tasks',()=>{
  const s=new DurableCheckpointStore(join(root,'backup-source'));try {
    s.save(seed,artifacts,s.fence(seed.taskId,seed.agentId));
    writeFileSync(join(s.root,'fake-profile-marker'),'SYNTHETIC_PRIVATE');
    const other={...seed,taskId:'another-task'};s.save(other,{...artifacts,'other.txt':'OTHER_TASK_PRIVATE'},s.fence(other.taskId,other.agentId));
    const destination=join(root,'backup-export');s.backupLatest(destination,seed);
    const restored=new DurableCheckpointStore(destination);try {
      assert.equal(restored.restore(seed).manifest.agentId,seed.agentId);
      assert.equal(restored.history(other.taskId,other.agentId).length,0);
      assert.throws(()=>readFileSync(join(destination,'fake-profile-marker')),/ENOENT/);
      assert.throws(()=>readFileSync(join(restored.blobs,hash('OTHER_TASK_PRIVATE'))),/ENOENT/);
    } finally {restored.close();}
    return 'Selected checkpoint restored without profile/unrelated data';
  } finally {s.close();}
});
await test('D05','Symlink/hardlink store artifacts, invalid manifests and empty artifact saves rejected',()=>{
  const dir=join(root,'paths'),s=new DurableCheckpointStore(dir);try {
    const epoch=s.fence(seed.taskId,seed.agentId),target=join(root,'marker');writeFileSync(target,'fake-requirements');
    symlinkSync(target,join(s.blobs,hash('fake-requirements')));
    assert.throws(()=>s.save(seed,artifacts,epoch));
    assert.throws(()=>s.save(seed,{},epoch),/MANIFEST_FIELD/);
    assert.throws(()=>s.save({...seed,testEvidence:[]},artifacts,epoch),/EVIDENCE/);
    assert.throws(()=>s.restore({}),/EXPECTED_CONTEXT_REQUIRED/);
    const symlinkRoot=join(root,'linked-store');symlinkSync(dir,symlinkRoot);assert.throws(()=>new DurableCheckpointStore(symlinkRoot),/DENIED/);
    const hard=new DurableCheckpointStore(join(root,'hardlink'));try {
      linkSync(target,join(hard.blobs,hash('fake-requirements')));
      assert.throws(()=>hard.save(seed,artifacts,hard.fence(seed.taskId,seed.agentId)),/STORE_FILE_DENIED/);
    } finally {hard.close();}
    return 'Invalid paths/schema cannot publish a checkpoint';
  } finally {s.close();}
});
for(const stage of crashStages)await test('D-CRASH-'+stage,'SIGKILL at '+stage+'; committed state survives; uncommitted snapshot never selected',async()=>{
  const dir=join(root,stage);mkdirSync(dir);
  let s=new DurableCheckpointStore(join(dir,'store'));
  const epoch=s.fence(seed.taskId,seed.agentId);s.save(seed,artifacts,epoch);s.close();
  const next={...seed,lastEventSequence:2,completedSteps:['step-1','step-2'],pendingActions:[]};
  const changed={...artifacts,'worktree.diff':'new-synthetic-diff'};
  writeFileSync(join(dir,'input.json'),JSON.stringify({manifest:next,artifacts:changed,epoch}));
  const child=spawn(process.execPath,[join(here,'durable-worker.mjs'),dir,stage],{stdio:['ignore','pipe','pipe'],env:{PATH:process.env.PATH,HOME:dir}});
  const exit=once(child,'exit');let text='',errors='';child.stderr.on('data',b=>errors+=b);
  try {
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('FAULT_TIMEOUT:'+errors)),10000);
      child.stdout.on('data',b=>{text+=b;if(text.includes('FAULT_READY')){clearTimeout(timer);resolve();}});
      child.on('exit',()=>{if(!text.includes('FAULT_READY')){clearTimeout(timer);reject(Error('EARLY_EXIT:'+errors));}});
      child.on('error',e=>{clearTimeout(timer);reject(e);});
    });
    child.kill('SIGKILL');assert.equal((await exit)[1],'SIGKILL');
  } finally {if(!child.signalCode && child.exitCode===null)child.kill('SIGKILL');}
  s=new DurableCheckpointStore(join(dir,'store'));try {
    const restored=s.restore(seed);assert.equal(restored.manifest.lastEventSequence,stage==='db-after-commit'?2:1);
    // Retry the identical candidate, including orphan-link crash cases, must recover safely.
    s.save(next,changed,epoch);assert.equal(s.restore(seed).manifest.lastEventSequence,2);
    assert.equal(s.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    return 'SIGKILL confirmed; latest committed sequence correct; retry succeeds; SQLite integrity ok';
  } finally {s.close();}
});
await test('D06','Restored checkpoint replays through fresh fake provider and fenced journal without duplicate effect',async()=>{
  const dir=join(root,'reconcile'),s=new DurableCheckpointStore(dir),db=journal(join(root,'effects.sqlite'));try {
    const e=fence(db,seed.taskId),lease=s.fence(seed.taskId,seed.agentId);
    effect(db,seed.taskId,e,'step-1','done');s.save(seed,artifacts,lease);
    effect(db,seed.taskId,e,'step-2','done');
    const m=s.restore(seed).manifest,fresh=fence(db,seed.taskId);
    validateReadback(m,await new FakeProvider().readback({agentId:seed.agentId,taskId:seed.taskId,
      approvedDecisionIds:seed.approvedDecisionIds,completedSteps:['step-1'],pendingActions:['step-2']}));
    assert.equal(effect(db,seed.taskId,fresh,'step-2','done'),false);
    assert.throws(()=>effect(db,seed.taskId,e,'step-3','bad'),/STALE_WORKER/);
    assert.equal(db.prepare('SELECT count(*) AS n FROM effects').get().n,2);
    return 'Pending effect reconciled once; original worker fenced; context readback matched';
  } finally {db.close();s.close();}
});
const summary={PASS:records.filter(x=>x.status==='PASS').length,FAIL:records.filter(x=>x.status==='FAIL').length};
writeFileSync(evidence,JSON.stringify({recordedAt:new Date().toISOString(),command:'node poc/durable-checkpoint.test.mjs '+evidence,
  environment:{node:process.version,platform:process.platform,arch:process.arch},records,summary,
  limits:'Process SIGKILL/fault injection, not physical power-cut validation. Broker directory must be OS-inaccessible to workers; no production migration.'},null,2)+'\n');
console.log(JSON.stringify({summary,records,evidence},null,2));process.exitCode=summary.FAIL?1:0;
