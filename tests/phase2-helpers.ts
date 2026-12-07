import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {FakeProvider} from '@agent-studio/provider-fake';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import type {FakeOptions} from '@agent-studio/provider-fake';
import {temporary,input} from './helpers.ts';
import type {ManagedRunInput} from '@agent-studio/account-manager';
export function managedInput(agentId:string,overrides:Partial<ManagedRunInput>={}):ManagedRunInput{
  const {bindingId:_,accountId:__,providerId:___,profile:____,...run}=input();return {...run,agentId,...overrides};
}
export async function studio(options:FakeOptions={},directory=temporary('agent-studio-phase2-')){
  const journal=new SQLiteExecutionJournal(directory,{requireBindings:true}),registry=journal.registry;
  const providers=new ProviderRegistry(),fake=new FakeProvider(options);
  // Explicit fixture identity support, not evidence of a real provider identity.
  const originalStatus=fake.status.bind(fake);fake.status=async profile=>({...await originalStatus(profile),identityVerified:true});
  providers.register({id:'fake',state:'enabled',policy:'verified',reason:'Synthetic Phase2 test fixture',adapter:fake});
  const manager=new AccountManager(journal,providers),role=registry.createRole({name:'Developer'}),agent=registry.createAgent({name:'Agent fixture',roleId:role.id});
  let account=registry.createAccount({name:'Account fixture',providerId:'fake',profileId:'phase2-profile-a'});
  account=await manager.connectAccount(account.id);const binding=await manager.bind(agent.id,account.id,null);
  return {directory,journal,registry,providers,fake,manager,role,agent,account,binding};
}
