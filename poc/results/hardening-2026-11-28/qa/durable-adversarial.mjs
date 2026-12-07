import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync,realpathSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {DurableCheckpointStore} from '../../../durable-checkpoint.mjs';
import {hash} from '../../../harness.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const destination=process.argv[2]||join(here,'durable-adversarial-initial.json');
const root=realpathSync(mkdtempSync(join(tmpdir(),'agent-studio-independent-durability-')));
const records=[];
const seed={agentId:'fake-agent',taskId:'fake-task',executionId:'fake-execution',requirementsHash:hash('fake-requirements'),ruleVersionHashes:[hash('fake-rule')],workflowVersion:'fake-workflow',approvedDecisionIds:['fake-decision'],gitHead:'a'.repeat(40),lastEventSequence:1,completedSteps:['step-1'],pendingActions:['step-2'],testEvidence:['synthetic-evidence'],modelSettings:{provider:'fake',model:null}};
const artifacts={'requirements.txt':'fake-requirements','decisions.txt':'fake-decision','worktree.diff':'fake-diff'};
async function check(id,expected,fn){try{records.push({id,expected,actual:await fn(),status:'PASS'});}catch(e){records.push({id,expected,actual:e.message,status:'FAIL'});}}
await check('QA-DUR-01','A second broker startup never deletes a live writer pending file; paused writer can finish',async()=>{
 const base=join(root,'startup-race');mkdirSync(base);
 let store=new DurableCheckpointStore(join(base,'store'));
 const epoch=store.fence(seed.taskId,seed.agentId);store.save(seed,artifacts,epoch);store.close();
 writeFileSync(join(base,'input.json'),JSON.stringify({manifest:{...seed,lastEventSequence:2},artifacts:{...artifacts,'worktree.diff':'unique-race-fixture'},epoch}));
 const child=spawn(process.execPath,[fileURLToPath(new URL('../../../durable-worker.mjs',import.meta.url)),base,'artifact-fsynced'],{env:{PATH:process.env.PATH,HOME:base},stdio:['ignore','pipe','pipe']});
 const ended=once(child,'exit');let stdout='',stderr='';child.stderr.on('data',x=>stderr+=x);
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('FAULT_READY_TIMEOUT')),10000);child.stdout.on('data',x=>{stdout+=x;if(stdout.includes('FAULT_READY')){clearTimeout(timer);resolve();}});child.once('exit',()=>{if(!stdout.includes('FAULT_READY')){clearTimeout(timer);reject(Error('WORKER_EARLY_EXIT'));}});});
  const pending=readdirSync(join(base,'store','blobs')).filter(x=>x.endsWith('.pending'));assert.ok(pending.length);
  const moduleURL=new URL('../../../durable-checkpoint.mjs',import.meta.url).href;
  const starter=spawn(process.execPath,['--input-type=module','-e',
   'import {DurableCheckpointStore} from '+JSON.stringify(moduleURL)+';process.stdout.write("STARTUP_ATTEMPT\\n");const s=new DurableCheckpointStore(process.argv[1]);s.close();process.stdout.write("STARTUP_FINISHED\\n");',join(base,'store')],
   {env:{PATH:process.env.PATH,HOME:base},stdio:['ignore','pipe','pipe']});
  const starterEnded=once(starter,'exit');let starterOutput='',starterError='';starter.stderr.on('data',x=>starterError+=x);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('STARTUP_ATTEMPT_TIMEOUT')),5000);starter.stdout.on('data',x=>{starterOutput+=x;if(starterOutput.includes('STARTUP_ATTEMPT')){clearTimeout(timer);resolve();}});});
  await new Promise(resolve=>setTimeout(resolve,100));
  const pendingPreserved=pending.every(name=>existsSync(join(base,'store','blobs',name)));
  child.kill('SIGCONT');const [code,signal]=await ended;
  const [startupCode]=await starterEnded;
  assert.equal(pendingPreserved,true,'Second constructor removed a live writer pending file');assert.equal(code,0,'Writer failed after another constructor: '+stderr);assert.equal(signal,null);
  assert.equal(startupCode,0,'Concurrent startup failed after writer released: '+starterError);assert.ok(starterOutput.includes('STARTUP_FINISHED'));
  store=new DurableCheckpointStore(join(base,'store'));try{assert.equal(store.restore(seed).manifest.lastEventSequence,2);}finally{store.close();}
  return {startup:'child constructor waited then completed',pendingPreserved,writerExitCode:code,startupExitCode:startupCode};
 }finally{if(child.exitCode===null&&!child.signalCode){child.kill('SIGCONT');child.kill('SIGKILL');}}
});
await check('QA-DUR-02','Valid latest context mismatch blocks even if its artifact is corrupt and fallback enabled',()=>{
 const s=new DurableCheckpointStore(join(root,'context-corrupt'));try{
  const e=s.fence(seed.taskId,seed.agentId);s.save(seed,artifacts,e);
  const next=s.save({...seed,lastEventSequence:2,approvedDecisionIds:['new-decision']},{...artifacts,'worktree.diff':'unique-latest'},e);
  const body=JSON.parse(readFileSync(join(s.manifests,next.digest),'utf8'));writeFileSync(join(s.blobs,body.artifactHashes['worktree.diff']),'CORRUPT_FIXTURE');
  assert.throws(()=>s.restore(seed,{allowCorruptionFallback:true}),/CONTEXT_MISMATCH/);return 'No fallback past valid new decisions';
 }finally{s.close();}
});
await check('QA-DUR-03','Corrupt latest-only blob falls back explicitly; corrupt all valid snapshots fail closed',()=>{
 const s=new DurableCheckpointStore(join(root,'corrupt-blob'));try{
  const e=s.fence(seed.taskId,seed.agentId);s.save(seed,artifacts,e);
  s.save({...seed,lastEventSequence:2},{...artifacts,'worktree.diff':'new-blob-only'},e);
  writeFileSync(join(s.blobs,hash('new-blob-only')),'CORRUPT_FIXTURE');assert.throws(()=>s.restore(seed),/CORRUPT_CHECKPOINT/);
  const restored=s.restore(seed,{allowCorruptionFallback:true});assert.equal(restored.manifest.lastEventSequence,1);assert.equal(restored.rejectedPublications.length,1);
  writeFileSync(join(s.blobs,hash('fake-requirements')),'CORRUPT_SHARED');assert.throws(()=>s.restore(seed,{allowCorruptionFallback:true}),/NO_VALID_CHECKPOINT/);
  return 'Fallback selected seq1 only by explicit permission; all-corrupt stops';
 }finally{s.close();}
});
await check('QA-DUR-04','Pending/orphan newer disk manifest and other task never selected without committed row',()=>{
 const s=new DurableCheckpointStore(join(root,'orphan'));try{
  s.save(seed,artifacts,s.fence(seed.taskId,seed.agentId));
  const orphan={...seed,taskId:'other-task',lastEventSequence:900,schemaVersion:1,artifactHashes:{'requirements.txt':hash('fake-requirements')}};
  const body=JSON.stringify(orphan);writeFileSync(join(s.manifests,hash(body)),body);
  assert.equal(s.restore(seed).manifest.lastEventSequence,1);assert.throws(()=>s.restore({...seed,taskId:'other-task'},{allowCorruptionFallback:true}),/NO_VALID_CHECKPOINT/);return 'DB publication scope remains authoritative';
 }finally{s.close();}
});
await check('QA-DUR-05','Missing/malformed expected context fails before selecting a checkpoint',()=>{
 const s=new DurableCheckpointStore(join(root,'expected'));try{
  s.save(seed,artifacts,s.fence(seed.taskId,seed.agentId));
  for(const expected of [{},{...seed,ruleVersionHashes:[]},{...seed,requirementsHash:'invalid'}])assert.throws(()=>s.restore(expected));
  return 'Empty/invalid expected context rejected';
 }finally{s.close();}
});
await check('QA-DUR-06','The recovered requirements artifact matches pinned requirementsHash, or mismatched input is rejected',()=>{
 const s=new DurableCheckpointStore(join(root,'requirement-binding'));try{
  let rejected=false;
  try{s.save(seed,{...artifacts,'requirements.txt':'different-unapproved-requirements'},s.fence(seed.taskId,seed.agentId));}catch{rejected=true;}
  if(rejected)return 'Mismatch rejected before publication';
  const m=s.restore(seed).manifest;
  assert.equal(m.artifactHashes['requirements.txt'],m.requirementsHash,'Requirement artifact content does not match authoritative requirement hash');
  return 'Requirement artifact bound to pinned hash';
 }finally{s.close();}
});
const summary=Object.fromEntries(['PASS','FAIL'].map(status=>[status,records.filter(x=>x.status===status).length]));
writeFileSync(destination,JSON.stringify({command:'node poc/results/hardening-2026-11-28/qa/durable-adversarial.mjs <evidence>',environment:{node:process.version,platform:process.platform},records,summary},null,2)+'\n');
console.log(JSON.stringify({records,summary,destination},null,2));
