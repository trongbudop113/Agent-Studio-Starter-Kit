// Read-only metadata query using the same Node SQLite implementation as the journal.
import {inspectManagedState} from '../apps/desktop/managed-lifecycle.mjs';
try{console.log(JSON.stringify(inspectManagedState(process.argv[2],process.argv[3]==='quiescent')));}catch{console.error('MANAGED_STATE_PREFLIGHT_DENIED');process.exitCode=2;}
