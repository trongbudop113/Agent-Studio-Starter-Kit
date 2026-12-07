// Independent QA reproductions, synthetic data only. No credentials/network.
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {saveCheckpoint,restoreCheckpoint,run,auditEvent,hash} from '../../harness.mjs';
const dir=mkdtempSync(join(tmpdir(),'agent-studio-qa-'));
const findings=[];
function probe(id,expected,fn) {
  try {findings.push({id,expected,actual:fn(),status:'FAIL'});}
  catch(e) {findings.push({id,expected,actual:e.message,status:'PASS'});}
}
probe('QA-01','Reject checkpoint missing mandatory context',()=>{
  mkdirSync(join(dir,'missing'));
  const body=JSON.stringify({schemaVersion:1,artifactHashes:{}});
  writeFileSync(join(dir,'missing','manifest.json'),JSON.stringify({body,checksum:hash(body)}));
  const m=restoreCheckpoint(join(dir,'missing'),{});
  return {accepted:true,fields:Object.keys(m)};
});
const seed={agentId:'fake-agent',taskId:'fake-task',executionId:'fake-execution',requirementsHash:hash('fake-requirements'),ruleVersionHashes:[hash('fake-rule')],workflowVersion:'fake-v1',approvedDecisionIds:['fake-decision'],gitHead:'a'.repeat(40),completedSteps:['fake-step-1'],pendingActions:['fake-step-2'],lastEventSequence:1};
probe('QA-02','Reject Git HEAD mismatch before recovery',()=>{
  saveCheckpoint(join(dir,'git'),seed,{'requirements.txt':'fake-requirements'});
  // Positive control ensures the negative case isolates HEAD mismatch, not schema failure.
  restoreCheckpoint(join(dir,'git'),seed);
  restoreCheckpoint(join(dir,'git'),{...seed,gitHead:'b'.repeat(40)});
  return 'Git HEAD mismatch accepted';
});
const p={async *execute(){
  yield {type:'started',executionId:'fake-run',sequence:1,timestamp:'2026-11-27T00:00:00Z'};
  yield {type:'error',executionId:'fake-run',sequence:2,timestamp:'2026-11-27T00:00:00Z',code:'RATE_LIMIT',retryAfter:60};
  yield {type:'completed',executionId:'fake-run',sequence:3,timestamp:'2026-11-27T00:00:00Z'};
}};
const result=await run(p,{executionId:'fake-run',accountId:'fake-account'});
findings.push({id:'QA-03',expected:'Quota remains paused if provider sends contradictory completed event',actual:result.status,status:result.status==='paused_quota'?'PASS':'FAIL'});
probe('QA-04','Reject sensitive/malformed metadata rather than persisting arbitrary nested values',()=>{
  const e=auditEvent({type:'message',executionId:{nested:'SYNTHETIC_PRIVATE_MARKER'},sequence:1,timestamp:'2026-11-27T00:00:00Z'});
  if(!JSON.stringify(e).includes('SYNTHETIC_PRIVATE_MARKER')) throw Error('Marker omitted');
  return 'Nested arbitrary executionId copied into audit record';
});
const payload={command:'node poc/results/qa/adversarial.mjs',environment:{node:process.version,platform:process.platform},findings};
writeFileSync(new URL('./adversarial.json',import.meta.url),JSON.stringify(payload,null,2)+'\n');
console.log(JSON.stringify(payload,null,2));
