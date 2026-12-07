import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {WorkflowCoordinator} from '@agent-studio/runtime';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
const [directory,executionId]=process.argv.slice(2),journal=new SQLiteExecutionJournal(directory),step=journal.workflows.step(executionId),account=journal.registry.selection(step.agentId).account;
const fake=new FakeProvider({scenario:'hang',ruleEnforcement:true,workflowEnforcement:true,executionControls:[{...step.controls,tools:['none','allowed']}]});await fake.authenticate({providerId:'fake',id:account.profileId});
const providers=new ProviderRegistry();providers.register({id:'fake',state:'enabled',policy:'verified',reason:'Synthetic supervised workflow child',adapter:fake});
const coordinator=new WorkflowCoordinator(journal,new AccountManager(journal,providers)),stream=coordinator.execute(step,'Synthetic workflow step')[Symbol.asyncIterator]();await stream.next();process.send?.({started:true});await stream.next();
