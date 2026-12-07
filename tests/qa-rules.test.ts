import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuleVersion,resolveRules,verifyEffectivePin,verifyRuleVersion} from '@agent-studio/rule-engine';
import type {RuleInput,RuleVersion,RuleContext,EffectiveRules} from '@agent-studio/rule-engine';
const context:RuleContext={projectId:'qa-project',roleId:'qa-role',workflowId:'qa-workflow',taskId:'qa-task'};
const rule=(override:Partial<RuleInput>={}):RuleVersion=>createRuleVersion({id:'qa-rule',version:1,scope:{type:'global'},kind:'instruction',key:'qa-instruction',value:'Synthetic declarative text',mandatory:false,approvalRef:'qa-owner',...override});

test('QA-RU01 nested source mutation and attempted output mutation cannot alter created versions or effective pins',()=>{
 const scope={type:'project' as const,id:context.projectId},source={id:'qa-mutable',version:1,scope,kind:'instruction' as const,key:'qa-text',value:'Original',mandatory:true,approvalRef:'qa-owner'},v=createRuleVersion(source),ctx={...context},effective=resolveRules([v],ctx);
 source.value='Changed';scope.id='another-project';ctx.projectId='another-project';assert.equal(v.value,'Original');assert.equal(v.scope.type==='project'&&v.scope.id,context.projectId);assert.equal(effective.instructions['qa-text'],'Original');
 for(const object of [v,v.scope,effective,effective.context,effective.versions,effective.ruleVersionHashes,effective.instructions,effective.permissions])assert.equal(Object.isFrozen(object),true);
 assert.equal(Reflect.set(effective.permissions,'network','allow'),false);verifyEffectivePin(effective,effective.hash);
});

test('QA-RU02 hash tamper in nested scope/value/approval/version and permission pin always fails closed',()=>{
 const original=rule(),effective=resolveRules([original],context);
 for(const mutation of [{value:'Forged'},{scope:{type:'project',id:context.projectId}},{approvalRef:'different-owner'},{version:2}])assert.throws(()=>verifyRuleVersion({...original,...mutation} as RuleVersion),/HASH_MISMATCH/);
 for(const forged of [{...effective,permissions:{...effective.permissions,network:'allow'}},{...effective,instructions:{...effective.instructions,'qa-instruction':'Forged'}},{...effective,ruleVersionHashes:[]},{...effective,context:{...context,taskId:'wrong-task'}},{...effective,versions:[rule({value:'New content',version:2})]}])assert.throws(()=>verifyEffectivePin(forged as EffectiveRules,effective.hash));
});

test('QA-RU03 every scope requires exact matching context, unrelated mandatory declarations do not leak',()=>{
 const kinds=['project','role','workflow','task'] as const;
 for(const type of kinds){const matching=context[`${type}Id`],selected=rule({id:'selected-'+type,scope:{type,id:matching}}),irrelevant=rule({id:'unrelated-'+type,scope:{type,id:'other-context'},mandatory:true,value:'Unrelated'});const e=resolveRules([selected,irrelevant],context);assert.deepEqual(e.ruleVersionHashes,[selected.hash]);}
 for(const bad of [{...context,taskId:undefined},{...context,projectId:'../escape'},{...context,extra:'hidden'}])assert.throws(()=>resolveRules([],bad as RuleContext));
});

test('QA-RU04 permutations with same-value ordinary/mandatory duplicates yield one deterministic effective hash',()=>{
 const versions=[rule({id:'z-rule',value:'Same'}),rule({id:'a-rule',value:'Same',mandatory:true}),rule({id:'m-rule',kind:'permission',key:'commands',value:'deny'}),rule({id:'b-rule',scope:{type:'task',id:context.taskId},key:'task-note',value:'Task text'})],expected=resolveRules(versions,context);
 for(let i=0;i<versions.length;i++){const shuffled=[...versions.slice(i),...versions.slice(0,i)].reverse(),e=resolveRules(shuffled,context);assert.equal(e.hash,expected.hash);assert.deepEqual(e.ruleVersionHashes,expected.ruleVersionHashes);verifyEffectivePin(e,expected.hash);}
});

test('QA-RU05 task declarations cannot weaken global mandatory permissions at any key or order',()=>{
 for(const key of ['network','write','commands','merge']){const mandatory=rule({id:'mandatory-'+key,kind:'permission',key,value:'deny',mandatory:true}),weakening=rule({id:'ordinary-'+key,scope:{type:'task',id:context.taskId},kind:'permission',key,value:key==='merge'?'approval-required':'allow'});for(const list of [[mandatory,weakening],[weakening,mandatory]])assert.throws(()=>resolveRules(list,context),/MANDATORY_RULE_CONFLICT/);}
 const a=rule({id:'ordinary-a',value:'A'}),b=rule({id:'ordinary-b',scope:{type:'task',id:context.taskId},value:'B'});assert.throws(()=>resolveRules([a,b],context),/RULE_CONFLICT/);
});

test('QA-RU06 default deny and merge approval declaration never produce an unconditional merge allow',()=>{
 assert.deepEqual(resolveRules([],context).permissions,{network:'deny',write:'deny',commands:'deny',merge:'deny'});
 assert.throws(()=>rule({kind:'permission',key:'merge',value:'allow'}),/PERMISSION/);assert.throws(()=>rule({kind:'permission',key:'deploy',value:'allow'}),/PERMISSION/);
 const e=resolveRules([rule({kind:'permission',key:'merge',value:'approval-required'})],context);assert.equal(e.permissions.merge,'approval-required');assert.equal(e.permissions.commands,'deny');
});

test('QA-RU07 prototype-shaped instruction keys remain data and rule identities cannot silently select a revision',()=>{
 assert.throws(()=>rule({key:'__proto__'}),/INVALID_RULE/);const malicious=rule({key:'constructor',value:'Synthetic text'}),e=resolveRules([malicious],context);assert.equal(Object.getPrototypeOf(e.instructions),null);assert.equal(e.instructions['constructor'],'Synthetic text');assert.equal(({} as Record<string,unknown>)['polluted'],undefined);
 assert.throws(()=>resolveRules([rule(),rule({version:2})],context),/AMBIGUOUS_RULE_VERSION/);
 const body=JSON.parse(JSON.stringify(rule())) as RuleVersion;assert.throws(()=>verifyRuleVersion({...body,extra:'hidden'} as RuleVersion));
});

test('QA-RU08 pin verification rejects unhashed top-level or permission metadata instead of blessing extensions',()=>{
 const e=resolveRules([rule()],context);
 for(const altered of [{...e,extra:'unhashed'},{...e,permissions:{...e.permissions,deploy:'allow'}},{...e,context:{...e.context,foreignProject:'ignored'}}])assert.throws(()=>verifyEffectivePin(altered as EffectiveRules,e.hash));
});
