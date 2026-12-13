import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const [workspace,output]=process.argv.slice(2);
const load=relative=>import(pathToFileURL(join(workspace,relative)).href);
const {skillFixture}=await load('tests/skill-persistence-helpers.ts');
const {collect}=await load('tests/helpers.ts');
const {createSkillVersion,createSkillCatalog}=await load('packages/agent-core/dist/skills.js');
const {SQLiteExecutionJournal}=await load('packages/database/dist/index.js');
const f=await skillFixture(),repo=f.journal.skills;
let reopened;
try{
 f.enroll();
 const first=f.plan(f.journal.workflows.advance(f.run.runId,0,{eventId:randomUUID(),type:'next'}));
 const oldPin=repo.step(first.executionId),old=f.versions.find(s=>s.name==='analyst');
 const {hash:ignored,...body}=old;void ignored;
 const updated=createSkillVersion({...body,version:2,text:'Synthetic candidate v2 requiring rollback'});
 const catalog2=repo.publishCatalog('team-skills',1,createSkillCatalog([...f.versions,updated]));
 const profile2=repo.publishProfile({id:catalog2.id,version:catalog2.version,hash:catalog2.hash},{roleId:f.roles.analyst,version:2,purpose:'Synthetic candidate profile',skills:[{skillId:updated.id,version:2,hash:updated.hash}]},1);
 function makeStep(profile){
  const run=f.journal.workflows.createRun({runId:randomUUID(),projectId:f.run.projectId,taskId:randomUUID(),agentId:f.run.agentId,workflowId:f.run.workflowId,version:f.run.version,workflowHash:f.run.workflowHash});
  f.journal.workflows.enableControlled(run.runId,0);
  f.journal.memory.put({projectId:run.projectId,agentId:run.agentId,taskId:run.taskId},0,f.journal.memory.latest(f.scope).content);
  const profiles=[...Object.values(f.profiles).filter(p=>p.profile.roleId!==f.roles.analyst),profile];
  repo.enrollRun(run.runId,profiles.map(p=>({roleId:p.profile.roleId,profileVersion:p.profile.version,profileHash:p.hash,skillIds:p.profile.skills.map(s=>s.skillId)})));
  return f.plan(f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'}));
 }
 const second=makeStep(profile2);
 await collect(f.coordinator.execute(second,'Synthetic skill task'));
 assert.equal(repo.execution(second.executionId).selected[0].version,2);
 const candidatePin=repo.execution(second.executionId).hash;
 const rollback=repo.publishProfile({id:f.catalog.id,version:f.catalog.version,hash:f.catalog.hash},{roleId:f.roles.analyst,version:3,purpose:'Approved synthetic regression rollback to reviewed v1',skills:[{skillId:old.id,version:old.version,hash:old.hash}]},2);
 assert.equal(repo.profile(f.roles.analyst,3).catalogVersion,1);
 const third=makeStep(rollback),seen=new Map(),execute=f.fake.execute.bind(f.fake);
 f.fake.execute=async function*(request){seen.set(request.executionId,request.input);yield*execute(request);};
 await collect(f.coordinator.execute(third,'Synthetic skill task'));
 await collect(f.coordinator.execute(first,'Synthetic skill task'));
 assert.equal(repo.execution(third.executionId).selected[0].version,1);
 assert.equal(repo.execution(first.executionId).hash,oldPin.hash);
 assert.equal(repo.execution(second.executionId).hash,candidatePin);
 assert.ok(seen.get(third.executionId).includes(old.text));
 assert.equal(seen.get(third.executionId).includes(updated.text),false);
 const pins=[first,second,third].map(step=>({executionId:step.executionId,pinHash:repo.execution(step.executionId).hash,skillVersion:repo.execution(step.executionId).selected[0].version}));
 assert.deepEqual(pins.map(p=>p.skillVersion),[1,2,1]);
 await f.manager.shutdown();f.journal.close();
 reopened=new SQLiteExecutionJournal(f.directory,{skills:{}});
 assert.deepEqual(pins.map(p=>reopened.skills.execution(p.executionId).hash),pins.map(p=>p.pinHash));
 const approvals=[1,2,3].map(version=>{const p=reopened.skills.profile(f.roles.analyst,version);assert.equal(p.approvalRef,'synthetic-skill-owner');return {profileVersion:version,profileHash:p.hash,catalogVersion:p.catalogVersion,approvalRef:p.approvalRef};});
 writeFileSync(output,JSON.stringify({status:'PASS',scope:'Independent synthetic rollback check, separate from 916 Node tests',workspace,roleId:f.roles.analyst,approvals,pins,actualProviderInputUsedReviewedV1:true,priorPinsUnchanged:true,reopenVerified:true,release:'BLOCKED',native:false,merge:false},null,2)+'\n');
 console.log('PASS: monotonic profile v1→v2→v3 rollback, actual skill input 1→2→1, historical pins and approval provenance preserved after reopen');
}finally{
 reopened?.close();
 try{await f.manager.shutdown();}catch{}
 try{f.journal.close();}catch{}
}
