import assert from 'node:assert/strict';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';import {DatabaseSync} from 'node:sqlite';
const [workspace,output]=process.argv.slice(2),load=p=>import(pathToFileURL(join(workspace,p)).href);
const {taskSkillsFixture}=await load('tests/task-skills-helpers.ts');
const {createSkillVersion,createSkillCatalog}=await load('packages/agent-core/dist/skills.js');
const {contentHash}=await load('packages/agent-core/dist/task-skills.js');
const checks=[];
{
 const f=await taskSkillsFixture();let raw;
 try{
  const skills=Array.from({length:32},(_,i)=>createSkillVersion({id:'qa-bound-'+i,version:1,name:'Bound '+i,kind:'instruction',sourceRef:'synthetic-approved',roleIds:[f.roles.analyst],text:'x'}));
  const catalog=f.journal.skills.publishCatalog('qa-bound-catalog',0,createSkillCatalog(skills));
  const profile=f.journal.skills.publishProfile({id:catalog.id,version:catalog.version,hash:catalog.hash},{roleId:f.roles.analyst,version:3,purpose:'Bounded selector',skills:skills.map(s=>({skillId:s.id,version:s.version,hash:s.hash}))},2);
  const tags=Array.from({length:32},(_,i)=>'tag-'+String(i).padStart(2,'0')+'-'+'x'.repeat(121));
  assert.equal(tags[0].length,128);
  const policy={...f.policies.analyst.value,id:'qa-oversize-policy',version:1,catalogId:catalog.id,catalogVersion:catalog.version,catalogHash:catalog.hash,catalogContentHash:catalog.catalog.hash,profileVersion:3,profileHash:profile.hash,profileContentHash:profile.profile.hash,candidates:skills.map(s=>({skillId:s.id,taskTags:tags,stackTags:tags,priority:1,mandatory:false,requires:[],evaluation:null}))};
  let published=false,publishError=null,enrollError=null;
  try{const key=f.repo.publish(policy);published=true;const run=f.create();try{f.repo.enroll(run.runId,[{policyHash:key,facts:f.facts(run,'analyst')}]);}catch(e){enrollError=String(e.message);}}catch(e){publishError=String(e.message);}
  raw=new DatabaseSync(join(f.directory,'execution.sqlite'));
  const count=Number(raw.prepare('SELECT COUNT(*) n FROM task_skill_policies WHERE id=?').get(policy.id).n);
  checks.push({id:'policy-size-before-persistence',policyBytes:Buffer.byteLength(JSON.stringify(policy)),published,publishError,enrollError,storedRows:count,status:!published&&count===0?'PASS':'FAIL'});
 }finally{raw?.close();await f.manager.shutdown();f.journal.close();}
}
{
 const f=await taskSkillsFixture();let raw;
 try{
  const run=f.create(),initial=f.facts(run,'designer'),text='\u0001'.repeat(16384);
  const facts={...initial,sources:initial.sources.map(s=>{if(s.kind==='requirements')return s;const value=f.sources.get(s.ref);f.sources.set(s.ref,{...value,text});return {...s,sha256:contentHash(text)};})};
  let enrolled=false,enrollError=null,inspectError=null;
  try{f.repo.enroll(run.runId,[{policyHash:f.policies.designer.hash,facts}]);enrolled=true;try{f.repo.inspect(run.runId);}catch(e){inspectError=String(e.message);}}catch(e){enrollError=String(e.message);}
  raw=new DatabaseSync(join(f.directory,'execution.sqlite'));
  const count=Number(raw.prepare('SELECT COUNT(*) n FROM task_skill_runs WHERE run_id=?').get(run.runId).n);
  const skillCount=Number(raw.prepare('SELECT COUNT(*) n FROM skill_runs WHERE run_id=?').get(run.runId).n);
  checks.push({id:'escaped-source-row-before-persistence',sourceBytes:3*Buffer.byteLength(text),enrolled,enrollError,inspectError,storedRuns:count,storedSkillRuns:skillCount,status:!enrolled&&count===0&&skillCount===0?'PASS':'FAIL'});
 }finally{raw?.close();await f.manager.shutdown();f.journal.close();}
}
const result={status:checks.every(c=>c.status==='PASS')?'PASS':'FAIL',scope:'Independent synthetic bounded-persistence preflight; no runtime provider or network',checks};
writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));process.exitCode=result.status==='PASS'?0:1;
