import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuleVersion,resolveRules,verifyRuleVersion,verifyEffectivePin} from '@agent-studio/rule-engine';
import type {RuleInput,RuleScope} from '@agent-studio/rule-engine';
const context={projectId:'project-a',roleId:'developer',workflowId:'workflow-v1',taskId:'task-a'};
const rule=(id:string,key:string,value:string,scope:RuleScope={type:'global'},mandatory=false,kind:'instruction'|'permission'='instruction')=>createRuleVersion({id,version:1,scope,kind,key,value,mandatory,approvalRef:'owner-approved'});

test('effective rules select all five scopes and exclude other project/role/workflow/task',()=>{
 const versions=[rule('g','global','Global'),...(['project','role','workflow','task'] as const).flatMap(type=>[rule(type,type,'Selected',{type,id:type==='project'?context.projectId:type==='role'?context.roleId:type==='workflow'?context.workflowId:context.taskId}),rule(type+'-other',type+'-other','Excluded',{type,id:'other'})])];
 const effective=resolveRules(versions,context);assert.equal(effective.versions.length,5);assert.equal(Object.values(effective.instructions).includes('Excluded'),false);assert.deepEqual(effective.ruleVersionHashes,effective.versions.map(r=>r.hash));verifyEffectivePin(effective,effective.hash);
});

test('mandatory permission cannot be weakened by a more specific rule in either input order',()=>{
 const deny=rule('global-deny','network','deny',{type:'global'},true,'permission'),allow=rule('task-allow','network','allow',{type:'task',id:context.taskId},false,'permission');
 for(const input of [[deny,allow],[allow,deny]])assert.throws(()=>resolveRules(input,context),/MANDATORY_RULE_CONFLICT/);
});

test('ordinary instruction conflict blocks while identical declarations retain version provenance',()=>{
 const a=rule('a','language','Vietnamese'),b=rule('b','language','English',{type:'role',id:context.roleId});
 assert.throws(()=>resolveRules([a,b],context),/RULE_CONFLICT/);assert.throws(()=>resolveRules([b,a],context),/RULE_CONFLICT/);
 const same=rule('c','language','Vietnamese',{type:'task',id:context.taskId},true);const result=resolveRules([same,a],context);assert.equal(result.instructions['language'],'Vietnamese');assert.equal(result.versions.length,2);
});

test('version and effective pin freeze nested caller data; new version leaves prior run unchanged',()=>{
 const input={id:'r',version:1,scope:{type:'project' as const,id:context.projectId},kind:'instruction' as const,key:'style',value:'Approved text',mandatory:false,approvalRef:'owner-approved'};
 const version=createRuleVersion(input),effective=resolveRules([version],context),pin=effective.hash;input.scope.id='other';input.value='Changed';context.taskId='temporary-task';
 try{assert.equal(version.scope.type==='project'&&version.scope.id,'project-a');assert.equal(version.value,'Approved text');assert.equal(Reflect.set(effective.permissions,'network','allow'),false);assert.equal(Object.isFrozen(effective.versions),true);verifyEffectivePin(effective,pin);const v2=createRuleVersion({...input,scope:{type:'project',id:'project-a'},version:2});assert.notEqual(v2.hash,version.hash);assert.equal(effective.hash,pin);}finally{context.taskId='task-a';}
});

test('unknown permissions and merge allow are invalid; undeclared permissions default deny',()=>{
 assert.deepEqual(resolveRules([],context).permissions,{network:'deny',write:'deny',commands:'deny',merge:'deny'});
 assert.throws(()=>rule('bad','merge','allow',{type:'global'},false,'permission'),/INVALID_RULE_PERMISSION/);
 assert.throws(()=>rule('bad','shell','allow',{type:'global'},false,'permission'),/INVALID_RULE_PERMISSION/);
 assert.equal(resolveRules([rule('review','merge','approval-required',{type:'global'},true,'permission')],context).permissions.merge,'approval-required');
});

test('normalized content hashes are stable across property order; effective hash independent of input order',()=>{
 const a=rule('a','language','Vietnamese'),b=rule('b','style','Concise');const reversed=Object.fromEntries(Object.entries(a).reverse());assert.deepEqual(verifyRuleVersion(reversed as unknown as typeof a),a);assert.equal(resolveRules([a,b],context).hash,resolveRules([b,a],context).hash);
});

test('tampered version, duplicate selected versions and changed context pin fail closed',()=>{
 const a=rule('a','language','Vietnamese'),effective=resolveRules([a],context);
 assert.throws(()=>verifyRuleVersion({...a,value:'Injected'}),/RULE_HASH_MISMATCH/);
 const {hash:oldHash,...body}=a;void oldHash;assert.throws(()=>resolveRules([a,createRuleVersion({...body,version:2})],context),/AMBIGUOUS_RULE_VERSION/);
 assert.throws(()=>verifyEffectivePin({...effective,context:{...context,projectId:'other'}},effective.hash),/RULE_PIN_MISMATCH/);
 assert.throws(()=>verifyEffectivePin({...effective,permissions:{...effective.permissions,network:'allow'}},effective.hash),/RULE_PIN_MISMATCH/);
});

test('malformed scope, missing approval, extra fields and oversized set do not produce a preview',()=>{
 const a=rule('a','language','Vietnamese');for(const source of [{...a,hash:undefined,scope:{type:'global',id:'unneeded'}},{...a,scope:{type:'custom',id:'unknown'}},{...a,approvalRef:''},{...a,value:'x'.repeat(32769)},{...a,raw:'SYNTHETIC_PRIVATE'}])assert.throws(()=>verifyRuleVersion(source as never));
 assert.throws(()=>resolveRules(Array.from({length:1001},()=>a),context),/RULE_SET_LIMIT/);assert.throws(()=>resolveRules([a],{...context,taskId:''}),/INVALID_RULE_CONTEXT/);
});
