import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {verifiedHandoffFixture} from '../../../tests/verified-handoff-helpers.ts';
const f=await verifiedHandoffFixture();
let journal,legacy,armed=false,enrollError=null,enrollReturned=false;
const db=new DatabaseSync(join(f.directory,'execution.sqlite'));
try {
 const authority=plan=>{
  if(armed){
   armed=false;
   try {journal.handoffs.enrollRoute(legacy,f.policyHash);enrollReturned=true;}
   catch(error){enrollError=error.message;}
  }
  return {approvalRef:'synthetic-composition-authority'};
 };
 journal=new SQLiteExecutionJournal(f.directory,{...f.options,teamRoutes:{authorize:authority}});
 const {handoffPolicyHash:omitted,...source}=f.source(false);
 legacy=journal.teamRoutes.create(source);
 if(!process.argv.includes('--fresh'))journal.workflows.advance(legacy.runId,0,{eventId:randomUUID(),type:'next'});
 assert.equal(journal.workflows.get(legacy.runId).revision,process.argv.includes('--fresh')?0:1);
 armed=true;
 journal.teamRoutes.create(f.source(false));
 const rows=Number(db.prepare('SELECT COUNT(*) n FROM handoff_runs WHERE run_id=?').get(legacy.runId).n);
 const declared=journal.teamRoutes.inspect(legacy.runId).input.handoffPolicyHash??null;
 const result={recordedAt:new Date().toISOString(),scenario:process.argv.includes('--fresh')?'trusted route callback enrolls undeclared fresh legacy route':'trusted route callback enrolls legacy route using historical revision0',declaredPolicyHash:declared,actualRevision:journal.workflows.get(legacy.runId).revision,suppliedRevision:legacy.revision,enrollReturned,enrollError,orphanRows:rows,release:'BLOCKED',native:false,merge:false};
 console.log(JSON.stringify(result,null,2));
 if(process.argv.includes('--expect-deny')){assert.equal(enrollReturned,false);assert.ok(enrollError);assert.equal(rows,0);}
 else {assert.equal(enrollReturned,true);assert.equal(rows,1);assert.equal(declared,null);}
} finally {db.close();journal?.close();await f.manager.shutdown();f.journal.close();}
