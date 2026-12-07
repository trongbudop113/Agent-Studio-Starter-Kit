import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSkillVersion,verifySkillVersion,createSkillCatalog,createRoleSkillProfile,pinSkills,verifySkillPin,type SkillVersion,type SkillContext} from '@agent-studio/agent-core/skills';
const taskHash=createHash('sha256').update('synthetic task').digest('hex');
const context:SkillContext={projectId:'project-a',runId:'run-a',taskId:'task-a',taskHash,agentId:'agent-a',roleId:'designer-dynamic'};
const input=(id='plan',version=1,text='Synthetic instruction only')=>({id,version,name:'Synthetic skill',kind:'instruction',sourceRef:'synthetic-source',roleIds:['designer-dynamic'],text});
const ref=(s:SkillVersion)=>({skillId:s.id,version:s.version,hash:s.hash});
function fixture(){const old=createSkillVersion(input('plan')),next=createSkillVersion(input('plan',2)),other=createSkillVersion(input('review'));const catalog=createSkillCatalog([other,next,old]);const profile=createRoleSkillProfile({roleId:context.roleId,version:1,purpose:'Synthetic role profile',skills:[ref(old),ref(other)]},catalog);const pin=pinSkills(catalog,profile,context,['review','plan']);return {old,next,other,catalog,profile,pin};}
test('QA-SF01 Proxy get traps cannot substitute invalid data after record validation',()=>{
 let reads=0;const value=new Proxy(input(),{get(target,key,receiver){if(key==='id')return ++reads===1?'plan':'../invalid';return Reflect.get(target,key,receiver);}});
 assert.throws(()=>createSkillVersion(value),/SKILL_/);assert.equal(reads,0);
 let arrayReads=0;const roles=new Proxy(['designer-dynamic'],{get(target,key,receiver){arrayReads++;return Reflect.get(target,key,receiver);}});assert.throws(()=>createSkillVersion({...input(),roleIds:roles}),/SKILL_/);assert.equal(arrayReads,0);
});
test('QA-SF02 accessors symbols prototype pollution and sparse/exotic arrays fail without getter execution',()=>{
 let reads=0;const value={...input()};Object.defineProperty(value,'id',{get(){reads++;return 'plan';},enumerable:true});assert.throws(()=>createSkillVersion(value),/SKILL_/);assert.equal(reads,0);
 assert.throws(()=>createSkillVersion({...input(),[Symbol('synthetic')]:true}),/SKILL_/);assert.throws(()=>createSkillVersion(Object.assign(Object.create({synthetic:true}),input())),/SKILL_/);
 const sparse=new Array(1);assert.throws(()=>createSkillVersion({...input(),roleIds:sparse}),/SKILL_/);const roles=['designer-dynamic'];Object.defineProperty(roles,'extra',{value:1});assert.throws(()=>createSkillVersion({...input(),roleIds:roles}),/SKILL_/);
});
test('QA-SF03 historical pin retains exact old version and is independent of newer catalog/profile',()=>{
 const f=fixture();const newerProfile=createRoleSkillProfile({roleId:context.roleId,version:2,purpose:'Changed profile',skills:[ref(f.next)]},createSkillCatalog([f.next]));const newer=pinSkills(createSkillCatalog([f.next]),newerProfile,context,['plan']);assert.notEqual(newer.hash,f.pin.hash);const restored=verifySkillPin(JSON.parse(JSON.stringify(f.pin)),f.pin.hash,context);assert.equal(restored.selected.find(s=>s.skillId==='plan')?.version,1);
});
test('QA-SF04 exact role/version/hash applicability rejects foreign role and ambiguous or floating references',()=>{
 const f=fixture();assert.throws(()=>createRoleSkillProfile({roleId:'foreign-role',version:1,purpose:'Synthetic',skills:[ref(f.old)]},f.catalog),/NOT_ALLOWED/);
 assert.throws(()=>createRoleSkillProfile({roleId:context.roleId,version:1,purpose:'Synthetic',skills:[ref(f.old),ref(f.next)]},f.catalog),/AMBIGUOUS/);
 assert.throws(()=>createRoleSkillProfile({roleId:context.roleId,version:1,purpose:'Synthetic',skills:[{...ref(f.old),hash:'f'.repeat(64)}]},f.catalog),/NOT_ALLOWED/);
 assert.throws(()=>pinSkills(f.catalog,f.profile,{...context,roleId:'foreign-role'},['plan']),/ROLE_MISMATCH/);
});
test('QA-SF05 explicit selection is deterministic, empty remains empty and extra/duplicate IDs never silently drop',()=>{
 const f=fixture();assert.equal(pinSkills(f.catalog,f.profile,context,['plan','review']).hash,f.pin.hash);assert.deepEqual(pinSkills(f.catalog,f.profile,context,[]).selected,[]);
 assert.throws(()=>pinSkills(f.catalog,f.profile,context,['not-allowed']),/NOT_ALLOWED/);assert.throws(()=>pinSkills(f.catalog,f.profile,context,['plan','plan']),/DUPLICATE/);
});
test('QA-SF06 every expected context field and selected ref is bound against rehashed substitutions',()=>{
 const f=fixture();for(const key of ['projectId','runId','taskId','agentId','roleId'] as const)assert.throws(()=>verifySkillPin(f.pin,f.pin.hash,{...context,[key]:'foreign'}),/MISMATCH/);assert.throws(()=>verifySkillPin(f.pin,f.pin.hash,{...context,taskHash:'f'.repeat(64)}),/MISMATCH/);
 const bad=JSON.parse(JSON.stringify(f.pin));bad.selected[0].version=99;const {hash:_,...body}=bad;bad.hash=createHash('sha256').update(JSON.stringify(body)).digest('hex');assert.throws(()=>verifySkillPin(bad,bad.hash,context),/MISMATCH/);
});
test('QA-SF07 UTF8 budget boundary permits exactly64KiB instructions and rejects overflow/catalog limit',()=>{
 const skills=Array.from({length:5},(_,i)=>createSkillVersion(input('skill-'+i,1,'é'.repeat(8192))));const catalog=createSkillCatalog(skills),profile=createRoleSkillProfile({roleId:context.roleId,version:1,purpose:'Synthetic',skills:skills.map(ref)},catalog);assert.equal(pinSkills(catalog,profile,context,skills.slice(0,4).map(s=>s.id)).selected.length,4);assert.throws(()=>pinSkills(catalog,profile,context,skills.map(s=>s.id)),/INSTRUCTION_BUDGET/);
 assert.throws(()=>createSkillVersion(input('too-large',1,'é'.repeat(8193))),/TEXT_INVALID/);assert.throws(()=>createSkillCatalog(Array.from({length:12},(_,i)=>createSkillVersion(input('catalog-'+i,1,'x'.repeat(16384))))),/CATALOG_LIMIT/);
});
test('QA-SF08 source mutation cannot alter frozen catalog/profile/pin and no authority/account/provider fields admitted',()=>{
 const source=input();const skill=createSkillVersion(source);source.text='mutated';source.roleIds[0]='foreign';assert.equal(skill.text,'Synthetic instruction only');assert.deepEqual(skill.roleIds,['designer-dynamic']);assert.ok(Object.isFrozen(skill.roleIds));assert.throws(()=>createSkillVersion({...input(),providerId:'synthetic-provider'}),/FIELDS/);assert.throws(()=>createSkillVersion({...input(),kind:'tool'}),/VERSION_INVALID/);
 const f=fixture();assert.ok(Object.isFrozen(f.pin)&&Object.isFrozen(f.pin.catalog.skills)&&Object.isFrozen(f.pin.profile.skills)&&Object.isFrozen(f.pin.selected));assert.throws(()=>verifySkillVersion({...f.old,text:'changed'}),/HASH_MISMATCH/);
});
