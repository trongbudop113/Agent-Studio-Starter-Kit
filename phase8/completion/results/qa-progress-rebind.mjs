import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const [workspace,output]=process.argv.slice(2),load=p=>import(pathToFileURL(join(workspace,p)).href);
const {evaluationFixture}=await load('tests/evaluation-helpers.ts');
const {collect}=await load('tests/helpers.ts');
const {workflowControls}=await load('tests/workflow-handoff-helpers.ts');
const {FakeProvider}=await load('packages/providers/fake/dist/index.js');
const {SQLiteExecutionJournal}=await load('packages/database/dist/index.js');
class AlternateSyntheticProvider extends FakeProvider{
 providerId='synthetic-provider-b';
 async status(profile){const s=await super.status(profile);return {...s,identityVerified:s.authenticated};}
}
const f=await evaluationFixture();let reopened;
try{
 f.plan();await collect(f.coordinator.execute(f.step,'Synthetic skill task'));
 const before=f.progress(),firstPin=f.journal.skills.execution(f.step.executionId).hash;
 assert.equal(before.level,1);assert.equal(before.passed,1);
 const provider=new AlternateSyntheticProvider({workflowEnforcement:true,ruleEnforcement:true,executionControls:[{...workflowControls,tools:['none','allowed']}]});
 f.providers.register({id:provider.providerId,state:'enabled',policy:'verified',reason:'Independent synthetic rebind fixture; no actual account',adapter:provider});
 const account=f.registry.createAccount({name:'Synthetic second provider/account',providerId:provider.providerId,profileId:'synthetic-profile-'+randomUUID()});
 await f.manager.connectAccount(account.id);
 const old=f.registry.activeBinding(f.agents.analyst);
 const binding=await f.manager.bind(f.agents.analyst,account.id,old.id,{approvalId:'synthetic-explicit-rebind-approval',policyRef:'synthetic-no-quota-bypass-policy'});
 assert.notEqual(binding.id,old.id);assert.equal(binding.agentId,f.agents.analyst);
 assert.deepEqual(f.progress(),before);assert.equal(f.journal.skills.execution(f.step.executionId).hash,firstPin);
 const sample=f.sample('sample-b','Synthetic second case');sample.plan();
 let actualActor,actualProviderProfile;
 const execute=provider.execute.bind(provider);
 provider.execute=async function*(request){actualActor=request.agentId;actualProviderProfile=request.profile.providerId;yield*execute(request);};
 await collect(f.coordinator.execute(sample.step,'Synthetic second case'));
 assert.equal(actualActor,f.agents.analyst);assert.equal(actualProviderProfile,provider.providerId);
 assert.equal(f.progress().level,2);assert.equal(f.progress().passed,2);
 const other=f.registry.createAgent({name:'Synthetic same-role other Agent',roleId:f.roles.analyst});
 assert.equal(f.repo.progress(other.id,f.roles.analyst,f.benchmarkHash,f.policyHash).level,null);
 const history=f.repo.history(f.run.projectId,f.agents.analyst);
 assert.equal(history.attempts.length,2);assert.equal(history.tracks[0].level,2);
 assert.equal(JSON.stringify(history).includes(account.id),false);
 assert.equal(JSON.stringify(history).includes(provider.providerId),false);
 const progress=f.progress();await f.manager.shutdown();f.journal.close();
 reopened=new SQLiteExecutionJournal(f.directory,{skills:{},evaluation:{}});
 assert.deepEqual(reopened.evaluations.progress(f.agents.analyst,f.roles.analyst,f.benchmarkHash,f.policyHash),progress);
 assert.equal(reopened.skills.execution(f.step.executionId).hash,firstPin);
 writeFileSync(output,JSON.stringify({status:'PASS',scope:'Independent synthetic provider/account rebind and stable Agent progress; separate from 916 tests',agentId:f.agents.analyst,roleId:f.roles.analyst,initialLevel:before.level,finalLevel:progress.level,initialPassed:before.passed,finalPassed:progress.passed,historicalPinUnchanged:true,explicitRebind:true,actualNewProviderExecution:true,sameRoleOtherAgentUnmeasured:true,historyAccountProviderDataExcluded:true,reopenVerified:true,release:'BLOCKED',native:false,merge:false},null,2)+'\n');
 console.log('PASS: explicit synthetic provider/account rebind preserved Agent progress and historical pin; next distinct case graded for same Agent; reopened progress intact');
}finally{reopened?.close();try{await f.manager.shutdown();}catch{}try{f.journal.close();}catch{}}
