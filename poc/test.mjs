import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,symlinkSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {Registry,FakeProvider,run,qaFailure,mergeGuard,journal,fence,effect,hash,
  saveCheckpoint,restoreCheckpoint,validateReadback,backup,safePath,auditEvent} from './harness.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const evidence=process.argv[2] || join(here,'results','tests.json');
mkdirSync(dirname(evidence),{recursive:true});
const dir=realpathSync(mkdtempSync(join(tmpdir(),'agent-studio-poc-')));
const records=[];
async function test(id,ac,expected,fn) {
  const start=performance.now();
  try {
    const actual=await fn();
    records.push({id,ac,expected,actual:actual??'Assertions satisfied',status:'PASS',durationMs:Math.round(performance.now()-start)});
  } catch(e) {
    records.push({id,ac,expected,actual:e.message,status:e.message.startsWith('BLOCKED:')?'BLOCKED':'FAIL'});
  }
}
function git(args) {
  const r=spawnSync('git',args,{cwd:dir,encoding:'utf8',env:{PATH:process.env.PATH,HOME:dir,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'}});
  assert.equal(r.status,0,r.stderr); return r.stdout;
}
git(['init','-b','poc-fixture']);
writeFileSync(join(dir,'sample.txt'),'before\n');
git(['add','sample.txt']);
git(['-c','user.name=PoC Fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false','commit','-m','Disposable synthetic fixture']);
const gitHead=git(['rev-parse','HEAD']).trim();
writeFileSync(join(dir,'sample.txt'),'after\n');
const diff=git(['diff','--','sample.txt']);
const r=new Registry();r.providers.set('fake',new FakeProvider());
r.accounts.set('fake-a',{id:'fake-a',providerId:'fake'});r.accounts.set('fake-b',{id:'fake-b',providerId:'fake'});
const role=r.addRole('Developer'),agent=r.addAgent(role);
const seed={agentId:agent.id,taskId:randomUUID(),requirementsHash:hash('fake-requirements-v1'),
  ruleVersionHashes:[hash('fake-rule-v1')],workflowVersion:'fake-workflow-v1',approvedDecisionIds:['fake-approved-1'],gitHead,
  artifacts:{'requirements.txt':'fake-requirements-v1','decisions.txt':'fake-approved-1','worktree.diff':diff},
  modelSettings:{provider:'fake',model:null},testEvidence:['poc/results/tests.json']};
seed.readbackFixture={agentId:seed.agentId,taskId:seed.taskId,approvedDecisionIds:[...seed.approvedDecisionIds],completedSteps:['step-1'],pendingActions:['step-2']};

await test('P02','AC02','Designer added dynamically; active workflow snapshot stays pinned',()=>{
  const v1=r.snapshotWorkflow([role]);const designer=r.addRole('Designer');const v2=r.snapshotWorkflow([role,designer]);
  assert.deepEqual(v1.roleIds,[role]);assert.equal(v2.roleIds.length,2);assert.notEqual(v1.version,v2.version);
  return 'Designer registered; old workflow role list/version unchanged';
});
await test('P03','AC03','Stable agent UUID/history, rebind needs approval and no active lease',()=>{
  assert.throws(()=>r.bind(agent.id,'fake-a'),/DENIED/);r.bind(agent.id,'fake-a',{approved:true});
  r.active.add(agent.id);assert.throws(()=>r.bind(agent.id,'fake-b',{approved:true}),/ACTIVE_LEASE/);r.active.delete(agent.id);
  r.bind(agent.id,'fake-b',{approved:true});assert.equal(r.bindings.length,2);assert.ok(r.bindings[0].endedAt);
  assert.equal(r.bindings[1].agentId,agent.id);assert.equal(r.bindings[1].endedAt,null);
  return 'Two historical bindings, one active; UUID stable';
});
await test('P06','AC06','Fake stream ordered; unsupported nativeResume/usage fail closed; errors explicit',async()=>{
  const p=new FakeProvider();assert.throws(()=>p.require('nativeResume'),/UNSUPPORTED/);assert.throws(()=>p.require('usage'),/UNSUPPORTED/);
  const result=await run(p,{executionId:'fake-stream',accountId:'fake-a'});
  assert.deepEqual(result.events.map(e=>e.type),['started','message','completed']);
  assert.deepEqual(result.events.map(e=>e.sequence),[1,2,3]);
  assert.equal((await run(p,{executionId:'fake-error',mode:'error'})).status,'failed');
  return 'started/message/completed with sequence 1,2,3; error→failed; unsupported rejected';
});
await test('P06C','AC06','Cancel after started yields cancelled without completed',async()=>{
  const c=new AbortController(),events=[];
  for await(const e of new FakeProvider().execute({executionId:'fake-cancel',signal:c.signal})) {events.push(e);if(e.type==='started') c.abort();}
  assert.equal(events.at(-1).code,'CANCELLED');assert.equal(events.some(e=>e.type==='completed'),false);
  return 'Cancellation observed between started and message';
});
await test('P06CID','AC06','cancel(runId) cancels only selected concurrent execution',async()=>{
  const p=new FakeProvider(),a=p.execute({executionId:'fake-cancel-a'}),b=p.execute({executionId:'fake-cancel-b'});
  await a.next();await b.next();assert.equal(p.cancel('fake-cancel-a'),true);assert.equal(p.cancel('unknown'),false);
  const cancelled=await a.next();assert.equal(cancelled.value.code,'CANCELLED');await a.return();
  const events=[];for await(const e of b) events.push(e);
  assert.equal(events.at(-1).type,'completed');assert.equal(p.cancel('fake-cancel-a'),false);
  return 'Selected run cancelled, concurrent peer completed; run state cleaned';
});
await test('P10R','AC10','Retry-after preserves provider value or unknown; malformed value rejected',async()=>{
  for(const value of [3600,0,undefined]) {
    const p={async *execute(){yield {type:'error',code:'RATE_LIMIT',executionId:'fake-retry',sequence:1,timestamp:new Date().toISOString(),retryAfter:value};}};
    const result=await run(p,{executionId:'fake-retry'});
    assert.equal(result.status,'paused_quota');assert.equal(result.retryAfter,value??null);
  }
  assert.throws(()=>auditEvent({type:'error',code:'RATE_LIMIT',executionId:'fake-retry',sequence:1,timestamp:new Date().toISOString(),retryAfter:-1}),/RETRY_AFTER_INVALID/);
  return '3600 and 0 preserved; missing→null, never invented 60; negative rejected';
});
await test('P10','AC10','Rate limit pauses, retains binding and retry-after; quota rebind denied',async()=>{
  const result=await run(new FakeProvider(),{executionId:'fake-quota',accountId:'fake-b',mode:'quota'});
  assert.equal(result.status,'paused_quota');assert.equal(result.retryAfter,60);assert.equal(result.accountId,'fake-b');
  assert.throws(()=>r.bind(agent.id,'fake-a',{approved:true,reason:'quota'}),/DENIED/);
  assert.equal(r.bindings.length,2);return 'paused_quota; retryAfter=60; fake-b retained; no rotation';
});
await test('P10T','AC10','Provider completed after quota cannot override pause',async()=>{
  const p={async *execute(){
    yield {type:'error',code:'RATE_LIMIT',retryAfter:60,executionId:'fake-terminal',sequence:1,timestamp:new Date().toISOString()};
    yield {type:'completed',executionId:'fake-terminal',sequence:2,timestamp:new Date().toISOString()};
  }};
  const result=await run(p,{executionId:'fake-terminal',accountId:'fake-b'});
  assert.equal(result.status,'paused_quota');assert.equal(result.events.length,1);
  return 'Terminal quota error stops consumption; later completed ignored';
});
await test('P07','AC07','Three QA failures pause for owner',()=>{
  let count=0;for(let i=1;i<=3;i++){const x=qaFailure(count);count=x.attempts;assert.equal(x.status,i===3?'paused_owner':'development');}
  return 'development, development, paused_owner';
});
await test('P08','AC08','Merge denied absent or wrong hash approval',()=>{
  assert.throws(()=>mergeGuard(undefined,{actor:'owner',decision:'approve',hash:undefined}),/MERGE_DENIED/);
  assert.throws(()=>mergeGuard(gitHead,null),/MERGE_DENIED/);
  assert.throws(()=>mergeGuard(gitHead,{actor:'owner',hash:'different',decision:'approve'}),/MERGE_DENIED/);
  assert.equal(mergeGuard(gitHead,{actor:'owner',hash:gitHead,decision:'approve'}),true);
  return 'Exact hash guard exercised; no merge executed';
});
await test('P04','AC04','Kill worker after committed effect, fresh worker recovers without duplicate',async()=>{
  writeFileSync(join(dir,'seed.json'),JSON.stringify(seed));
  const child=spawn(process.execPath,[join(here,'worker.mjs'),'start',dir],{stdio:['ignore','pipe','pipe'],env:{PATH:process.env.PATH,HOME:dir}});
  const exit=once(child,'exit');let output='';let stderr='';child.stderr.on('data',b=>stderr+=b);
  try {
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Worker readiness timeout: '+stderr)),10000);
      child.stdout.on('data',b=>{output+=b;if(output.includes('READY_TO_KILL')){clearTimeout(timer);resolve();}});
      child.once('error',e=>{clearTimeout(timer);reject(e);});
      child.once('exit',()=>{if(!output.includes('READY_TO_KILL')){clearTimeout(timer);reject(Error('Early worker exit: '+stderr));}});
    });
    child.kill('SIGKILL');const [code,signal]=await exit;assert.equal(signal,'SIGKILL');assert.equal(code,null);
    const recovered=spawnSync(process.execPath,[join(here,'worker.mjs'),'restore',dir],{encoding:'utf8',timeout:10000,env:{PATH:process.env.PATH,HOME:dir}});
    assert.equal(recovered.status,0,recovered.stderr);const result=JSON.parse(recovered.stdout);
    assert.equal(result.agentId,seed.agentId);assert.equal(result.taskId,seed.taskId);assert.equal(result.inserted,false);
    assert.equal(result.effects.length,2);assert.equal(result.epoch,2);
    writeFileSync(join(dirname(evidence),'recovery-evidence.json'),JSON.stringify({signal,result,gitHead,diff},null,2)+'\n');
    return 'SIGKILL confirmed; new execution epoch=2; pending step-2 reconciled, not inserted twice';
  } finally {if(child.exitCode===null && child.signalCode===null) child.kill('SIGKILL');}
});
await test('P04F','AC04','Stale worker epoch and effect content mismatch rejected transactionally',()=>{
  const db=journal(join(dir,'state.sqlite'));try {
    assert.throws(()=>effect(db,seed.taskId,1,'stale','bad'),/STALE_WORKER/);
    assert.throws(()=>effect(db,seed.taskId,2,'step-2','different'),/EFFECT_MISMATCH/);
    assert.equal(db.prepare('SELECT count(*) AS n FROM effects').get().n,2);
  } finally {db.close();} return 'Stale write and inconsistent replay rejected; effects count remains 2';
});
await test('P05','AC05','Pinned requirements/rules/decisions and structured readback mismatch block',()=>{
  const m=restoreCheckpoint(join(dir,'checkpoint'),seed);
  for(const key of ['agentId','taskId','requirementsHash','ruleVersionHashes','workflowVersion','approvedDecisionIds','gitHead']) {
    assert.throws(()=>restoreCheckpoint(join(dir,'checkpoint'),{...seed,[key]:'wrong'}),/CONTEXT_MISMATCH/);
  }
  const rb=Object.fromEntries(['agentId','taskId','approvedDecisionIds','completedSteps','pendingActions'].map(k=>[k,m[k]]));
  assert.equal(validateReadback(m,rb),true);
  for(const key of Object.keys(rb)) assert.throws(()=>validateReadback(m,{...rb,[key]:'wrong'}),/READBACK_MISMATCH/);
  return 'All pinned context fields and all readback fields checked; mismatches rejected';
});
await test('P04I','AC04','Incomplete writes ignored; corrupt manifest/artifact rejected',()=>{
  const cp=join(dir,'integrity');const m={...seed,executionId:'fake-integrity',lastEventSequence:3,completedSteps:['step-1'],pendingActions:['step-2']};
  saveCheckpoint(cp,m,seed.artifacts);writeFileSync(join(cp,'manifest.json.pending'),'{interrupted');
  assert.equal(restoreCheckpoint(cp,seed).agentId,seed.agentId);
  writeFileSync(join(cp,hash(seed.artifacts['requirements.txt'])),'corrupt');
  assert.throws(()=>restoreCheckpoint(cp,seed),/ARTIFACT_HASH/);
  assert.throws(()=>saveCheckpoint(cp,m,seed.artifacts),/ARTIFACT_HASH/);
  // Fixture deliberately repairs its own marker; saveCheckpoint must not do this silently.
  writeFileSync(join(cp,hash(seed.artifacts['requirements.txt'])),seed.artifacts['requirements.txt']);
  saveCheckpoint(cp,m,seed.artifacts);const envelope=JSON.parse(readFileSync(join(cp,'manifest.json')));envelope.body+=' ';
  writeFileSync(join(cp,'manifest.json'),JSON.stringify(envelope));assert.throws(()=>restoreCheckpoint(cp,seed),/CHECKSUM/);
  return 'Pending write ignored; corrupt artifact/manifest both blocked';
});
await test('P05S','AC05','Incomplete manifest rejected even with valid checksum and empty expected context',()=>{
  assert.throws(()=>validateReadback({},{}),/SCHEMA_VERSION/);
  const cp=join(dir,'invalid-schema');mkdirSync(cp);
  const body=JSON.stringify({schemaVersion:1,artifactHashes:{}});
  writeFileSync(join(cp,'manifest.json'),JSON.stringify({body,checksum:hash(body)}));
  assert.throws(()=>restoreCheckpoint(cp,{}),/MANIFEST_FIELD/);
  return 'Valid checksum cannot bypass required manifest fields';
});
await test('P04A','AC04','Empty artifact map is rejected before replacing existing checkpoint',()=>{
  const cp=join(dir,'checkpoint'),before=readFileSync(join(cp,'manifest.json'),'utf8');
  const valid=restoreCheckpoint(cp,seed);
  assert.throws(()=>saveCheckpoint(cp,valid,{}),/MANIFEST_FIELD:artifactHashes/);
  assert.equal(readFileSync(join(cp,'manifest.json'),'utf8'),before);
  assert.equal(restoreCheckpoint(cp,seed).agentId,seed.agentId);
  return 'Invalid save rejected; previous valid checkpoint remains recoverable';
});
await test('P04G','AC04','Changed Git working tree blocks fresh worker restore',()=>{
  writeFileSync(join(dir,'sample.txt'),'unexpected\n');
  const result=spawnSync(process.execPath,[join(here,'worker.mjs'),'restore',dir],{encoding:'utf8',timeout:10000,env:{PATH:process.env.PATH,HOME:dir}});
  writeFileSync(join(dir,'sample.txt'),'after\n');
  assert.notEqual(result.status,0);assert.match(result.stderr,/GIT_MISMATCH/);
  return 'Altered fixture diff rejected before provider run/effect replay';
});
await test('P11','AC11','Backup allowlist excludes profile marker; restore validates',()=>{
  const cp=join(dir,'checkpoint');writeFileSync(join(cp,'profile-marker.txt'),'SYNTHETIC_PRIVATE_MARKER');
  backup(cp,join(dir,'backup'),seed);const m=restoreCheckpoint(join(dir,'backup'),seed);
  assert.equal(readdirSync(join(dir,'backup')).includes('profile-marker.txt'),false);assert.equal(m.agentId,seed.agentId);
  return 'Only manifest and referenced artifacts exported; marker excluded; restore succeeded';
});
await test('P09P','AC09','Canonical path denies traversal and symlink to other profile',()=>{
  const a=join(dir,'profile-a'),b=join(dir,'profile-b');mkdirSync(a);mkdirSync(b);
  writeFileSync(join(b,'marker'),'FAKE_ONLY');writeFileSync(join(a,'own'),'FAKE_ONLY');symlinkSync(join(b,'marker'),join(a,'link'));
  assert.equal(safePath(a,join(a,'own')),join(a,'own'));
  assert.throws(()=>safePath(a,join(a,'../profile-b/marker')),/PATH_DENIED/);
  assert.throws(()=>safePath(a,join(a,'link')),/PATH_DENIED/);
  return 'Traversal and symlink denied by helper; not a sandbox security claim';
});
await test('P09L','AC09','Audit allowlist discards arbitrary provider payload and synthetic sensitive fields',()=>{
  const e=auditEvent({type:'message',executionId:'fake-event',sequence:1,timestamp:'2026-11-27',text:'SYNTHETIC_PRIVATE',nested:{credential:'SYNTHETIC_PRIVATE'}});
  assert.equal(JSON.stringify(e).includes('SYNTHETIC_PRIVATE'),false);assert.equal('text' in e,false);
  assert.throws(()=>auditEvent({type:'message',executionId:{credential:'SYNTHETIC_PRIVATE'},sequence:1,timestamp:'2026-11-27'}),/EVENT_METADATA/);
  assert.throws(()=>auditEvent({type:'injected'}),/UNKNOWN_EVENT/);return 'Arbitrary message text/nested payload dropped; not a universal secret detector';
});
await test('P09S','AC09','Actual sandbox permits own marker and denies other-profile read',()=>{
  const a=join(dir,'profile-a','own'),b=join(dir,'profile-b','marker');
  assert.equal(readFileSync(b,'utf8'),'FAKE_ONLY'); // same-UID control: distinct directories alone do not isolate
  const policy='(version 1) (allow default) (deny file-read* (literal '+JSON.stringify(b)+'))';
  const allowed=spawnSync('/usr/bin/sandbox-exec',['-p',policy,'/bin/cat',a],{encoding:'utf8',timeout:5000});
  const denied=spawnSync('/usr/bin/sandbox-exec',['-p',policy,'/bin/cat',b],{encoding:'utf8',timeout:5000});
  writeFileSync(join(dirname(evidence),'sandbox-evidence.json'),JSON.stringify({control:'same UID can read other marker without sandbox',policy,allowed:{status:allowed.status,stdout:allowed.stdout,stderr:allowed.stderr},denied:{status:denied.status,stdout:denied.stdout,stderr:denied.stderr}},null,2)+'\n');
  if(allowed.status!==0) throw Error('BLOCKED: sandbox positive control could not execute: '+allowed.stderr.trim());
  assert.equal(allowed.stdout,'FAKE_ONLY');assert.notEqual(denied.status,0);assert.equal(denied.stdout,'');
  return 'OS sandbox enforced marker denial; production provider isolation still unverified';
});

const summary=Object.fromEntries(['PASS','FAIL','BLOCKED'].map(s=>[s,records.filter(x=>x.status===s).length]));
const gate=summary.FAIL?'FAIL':summary.BLOCKED?'BLOCKED':'PASS';
writeFileSync(evidence,JSON.stringify({recordedAt:new Date().toISOString(),environment:{node:process.version,platform:process.platform,arch:process.arch},command:'node poc/test.mjs '+evidence,fixtureRepository:'disposable temporary Git repository; synthetic data only',records,summary,gate},null,2)+'\n');
console.log(JSON.stringify({summary,records:records.map(({id,status,actual})=>({id,status,actual})),evidence},null,2));
process.exitCode=summary.FAIL?1:summary.BLOCKED?2:0;
