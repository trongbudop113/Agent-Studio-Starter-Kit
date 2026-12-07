// Synthetic local persistence/admission demonstration. No native account/model.
import {randomUUID} from 'node:crypto';
import {mkdtempSync,realpathSync} from 'node:fs';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
import {AccountManager} from '@agent-studio/account-manager';
const directory=realpathSync(mkdtempSync('/private/tmp/agent-studio-rules-demo-')),journal=new SQLiteExecutionJournal(directory,{requireBindings:true});
try{
 const fake=new FakeProvider({ruleEnforcement:true}),status=fake.status.bind(fake);fake.status=async p=>({...await status(p),identityVerified:true});
 const providers=new ProviderRegistry();providers.register({id:'fake',state:'enabled',policy:'verified',reason:'Synthetic rule admission demo',adapter:fake});
 const manager=new AccountManager(journal,providers),r=journal.registry,role=r.createRole({name:'Developer'}),agent=r.createAgent({name:'Rules demo',roleId:role.id}),account=r.createAccount({name:'Fixture account',providerId:'fake',profileId:'fixture-profile'});await manager.connectAccount(account.id);await manager.bind(agent.id,account.id,null);
 const rule={id:'report-language',version:1,scope:{type:'global'},kind:'instruction',key:'language',value:'Vietnamese',mandatory:false,approvalRef:'owner-demo-v1'};journal.rules.publish(rule,0);
 const selection={projectId:'fixture-project',agentId:agent.id,taskId:randomUUID(),workflowId:'fixture-workflow-v1'},effective=journal.rules.preview(selection),executionId=randomUUID(),stream=manager.execute({...selection,executionId,input:'Synthetic task',trust:'trusted-fixture',externalSandboxVerified:false,rulePin:{workflowId:selection.workflowId,effectiveHash:effective.hash}})[Symbol.asyncIterator]();
 await stream.next();const pinBeforeDelivery=journal.rules.execution(executionId)?.hash===effective.hash;journal.rules.publish({...rule,version:2,value:'Vietnamese concise',approvalRef:'owner-demo-v2'},1);for await(const event of {[Symbol.asyncIterator]:()=>stream})void event;
 const current=journal.rules.preview(selection),closed=await manager.shutdown();console.log(JSON.stringify({fixtureOnly:true,pinBeforeDelivery,activePinPreserved:journal.rules.execution(executionId)?.hash===effective.hash,futurePinChanged:current.hash!==effective.hash,versionsPersisted:!!journal.rules.get(rule.id,1)&&!!journal.rules.get(rule.id,2),rulesRequired:journal.rules.required(),state:journal.get(executionId)?.state,canCloseJournal:closed.canCloseJournal,nativeEnabled:false},null,2));
}finally{journal.close();}
