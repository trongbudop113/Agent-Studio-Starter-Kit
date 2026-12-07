import {SQLiteExecutionJournal} from '@agent-studio/database';
const [directory,runId,revision,event]=process.argv.slice(2),journal=new SQLiteExecutionJournal(directory);
const run=journal.workflows.advance(runId,Number(revision),JSON.parse(event));
process.stdout.write(JSON.stringify({revision:run.revision,nodeId:run.state.nodeId})+'\n');setInterval(()=>{},1000);
