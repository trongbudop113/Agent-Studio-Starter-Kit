// Disposable synthetic SQLite concurrency test worker; no model or auth.
import {SQLiteExecutionJournal} from '@agent-studio/database';
const [directory,agentId,accountId,expected]=process.argv.slice(2);
const journal=new SQLiteExecutionJournal(directory);
process.send?.({type:'ready'});
process.once('message',()=>{
  let result;
  try{const binding=journal.registry.bind(agentId,accountId,expected,{approvalId:'fixture-approval',policyRef:'fixture-policy'});result={type:'result',ok:true,bindingId:binding.id};}
  catch(error){result={type:'result',ok:false,code:error.message};}
  finally{journal.close();}
  process.send?.(result,()=>process.disconnect());
});
