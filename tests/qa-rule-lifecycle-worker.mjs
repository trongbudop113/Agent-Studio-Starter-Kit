// QA-only disposable SQLite race participant; no auth/model/network.
import {SQLiteExecutionJournal} from '@agent-studio/database';
const [directory,id,hash,action]=process.argv.slice(2),journal=new SQLiteExecutionJournal(directory);
try{if(action==='approve')journal.rules.approveDraft(id,hash,'qa-worker-approval');else if(action==='discard')journal.rules.discardDraft(id,hash,'qa-worker-discard');else throw Error('INVALID_QA_ACTION');console.log(JSON.stringify({status:'ok',action}));}catch(error){console.log(JSON.stringify({status:'rejected',action,reason:error.message}));}finally{journal.close();}
