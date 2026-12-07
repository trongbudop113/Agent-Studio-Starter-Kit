// Disposable fake execution worker to test forced termination with durable events.
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
const [directory,payload]=process.argv.slice(2),{request,profile}=JSON.parse(payload),db=new SQLiteExecutionJournal(directory),providers=new ProviderRegistry(),fake=new FakeProvider({scenario:'hang'});
await fake.authenticate(profile);providers.register({id:'fake',state:'enabled',policy:'verified',reason:'Synthetic forced-termination test',adapter:fake});
const manager=new AccountManager(db,providers),stream=manager.execute(request)[Symbol.asyncIterator]();
await stream.next();process.send?.({started:true});await new Promise(()=>{});
