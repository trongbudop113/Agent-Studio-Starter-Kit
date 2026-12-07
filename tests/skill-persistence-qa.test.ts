import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SQLiteExecutionJournal,type SkillAuthority} from '@agent-studio/database';
import {createSkillCatalog,createSkillVersion,pinSkills} from '@agent-studio/agent-core/skills';
import {skillFixture} from './skill-persistence-helpers.ts';
import {workflowControls,handoffFixture} from './workflow-handoff-helpers.ts';
import {collect} from './helpers.ts';
import {normalizeSkillAdmission} from '@agent-studio/provider-sdk/skill-admission';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');

test('QA-SP01 authorization accessor cannot swap unavailable authority into an approving callback',async()=>{
 let trapReads=0;const proxy=new Proxy({runId:'synthetic-run',pinHash:'a'.repeat(64)},{get(target,key,receiver){trapReads++;return Reflect.get(target,key,receiver);}});assert.throws(()=>normalizeSkillAdmission(proxy));assert.equal(trapReads,0);
 const f=await skillFixture();await f.manager.shutdown();f.journal.close();let reads=0,journal:SQLiteExecutionJournal|undefined;const skills={} as {authorize?:SkillAuthority};Object.defineProperty(skills,'authorize',{enumerable:true,get(){reads++;return reads===1?undefined:()=>({approvalRef:'synthetic-unexpected-authority'});}});
 try{let rejected=false;try{journal=new SQLiteExecutionJournal(f.directory,{skills});}catch(e){assert.match(String(e),/SKILL_OPTIONS_INVALID/);rejected=true;}
  if(!rejected)assert.throws(()=>journal!.skills!.publishCatalog('getter-leak',0,createSkillCatalog([])),/SKILL_AUTHORITY_UNAVAILABLE/);
 }finally{journal?.close();}
});

