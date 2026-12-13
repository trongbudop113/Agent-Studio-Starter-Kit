import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';
const [workspace,output]=process.argv.slice(2),load=p=>import(pathToFileURL(join(workspace,p)).href);
const {taskSkillsFixture}=await load('tests/task-skills-helpers.ts'),{collect}=await load('tests/helpers.ts');
const f=await taskSkillsFixture(),checks=[];
try{
 const benchmarkHash=f.journal.evaluations.publish('benchmark',{id:'qa-evidence-scope',version:1,roleId:f.roles.analyst,evaluator:'exact-utf8-v1',cases:[{id:'case',prompt:'Synthetic task-aware request',expected:'FAKE_OUTPUT'}]}),policyHash=f.journal.evaluations.publish('policy',{id:'qa-evidence-level',version:1,minimumEvaluated:1,levels:[{level:1,minimumScoreBps:10000,minimumPassed:1}]});
 const original=f.create();f.enroll(original);const active=f.journal.workflows.advance(original.runId,0,{eventId:randomUUID(),type:'next'}),step=f.plan(active,'analyst');
 f.journal.evaluations.plan(randomUUID(),step.executionId,benchmarkHash,policyHash,'case');await collect(f.coordinator.execute(step,'Synthetic task-aware request'));
 const progress=f.journal.evaluations.progress(f.agents.analyst,f.roles.analyst,benchmarkHash,policyHash,original.projectId),evidenceHash=progress.evidenceHashes[0];assert.equal(progress.passed,1);
 const value={...f.policies.analyst.value,id:'qa-scope-proof-policy',version:1,candidates:f.policies.analyst.value.candidates.map(c=>c.skillId==='analyst-base'?{...c,evaluation:{benchmarkHash,policyHash,evidenceHash}}:c)},key=f.repo.publish(value);
 const valid=f.create();f.repo.enroll(valid.runId,[{policyHash:key,facts:f.facts(valid,'analyst')}]);assert.equal(f.repo.inspect(valid.runId)[0].evaluationEvidence[0].passed,true);checks.push('same Agent/role/project actual evaluated bundle accepted');
 const peer=f.registry.createAgent({name:'Synthetic same-role evidence peer',roleId:f.roles.analyst}),other=f.create();let peerError='';
 try{f.repo.enroll(other.runId,[{policyHash:key,facts:{...f.facts(other,'analyst'),agentId:peer.id}}]);}catch(e){peerError=String(e.message);}
 assert.equal(peerError,'TASK_SKILL_EVIDENCE_SCOPE');assert.equal(f.repo.inspect(other.runId),undefined);checks.push('same-role other Agent cannot borrow evidence; no partial enrollment');
 const foreignProject=randomUUID(),workflow=f.journal.workflows.publish({id:'qa-foreign-evidence-workflow',projectId:foreignProject,version:1,approvalRef:'synthetic-project-workflow',graph:f.workflow.graph},0),foreignKey=f.repo.publish({...value,id:'qa-foreign-evidence-policy',projectId:foreignProject});
 const foreign=f.journal.workflows.createRun({runId:randomUUID(),projectId:foreignProject,taskId:randomUUID(),agentId:f.agents.developer,workflowId:workflow.id,version:workflow.version,workflowHash:workflow.hash});f.journal.workflows.enableControlled(foreign.runId,0);
 f.journal.memory.put({projectId:foreignProject,agentId:foreign.agentId,taskId:foreign.taskId},0,{...f.contextVersion.content,workflowVersion:workflow.id});
 let projectError='';try{f.repo.enroll(foreign.runId,[{policyHash:foreignKey,facts:f.facts(foreign,'analyst')}]);}catch(e){projectError=String(e.message);}
 assert.equal(projectError,'TASK_SKILL_EVIDENCE_SCOPE');assert.equal(f.repo.inspect(foreign.runId),undefined);checks.push('same Agent in another project cannot borrow project-scoped evidence; no partial enrollment');
 const result={status:'PASS',scope:'Independent synthetic evaluation provenance; no general capability score, no native provider',checks,peerError,projectError,release:'BLOCKED',native:false,merge:false};writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}catch(error){writeFileSync(output,JSON.stringify({status:'FAIL',checks,error:String(error),stack:error.stack},null,2)+'\n');throw error;}finally{await f.manager.shutdown();f.journal.close();}
