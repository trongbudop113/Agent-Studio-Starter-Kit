// QA-only SQLite reservation race. No effect handlers, auth/model/network.
import {SQLiteExecutionJournal} from '@agent-studio/database';
const [directory,intentJSON]=process.argv.slice(2),journal=new SQLiteExecutionJournal(directory,{clock:()=>1000});
try{const r=journal.actions.reserve(JSON.parse(intentJSON));console.log(JSON.stringify({status:'reserved',intentHash:r.intentHash}));}catch(e){console.log(JSON.stringify({status:'rejected',reason:e.message}));}finally{journal.close();}
