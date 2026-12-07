// Synthetic lifecycle/migration demo; no native model/auth/network.
import {randomUUID} from 'node:crypto';
import {mkdtempSync,realpathSync} from 'node:fs';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
import {AccountManager} from '@agent-studio/account-manager';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
const temp=()=>realpathSync(mkdtempSync('/private/tmp/agent-studio-lifecycle-demo-'));
const journal=new SQLiteExecutionJournal(temp(),{requireBindings:true});
try{
 const fake=new FakeProvider({ruleEnforcement:true}),status=fake.status.bind(fake);fake.status=async p=>({...await status(p),identityVerified:true});const providers=new ProviderRegistry();providers.register({id:'fake',state:'enabled',policy:'verified',reason:'Synthetic fixture',adapter:fake});
 const manager=new AccountManager(journal,providers),role=journal.registry.createRole({name:'Developer'}),agent=journal.registry.createAgent({name:'Fixture agent',roleId:role.id}),account=journal.registry.createAccount({name:'Fixture account',providerId:'fake',profileId:'synthetic-profile'});await manager.connectAccount(account.id);await manager.bind(agent.id,account.id,null);
 const body={id:'language',version:1,scope:{type:'global'},kind:'instruction',key:'language',value:'Vietnamese',mandatory:false};const draft=journal.rules.createDraft(body,0),inactiveBeforeApproval=!journal.rules.required();journal.rules.approveDraft(draft.id,draft.draftHash,'owner-v1');
 const s={projectId:'demo-project',agentId:agent.id,taskId:randomUUID()},workflowId='demo-workflow-v1',old=journal.rules.preview({...s,workflowId});journal.memory.put(s,0,{requirements:'Preserve approved task state.',decisions:[],ruleVersionHashes:old.ruleVersionHashes,workflowVersion:workflowId,knowledge:[],completedSteps:['done'],pendingActions:['pending']});
 const run={...s,executionId:randomUUID(),input:'Synthetic task',trust:'trusted-fixture',externalSandboxVerified:false,rulePin:{workflowId,effectiveHash:old.hash}},it=manager.execute(run)[Symbol.asyncIterator]();await it.next();manager.cancel(run.executionId);for await(const e of {[Symbol.asyncIterator]:()=>it})void e;
 const engine=new CheckpointEngine(journal,temp()),snapshot={executionId:run.executionId,sequence:journal.get(run.executionId).lastSequence,gitHead:null,worktreeDiff:'fixture',artifacts:{'evidence.txt':'fixture'},testEvidence:['fixture'],modelSettings:{model:null}};engine.save(s,snapshot);
 const next=journal.rules.createDraft({...body,version:2,value:'Vietnamese concise'},1);journal.rules.approveDraft(next.id,next.draftHash,'owner-v2');const plan=journal.rules.planContextMigration(s),migrated=journal.rules.migrateContext(s,plan.hash,{approvalRef:'owner-migrate',supervisorRef:'fixture-stopped',sideEffectsRef:'fixture-reconciled'});
 let oldCheckpointBlocked=false;try{engine.save(s,snapshot);}catch{oldCheckpointBlocked=true;}
 const fresh={...run,executionId:randomUUID(),rulePin:plan.targetPin};for await(const e of manager.execute(fresh))void e;engine.save(s,{...snapshot,executionId:fresh.executionId,sequence:journal.get(fresh.executionId).lastSequence});journal.rules.archive(body.id,2,'owner-archive');
 const closed=await manager.shutdown();console.log(JSON.stringify({fixtureOnly:true,inactiveBeforeApproval,migratedRevision:migrated.context.revision,requiresFreshExecution:migrated.requiresFreshExecution,oldCheckpointBlocked,freshCheckpointCommitted:journal.memory.latestCheckpoint(s)?.executionId===fresh.executionId,oldPinPreserved:journal.rules.execution(run.executionId)?.hash===old.hash,archivedForFuture:journal.rules.preview({...s,workflowId}).versions.length===0,canCloseJournal:closed.canCloseJournal,nativeEnabled:false},null,2));
}finally{journal.close();}