test('QA-SP02 denied and rejected asynchronous authorization cannot persist changes or leak unhandled rejection',async()=>{
 const f=await skillFixture();await f.manager.shutdown();f.journal.close();const unhandled:unknown[]=[];const handler=(e:unknown)=>unhandled.push(e);process.on('unhandledRejection',handler);
 const authority=(()=>Promise.reject(Error('synthetic-denial'))) as unknown as SkillAuthority;const journal=new SQLiteExecutionJournal(f.directory,{skills:{authorize:authority}});
 try{assert.throws(()=>journal.skills!.publishCatalog('async-denied',0,createSkillCatalog([])),/SKILL_AUTHORITY_REJECTED/);await new Promise(r=>setImmediate(r));assert.deepEqual(unhandled,[]);assert.throws(()=>journal.skills!.catalog('async-denied',1),/NOT_FOUND/);}finally{process.off('unhandledRejection',handler);journal.close();}
});
test('QA-SP03 global skill identity/version cannot equivocate across catalogs and CAS rejects stale publication',async()=>{
 const f=await skillFixture();try{const original=f.versions[0]!,{hash:_,...body}=original;const changed=createSkillVersion({...body,text:'Different synthetic instruction'});assert.throws(()=>f.journal.skills!.publishCatalog('other-catalog',0,createSkillCatalog([changed])),/EQUIVOCATION/);assert.throws(()=>f.journal.skills!.catalog('other-catalog',1),/NOT_FOUND/);assert.throws(()=>f.journal.skills!.publishCatalog(f.catalog.id,0,f.catalog.catalog),/REVISION_CONFLICT/);}finally{await f.manager.shutdown();f.journal.close();}
});
test('QA-SP04 reservation skill insertion fault rolls back workflow step and child context together',async()=>{
 const f=await skillFixture();f.enroll();const run=f.journal.workflows.advance(f.run.runId,0,{eventId:'qa-next',type:'next'}),db=new DatabaseSync(join(f.directory,'execution.sqlite'));
 try{const before=db.prepare('SELECT COUNT(*) AS n FROM memory_contexts').get()?.['n'];db.exec("CREATE TRIGGER qa_skill_reservation_fault BEFORE INSERT ON skill_steps BEGIN SELECT RAISE(ABORT,'QA_SKILL_RESERVATION_FAULT');END");assert.throws(()=>f.plan(run),/QA_SKILL_RESERVATION_FAULT/);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM workflow_steps WHERE run_id=?').get(run.runId)?.['n'],0);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM memory_contexts').get()?.['n'],before);db.exec('DROP TRIGGER qa_skill_reservation_fault');const step=f.plan(run);assert.ok(f.journal.skills!.step(step.executionId));}finally{db.close();await f.manager.shutdown();f.journal.close();}
});
test('QA-SP05 enrollment cannot retrofit a reserved legacy run and missing role selection blocks reservation',async()=>{
 const f=await skillFixture();try{const run=f.journal.workflows.advance(f.run.runId,0,{eventId:'qa-next',type:'next'});const legacy=f.plan(run);assert.equal(legacy.skills,undefined);assert.equal(f.journal.workflows.stepInput(run.runId,'Synthetic skill task',legacy.executionId).includes('skill-instructions'),false);assert.throws(()=>f.enroll(),/ALREADY_STARTED/);}finally{await f.manager.shutdown();f.journal.close();}
 const g=await skillFixture();try{const p=g.profiles.developer!;g.journal.skills!.enrollRun(g.run.runId,[{roleId:p.profile.roleId,profileVersion:p.profile.version,profileHash:p.hash,skillIds:p.profile.skills.map(s=>s.skillId)}]);const run=g.journal.workflows.advance(g.run.runId,0,{eventId:'qa-next',type:'next'});assert.throws(()=>g.plan(run),/ROLE_NOT_ENROLLED/);}finally{await g.manager.shutdown();g.journal.close();}
});
test('QA-SP06 omitted skill envelope and changed live role never reach provider or persist an execution',async()=>{
 const f=await skillFixture();f.enroll();const run=f.journal.workflows.advance(f.run.runId,0,{eventId:'qa-next',type:'next'}),step=f.plan(run);let opens=0;const original=f.fake.execute.bind(f.fake);f.fake.execute=async function*(r){opens++;yield* original(r);};
 try{const source={executionId:step.executionId,taskId:step.taskId,projectId:step.projectId,agentId:step.agentId,input:f.journal.workflows.stepInput(step.runId,'Synthetic skill task'),skills:step.skills!,rulePin:step.rulePin,workflowStep:{executionId:step.executionId,stepHash:step.stepHash},controls:step.controls,trust:step.policy.trust,externalSandboxVerified:step.policy.externalSandboxVerified};await assert.rejects(collect(f.manager.execute(source)),/INPUT|MISMATCH|CONTEXT/);const agent=f.registry.getAgent(step.agentId);f.registry.updateAgent(agent.id,agent.revision,{name:agent.name,roleId:f.roles.tester});await assert.rejects(collect(f.coordinator.execute(step,'Synthetic skill task')),/AUTHORITY_CHANGED|SELECTOR|MISMATCH|RULE_PIN_STALE/);assert.equal(opens,0);assert.equal(f.journal.get(step.executionId),undefined);}finally{await f.manager.shutdown();f.journal.close();}
});
test('QA-SP07 no-op replacement immutability trigger makes schema23 reopen refuse before database mode/bytes change',async()=>{
 const f=await skillFixture();await f.manager.shutdown();f.journal.close();const path=join(f.directory,'execution.sqlite'),db=new DatabaseSync(path);db.exec('DROP TRIGGER execution_skills_no_update; CREATE TRIGGER execution_skills_no_update BEFORE UPDATE ON execution_skills BEGIN SELECT 1;END; PRAGMA journal_mode=DELETE');db.close();const before=readFileSync(path);assert.throws(()=>new SQLiteExecutionJournal(f.directory,{skills:{}}),/SKILL_SCHEMA_CORRUPT/);assert.deepEqual(readFileSync(path),before);
});
test('QA-SP08 default and actual managed schema22 preflight refuse schema23 without altering external state bytes',async()=>{
 const f=await skillFixture();await f.manager.shutdown();f.journal.close();const path=join(f.directory,'execution.sqlite'),db=new DatabaseSync(path);db.exec('PRAGMA journal_mode=DELETE');db.close();const before=readFileSync(path);assert.throws(()=>new SQLiteExecutionJournal(f.directory),/UNSUPPORTED_JOURNAL_SCHEMA/);
 // @ts-expect-error Main-only managed .mjs contract remains schema22 and is tested directly.
 const {inspectManagedState}=await import('../apps/desktop/managed-lifecycle.mjs');assert.throws(()=>inspectManagedState(f.directory,true),/MANAGED_JOURNAL_SCHEMA_UNSUPPORTED/);assert.deepEqual(readFileSync(path),before);
});
test('QA-SP09 direct pin write helpers require admission transaction and global hash corruption fails reads',async()=>{
 const f=await skillFixture();f.enroll();const run=f.journal.workflows.advance(f.run.runId,0,{eventId:'qa-next',type:'next'}),step=f.plan(run),pin=f.journal.skills!.step(step.executionId)!;try{assert.throws(()=>f.journal.skills!.reserve(step,pin),/TRANSACTION_REQUIRED/);assert.throws(()=>f.journal.skills!.record(step.executionId,pin),/TRANSACTION_REQUIRED/);const db=new DatabaseSync(join(f.directory,'execution.sqlite'));try{db.exec('DROP TRIGGER skill_versions_no_update');db.prepare('UPDATE skill_versions SET hash=? WHERE id=? AND version=?').run('f'.repeat(64),f.versions[0]!.id,1);assert.throws(()=>f.journal.skills!.catalog(f.catalog.id,1),/VERSION_CORRUPT/);}finally{db.close();}}finally{await f.manager.shutdown();f.journal.close();}
});
