// Synthetic readback/token-budget demo: byte units are fixtures, never real token estimates; no native account/model/network or tools.
import {randomUUID} from 'node:crypto';
import {mkdtempSync,realpathSync} from 'node:fs';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
import {CheckpointEngine,RecoveryCoordinator} from '@agent-studio/checkpoint-engine';
import {hash} from '@agent-studio/memory-engine';
const temp=()=>realpathSync(mkdtempSync('/private/tmp/agent-studio-phase3-demo-'));
const journal=new SQLiteExecutionJournal(temp(),{requireBindings:true});
try{
  const providers=new ProviderRegistry(),fake=new FakeProvider({executionControls:[{modelId:'synthetic-model',configurationRef:'synthetic-v1',maxOutputTokens:2048,tools:['none','allowed']}]}),status=fake.status.bind(fake);
  fake.status=async p=>({...await status(p),identityVerified:true});
  providers.register({id:'fake',state:'enabled',policy:'verified',reason:'Synthetic context/recovery demonstration',adapter:fake});
  const manager=new AccountManager(journal,providers),r=journal.registry,role=r.createRole({name:'Developer'}),agent=r.createAgent({name:'Synthetic recovery agent',roleId:role.id});
  let account=r.createAccount({name:'Synthetic account',providerId:'fake',profileId:'synthetic-profile'});account=await manager.connectAccount(account.id);await manager.bind(agent.id,account.id,null);
  const s={projectId:'synthetic-project',agentId:agent.id,taskId:randomUUID()};
  const version=journal.memory.put(s,0,{requirements:'Preserve approved decisions and stable agent. Continue pending actions only.',decisions:[{id:'ADR-synthetic',content:'No automatic replay',approvalRef:'owner-fixture'}],ruleVersionHashes:[hash('synthetic-rule')],workflowVersion:'synthetic-v1',knowledge:[],completedSteps:['synthetic-step-one'],pendingActions:['synthetic-step-two']});
  const failedId=randomUUID(),stream=manager.execute({...s,executionId:failedId,input:'Synthetic task',trust:'trusted-fixture',externalSandboxVerified:false})[Symbol.asyncIterator]();
  await stream.next();manager.cancel(failedId);for await(const event of {[Symbol.asyncIterator]:()=>stream})void event;
  const engine=new CheckpointEngine(journal,temp()),index=engine.save(s,{executionId:failedId,sequence:journal.get(failedId).lastSequence,gitHead:null,worktreeDiff:'Synthetic diff',artifacts:{'test.txt':'fixture evidence'},testEvidence:['synthetic-demo'],modelSettings:{model:null}});
  const coordinator=new RecoveryCoordinator({journal,engine,manager,counter:{async count({text,budget}){return {...{providerId:budget.providerId,modelId:budget.modelId,counterRef:budget.counterRef},inputHash:hash(text),inputTokens:Buffer.byteLength(text)};}},driver:{providerId:'fake',modelId:'synthetic-model',configurationRef:'synthetic-v1',async run(){return {contextHash:version.hash,requirementsHash:hash(version.content.requirements),approvedDecisionIds:['ADR-synthetic'],completedSteps:['synthetic-step-one'],pendingActions:['synthetic-step-two']};},async stop(){return true;}}});
  const executionId=randomUUID(),prepared=await coordinator.prepare(s,{contextHash:version.hash,gitHead:null,ruleVersionHashes:version.content.ruleVersionHashes,workflowVersion:version.content.workflowVersion},
    {approvalRef:'owner-fixture',supervisorRef:'fixture-stopped',sideEffectsRef:'fixture-reconciled'},{executionId,maxContextBytes:4096,budget:{providerId:'fake',modelId:'synthetic-model',counterRef:'synthetic-v1',windowTokens:100000,maxOutputTokens:2048,overheadTokens:100}});
  for await(const event of prepared.events)void event;
  const closed=await manager.shutdown();console.log(JSON.stringify({fixtureOnly:true,tokenUnits:'synthetic-byte-units-not-native-tokenizer',durableProof:!!journal.memory.recoveryAdmission(executionId),inputUnits:prepared.proof.inputTokens,readbackUnits:prepared.proof.readbackTokens,contextRevision:version.revision,checkpointCommitted:!!index.id,previousState:journal.get(failedId).state,recoveredState:journal.get(executionId).state,stableAgent:journal.get(executionId).agentId===agent.id,stableTask:journal.get(executionId).taskId===s.taskId,canCloseJournal:closed.canCloseJournal},null,2));
}finally{journal.close();}
