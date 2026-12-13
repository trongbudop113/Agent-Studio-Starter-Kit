import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {chmodSync} from 'node:fs';
import {collect} from './helpers.ts';
import {evaluationFixture} from './evaluation-helpers.ts';
import {officeFixture} from './office-helpers.ts';
import {soloFixture} from './solo-helpers.ts';
import {workflowControls} from './workflow-handoff-helpers.ts';
import {StudioAgentProgressService} from '@agent-studio/studio/agent-progress-service';
import {createSoloWorkflowHost} from '@agent-studio/studio/solo-workflow-host';
import {normalizeProgress} from '@agent-studio/studio/agent-progress';
import {openSoloDesktopState} from '@agent-studio/studio/solo-service';
import {createSkillCatalog} from '@agent-studio/agent-core/skills';

const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const config=(f:Pick<Awaited<ReturnType<typeof soloFixture>>,'evidence'>)=>({request:'Synthetic solo task',controls:workflowControls,policy:{trust:'trusted-fixture' as const,externalSandboxVerified:false},evidence:f.evidence});

test('QA-AP01 project filter excludes foreign corrupted evaluation attempts before decoding',async()=>{
 const f=await evaluationFixture();f.plan();await collect(f.coordinator.execute(f.step,'Synthetic skill task'));
 const db=new DatabaseSync(join(f.directory,'execution.sqlite'));
 try{
  assert.equal(f.repo.history(f.run.projectId,f.agents.analyst).attempts.length,1);
  db.exec('DROP TRIGGER steps_no_update;DROP TRIGGER evaluation_attempts_no_update');
  db.prepare('UPDATE workflow_steps SET project_id=? WHERE execution_id=?').run('foreign-project',f.step.executionId);
  db.prepare('UPDATE evaluation_attempts SET body_json=? WHERE execution_id=?').run('{invalid-json',f.step.executionId);
  assert.deepEqual(f.repo.history(f.run.projectId,f.agents.analyst),{scope:'project',attempts:[],tracks:[]});
  assert.throws(()=>f.repo.history('foreign-project',f.agents.analyst));
 }finally{db.close();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP02 history rejects coherently rehashed false result instead of publishing a measured level',async()=>{
 const f=await evaluationFixture();f.plan();await collect(f.coordinator.execute(f.step,'Synthetic skill task'));
 const db=new DatabaseSync(join(f.directory,'execution.sqlite'));
 try{
  db.exec('DROP TRIGGER evaluation_results_no_update');
  const row=db.prepare('SELECT attempt_id,body_json FROM evaluation_results').get()!;
  const body=JSON.parse(String(row['body_json']));body.passed=false;
  db.prepare('UPDATE evaluation_results SET body_json=?,hash=? WHERE attempt_id=?').run(JSON.stringify(body),hash(body),String(row['attempt_id']));
  assert.throws(()=>f.repo.history(f.run.projectId,f.agents.analyst),/EVALUATION_.*CORRUPT/);
 }finally{db.close();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP03 skill history excludes foreign corruption and rejects current-project pin mismatch',async()=>{
 const f=await soloFixture(),solo=f.create(),step=f.plan(solo.runId);await collect(f.coordinator.execute(step,'Synthetic solo task'));
 const db=new DatabaseSync(join(f.directory,'execution.sqlite'));
 try{
  assert.equal(f.journal.skills!.agentSummary(solo.projectId,solo.agentId).history.length,1);
  db.exec('DROP TRIGGER execution_skills_no_update');
  const trigger=db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND tbl_name='execution_skills' AND sql LIKE '%BEFORE UPDATE%'").all();
  for(const t of trigger)db.exec('DROP TRIGGER '+String(t['name']));
  db.prepare('UPDATE execution_skills SET body_json=? WHERE execution_id=?').run('{bad-json',step.executionId);
  assert.equal(f.journal.skills!.agentSummary('foreign-project',solo.agentId).history.length,0);
  assert.throws(()=>f.journal.skills!.agentSummary(solo.projectId,solo.agentId));
 }finally{db.close();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP04 approved operation plan is revoked by project authority change before commit',async()=>{
 const f=await officeFixture(),solo=f.create();let opened=0;const original=f.fake.execute.bind(f.fake);
 f.fake.execute=async function*(request){opened++;yield*original(request);};
 const host=createSoloWorkflowHost(f.journal,f.coordinator,()=>config(f));
 try{
  const service=new StudioAgentProgressService(f.journal,solo.projectId,f.projectHost,host);
  const plan=service.prepare({requestId:randomUUID(),runId:solo.runId,revision:0,action:'execute'})!;
  chmodSync(f.path,0o777);
  await assert.rejects(plan.commit());
  assert.equal(opened,0);assert.equal(f.journal.workflows.get(solo.runId).revision,0);
 }finally{chmodSync(f.path,0o700);await host.shutdown();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP05 background finish failure remains reconcilable and cannot restart completed execution',async()=>{
 const f=await soloFixture(),solo=f.create();const finish=f.coordinator.finish.bind(f.coordinator);
 f.coordinator.finish=()=>{throw Error('SYNTHETIC_FINISH_FAULT');};
 const host=createSoloWorkflowHost(f.journal,f.coordinator,()=>config(f));
 try{
  await host.prepare({requestId:randomUUID(),runId:solo.runId,revision:0,action:'execute'}).commit(()=>true);await host.idle();
  assert.equal(host.failure(solo.runId),'SOLO_EXECUTION_NEEDS_RECONCILIATION');
  const state=f.journal.workflows.inspectTask(solo.projectId,solo.runId)!;
  assert.equal(state.steps[0]!.executionState,'completed');assert.equal(state.steps[0]!.finished,false);
  assert.equal(host.available(solo.runId,'execute'),false);assert.equal(host.available(solo.runId,'handoff'),false);
 }finally{f.coordinator.finish=finish;await host.shutdown();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP06 progress DTO never accepts measured level without evaluated evidence',async()=>{
 const f=await officeFixture();
 try{
  const data=new StudioAgentProgressService(f.journal,f.run.projectId,f.projectHost).read({requestId:'read-progress',agentId:f.agents.analyst}).data;
  const track={agentId:f.agents.analyst,roleId:f.roles.analyst,benchmarkHash:'a'.repeat(64),policyHash:'b'.repeat(64),evaluated:0,passed:0,total:1,scoreBps:0,level:1,status:'measured',evidenceHashes:[]};
  assert.throws(()=>normalizeProgress({...data,evaluation:{scope:'project',attempts:[],tracks:[track]}},f.run.projectId,f.agents.analyst));
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('QA-AP07 shutdown fences a pending first event and forbids late journal success without claiming provider cleanup',async()=>{
 const f=await soloFixture(),solo=f.create();const original=f.fake.execute.bind(f.fake);
 let entered:()=>void=()=>{},release:()=>void=()=>{};
 const started=new Promise<void>(resolve=>entered=resolve),gate=new Promise<void>(resolve=>release=resolve);
 f.fake.execute=async function*(request){entered();await gate;yield*original(request);};
 const host=createSoloWorkflowHost(f.journal,f.coordinator,()=>config(f));
 const pending=host.prepare({requestId:randomUUID(),runId:solo.runId,revision:0,action:'execute'}).commit(()=>true).catch(()=>{});
 try{
  await started;
  await host.shutdown();await pending;
  const before=f.journal.workflows.inspectTask(solo.projectId,solo.runId)!;
  assert.equal(before.steps[0]!.executionState,'cancelled','shutdown must cancel the admitted execution before returning');
  assert.equal(before.steps[0]!.cleanupConfirmed,false,'bounded local shutdown must not pretend an uncooperative provider was confirmed idle');
  const execution=f.journal.get(before.steps[0]!.executionId)!;
  release();await new Promise(resolve=>setImmediate(resolve));await host.idle();
  assert.equal(f.journal.get(execution.executionId)!.lastSequence,execution.lastSequence,'late provider output must not append to fenced execution');
  assert.notEqual(f.journal.workflows.get(solo.runId).state.nodeId,'solo-output-complete','shutdown must cancel pending launch rather than let it finish successfully');
 }finally{release();await pending.catch(()=>{});await host.shutdown();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP08 asynchronous provider preparation cannot bypass revoked project authority',async()=>{
 const f=await officeFixture(),solo=f.create();let opened=0,entered:()=>void=()=>{},release:()=>void=()=>{};
 const started=new Promise<void>(resolve=>entered=resolve),gate=new Promise<void>(resolve=>release=resolve);
 const requireProvider=f.providers.require.bind(f.providers),execute=f.fake.execute.bind(f.fake);
 f.providers.require=async function(...args){entered();await gate;return requireProvider(...args);};
 f.fake.execute=async function*(request){opened++;yield*execute(request);};
 const host=createSoloWorkflowHost(f.journal,f.coordinator,()=>config(f));
 try{
  const service=new StudioAgentProgressService(f.journal,solo.projectId,f.projectHost,host);
  const plan=service.prepare({requestId:randomUUID(),runId:solo.runId,revision:0,action:'execute'})!;
  const pending=plan.commit().catch(()=>{});await started;chmodSync(f.path,0o777);release();await pending;await host.idle();
  assert.equal(opened,0,'revoked main-owned root must be revalidated after asynchronous capability preparation before provider launch');
 }finally{release();chmodSync(f.path,0o700);await host.shutdown();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP09 absent runtime host exposes every operation unavailable and performs no provider work',async()=>{
 const f=await officeFixture(),solo=f.create();let opened=0;const execute=f.fake.execute.bind(f.fake);
 f.fake.execute=async function*(request){opened++;yield*execute(request);};
 try{
  const service=new StudioAgentProgressService(f.journal,solo.projectId,f.projectHost);
  const data=service.read({requestId:'read',agentId:solo.agentId}).data;
  const operations=data.operations as {runId:string;actions:{action:string;available:boolean}[]}[];
  const run=operations.find(r=>r.runId===solo.runId)!;assert.equal(run.actions.length,4);assert.ok(run.actions.every(a=>a.available===false));
  for(const action of ['execute','cancel','recover','handoff'])assert.equal(service.prepare({requestId:randomUUID(),runId:solo.runId,revision:0,action}),undefined);
  assert.equal(opened,0);assert.equal(f.journal.workflows.get(solo.runId).revision,0);
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('QA-AP10 operation configuration drift and consumed confirmation cannot launch a different request',async()=>{
 const f=await officeFixture(),solo=f.create();let current=config(f),opened=0;const execute=f.fake.execute.bind(f.fake);
 f.fake.execute=async function*(request){opened++;yield*execute(request);};
 const host=createSoloWorkflowHost(f.journal,f.coordinator,()=>current);
 try{
  const service=new StudioAgentProgressService(f.journal,solo.projectId,f.projectHost,host);
  const plan=service.prepare({requestId:randomUUID(),runId:solo.runId,revision:0,action:'execute'})!;
  current={...current,request:'Different request after native review'};
  await assert.rejects(plan.commit(),/SOLO_OPERATION_STALE/);
  await assert.rejects(plan.commit(),/SOLO_OPERATION_CONSUMED/);
  assert.equal(opened,0);assert.equal(f.journal.workflows.get(solo.runId).revision,0);
 }finally{await host.shutdown();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP11 read post-authority fence rejects project permission revocation during progress projection',async()=>{
 const f=await officeFixture(),summary=f.journal.skills!.agentSummary.bind(f.journal.skills!);
 f.journal.skills!.agentSummary=(...args)=>{const value=summary(...args);chmodSync(f.path,0o777);return value;};
 try{
  const service=new StudioAgentProgressService(f.journal,f.run.projectId,f.projectHost);
  assert.throws(()=>service.read({requestId:'read',agentId:f.agents.analyst}));
 }finally{chmodSync(f.path,0o700);await f.manager.shutdown();f.journal.close();}
});

test('QA-AP12 shutdown aborts asynchronous capability preparation before any late admission',async()=>{
 const f=await soloFixture(),solo=f.create();let opened=0,entered:()=>void=()=>{},release:()=>void=()=>{};
 const started=new Promise<void>(resolve=>entered=resolve),gate=new Promise<void>(resolve=>release=resolve);
 const requireProvider=f.providers.require.bind(f.providers),execute=f.fake.execute.bind(f.fake);
 f.providers.require=async function(...args){entered();await gate;return requireProvider(...args);};
 f.fake.execute=async function*(request){opened++;yield*execute(request);};
 const host=createSoloWorkflowHost(f.journal,f.coordinator,()=>config(f));
 const pending=host.prepare({requestId:randomUUID(),runId:solo.runId,revision:0,action:'execute'}).commit(()=>true).catch(()=>{});
 try{
  await started;await host.shutdown();await pending;
  const before=f.journal.workflows.inspectTask(solo.projectId,solo.runId)!;
  assert.equal(before.steps[0]!.admitted,false);assert.equal(before.steps[0]!.executionState,null);
  release();await new Promise(resolve=>setImmediate(resolve));await host.idle();
  assert.equal(opened,0);assert.equal(f.journal.workflows.inspectTask(solo.projectId,solo.runId)!.steps[0]!.admitted,false);
  assert.equal(host.available(solo.runId,'execute'),false);
 }finally{release();await pending;await host.shutdown();await f.manager.shutdown();f.journal.close();}
});

test('QA-AP13 Agent operation filtering happens before the project-wide 100 run cap',async()=>{
 const f=await officeFixture();
 try{
  const others=Array.from({length:100},()=>f.create());
  const latest=others.map(r=>r.runId).sort().at(-1)!;
  const choice=f.service.catalog().find(c=>c.agentId===f.agents.tester)!;
  let requestId='',targetId='';
  for(let n=0;n<100000;n++){
   requestId='qa-ap13-target-'+n;targetId='ui-solo-'+hash({projectId:f.run.projectId,requestId});
   if(targetId>latest)break;
  }
  assert.ok(targetId>latest);
  const target=f.service.prepare({...f.request,requestId,choiceId:choice.choiceId,agentId:choice.agentId,roleId:choice.roleId}).commit();
  assert.equal(f.journal.workflows.listRuns(f.run.projectId,100).some(r=>r.runId===target.runId),false,'fixture must reproduce the old filter-after-limit omission');
  const data=new StudioAgentProgressService(f.journal,f.run.projectId,f.projectHost).read({requestId:'read',agentId:choice.agentId}).data;
  assert.deepEqual((data.operations as {runId:string}[]).map(r=>r.runId),[target.runId]);
  f.create();
  assert.throws(()=>new StudioAgentProgressService(f.journal,f.run.projectId,f.projectHost).read({requestId:'read-limit',agentId:f.agents.analyst}),/SOLO_AGENT_RUN_LIMIT/);
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('QA-AP14 desktop operation authorities are default-denied and narrow to handoff plus enrollment',async()=>{
 const f=await soloFixture(),source=f.create(),step=f.plan(source.runId);
 await collect(f.coordinator.execute(step,'Synthetic solo task'));f.finish(step);const transfer=f.transfer(source.runId);
 await f.manager.shutdown();f.journal.close();
 const denied=openSoloDesktopState(f.directory,{mode:'development',packaged:false});
 try{
  assert.throws(()=>denied.journal.solo!.handoff(transfer),/SOLO_FIELDS|SOLO_ID|AUTHORITY/);
  assert.equal(denied.journal.workflows.getProjectRun(f.run.projectId,transfer.target.runId),undefined);
 }finally{denied.journal.close();}
 const kinds:string[]=[];
 const state=openSoloDesktopState(f.directory,{mode:'development',packaged:false},{solo:plan=>{kinds.push('solo:'+plan.kind);return {approvalRef:'synthetic-operation-owner'};},skills:plan=>{kinds.push('skills:'+plan.kind);return {approvalRef:'synthetic-operation-owner'};}});
 try{
  const roles=f.roles;
  assert.throws(()=>state.journal.solo!.publish({roleId:roles.analyst,version:2,purpose:'analysis',permissions:{write:'deny',commands:'deny',network:'deny',merge:'deny'}}),/SOLO_FIELDS|SOLO_ID|AUTHORITY/);
  assert.throws(()=>state.journal.skills!.publishCatalog('denied-new-catalog',0,createSkillCatalog(f.versions)),/SKILL_.*|AUTHORITY/);
  const profile=state.journal.skills!.profile(roles.analyst,1);
  assert.throws(()=>state.journal.skills!.publishProfile({id:profile.catalogId,version:profile.catalogVersion,hash:profile.catalogHash},{roleId:roles.analyst,version:2,purpose:profile.profile.purpose,skills:profile.profile.skills},1),/SKILL_.*|AUTHORITY/);
  assert.deepEqual(kinds,[],'profile and catalog publication must not reach injected operation authority');
  const target=state.journal.solo!.handoff(transfer);
  assert.equal(target.runId,transfer.target.runId);assert.equal(target.revision,0);
  assert.deepEqual(kinds,['solo:handoff','skills:enroll']);
  assert.equal(state.journal.workflows.inspectTask(target.projectId,target.runId)!.stepTotal,0);
  assert.equal(state.journal.solo!.handoff(transfer).runId,target.runId);
  assert.deepEqual(kinds,['solo:handoff','skills:enroll'],'durable retry must not consume new grants or dispatch');
 }finally{state.journal.close();}
});
