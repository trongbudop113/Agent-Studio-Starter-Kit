// QA SQLite event CAS race only; no providers/effects.
import {SQLiteExecutionJournal} from '@agent-studio/database';
const [directory,runId,eventId]=process.argv.slice(2),j=new SQLiteExecutionJournal(directory);
try{const r=j.workflows.advance(runId,0,{eventId,type:'next'});console.log(JSON.stringify({status:'ok',revision:r.revision}));}catch(e){console.log(JSON.stringify({status:'rejected',reason:e.message}));}finally{j.close();}
