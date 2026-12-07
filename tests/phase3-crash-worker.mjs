// Synthetic crash checkpoint worker. Never real provider/auth/network.
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
const [directory,root,encoded,stage]=process.argv.slice(2),payload=JSON.parse(encoded);
const journal=new SQLiteExecutionJournal(directory),engine=new CheckpointEngine(journal,root,{fault(point){if(point===stage)process.kill(process.pid,'SIGKILL');}});
engine.save(payload.scope,payload.snapshot);journal.close();
