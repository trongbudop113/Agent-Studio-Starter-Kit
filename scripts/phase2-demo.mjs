// Synthetic demonstration only. No official account identity/authentication proof.
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {mkdtempSync,realpathSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const scenario=process.argv[2]??'complete';
if(!['complete','quota','cancel'].includes(scenario))throw new Error('INVALID_FIXTURE_SCENARIO');
const journal=new SQLiteExecutionJournal(realpathSync(mkdtempSync('/private/tmp/agent-studio-phase2-demo-')),{requireBindings:true});
try{
  const providers=new ProviderRegistry(),fake=new FakeProvider(scenario==='quota'?{scenario:'quota',retryAfterSeconds:120}:{delayMs:10});
  const status=fake.status.bind(fake);fake.status=async profile=>({...await status(profile),identityVerified:true});
  providers.register({id:'fake',state:'enabled',policy:'verified',reason:'Explicit synthetic metadata fixture only',adapter:fake});
  const manager=new AccountManager(journal,providers),r=journal.registry,role=r.createRole({name:'Developer'}),agent=r.createAgent({name:'Synthetic agent',roleId:role.id});
  let account=r.createAccount({name:'Synthetic account',providerId:'fake',profileId:'synthetic-profile'});account=await manager.connectAccount(account.id);
  await manager.bind(agent.id,account.id,null);
  const executionId=randomUUID(),request={executionId,taskId:randomUUID(),projectId:'synthetic-project',agentId:agent.id,input:'Synthetic local demonstration',trust:'trusted-fixture',externalSandboxVerified:false};
  for await(const event of manager.execute(request)){
    if(event.type==='started'){r.createRole({name:'Designer'});if(scenario==='cancel')manager.cancel(executionId);}
  }
  const record=journal.get(executionId),identity=r.executionIdentity(executionId);
  console.log(JSON.stringify({fixtureOnly:true,identityEvidence:'synthetic metadata, not verified real account',scenario,state:record.state,
    retryAfterSeconds:record.retryAfterSeconds,stableAgentId:record.agentId===agent.id,executionRolePinned:identity.roleName===role.name,
    roles:r.listRoles().map(role=>role.name),bindingHistoryCount:r.bindingHistory(agent.id).length},null,2));
}finally{journal.close();}
