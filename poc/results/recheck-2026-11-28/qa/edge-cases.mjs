import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {FakeProvider,run,hash,saveCheckpoint,restoreCheckpoint,validateReadback,mergeGuard} from '../../../harness.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const evidence=process.argv[2]||join(here,'edge-initial.json');
const temp=mkdtempSync(join(tmpdir(),'agent-studio-qa-recheck-'));
const records=[];
async function check(id,expected,fn){
  try{records.push({id,expected,actual:await fn(),status:'PASS'});}
  catch(e){records.push({id,expected,actual:e.message,status:'FAIL'});}
}
const timestamp='2026-11-28T00:00:00Z';
function quota(value){return {async *execute(){yield {type:'error',executionId:'fake-quota-edge',sequence:1,timestamp,code:'RATE_LIMIT',...(value===undefined?{}:{retryAfter:value})};}};}
await check('RQA-01','Retain provider retryAfter=3600; never replace by 60',async()=>{
  const x=await run(quota(3600),{executionId:'fake-quota-edge',accountId:'fake-account'});
  assert.equal(x.retryAfter,3600);assert.equal(x.status,'paused_quota');return x;
});
await check('RQA-02','Unknown retryAfter stays null/unknown; zero remains zero',async()=>{
  const a=await run(quota(undefined),{executionId:'fake-quota-edge'});
  const b=await run(quota(0),{executionId:'fake-quota-edge'});
  assert.equal(a.retryAfter,null);assert.equal(b.retryAfter,0);return {unknown:a.retryAfter,zero:b.retryAfter};
});
await check('RQA-03','Capability cancel=true provides cancel(runId) and cancels active stream',async()=>{
  const p=new FakeProvider();assert.equal(p.capabilities().cancel,true);assert.equal(typeof p.cancel,'function');
  const iterator=p.execute({executionId:'fake-cancel-edge'})[Symbol.asyncIterator]();
  assert.equal((await iterator.next()).value.type,'started');await p.cancel('fake-cancel-edge');
  const next=await iterator.next();assert.equal(next.value.code,'CANCELLED');assert.equal((await iterator.next()).done,true);
  return 'cancel(runId) stopped active fake stream';
});
const manifest={agentId:'fake-agent',taskId:'fake-task',executionId:'fake-execution',requirementsHash:hash('fake-req'),
  ruleVersionHashes:[hash('fake-rule')],workflowVersion:'fake-v1',approvedDecisionIds:['fake-approved'],gitHead:'a'.repeat(40),
  completedSteps:['fake-step-1'],pendingActions:['fake-step-2'],lastEventSequence:1};
await check('RQA-04','Empty artifact map rejected before manifest publication',()=>{
  const cp=join(temp,'empty');let rejected=false;
  try{saveCheckpoint(cp,manifest,{});}catch{rejected=true;}
  assert.equal(rejected,true);assert.equal(existsSync(join(cp,'manifest.json')),false);return 'No invalid checkpoint published';
});
await check('RQA-05','Saving checkpoint cannot silently repair/overwrite a corrupt existing content-addressed artifact',()=>{
  const cp=join(temp,'corrupt');saveCheckpoint(cp,manifest,{'requirements.txt':'fake-req'});
  const artifact=join(cp,hash('fake-req'));writeFileSync(artifact,'CORRUPT_SYNTHETIC');
  let rejected=false;try{saveCheckpoint(cp,manifest,{'requirements.txt':'fake-req'});}catch{rejected=true;}
  assert.equal(rejected,true);assert.equal(readFileSync(artifact,'utf8'),'CORRUPT_SYNTHETIC');return 'Existing corrupt blob preserved and operation rejected';
});
await check('RQA-06','Readback missing all mandatory fields must not pass equality of undefined values',()=>{
  assert.throws(()=>validateReadback({},{}));return 'Empty readback rejected';
});
await check('RQA-07','Merge approval without a concrete commit hash denied',()=>{
  assert.throws(()=>mergeGuard(undefined,{actor:'owner',decision:'approve',hash:undefined}));return 'Undefined hash denied';
});
await check('RQA-08','Mandatory BLOCKED yields nonzero process exit and explicit blocked gate',()=>{
  const rootTest=fileURLToPath(new URL('../../../test.mjs',import.meta.url));
  const output=join(here,'runner-regression.json');
  const x=spawnSync(process.execPath,[rootTest,output],{encoding:'utf8',timeout:30000});
  const report=JSON.parse(readFileSync(output,'utf8'));
  writeFileSync(join(here,'runner-process.json'),JSON.stringify({exitCode:x.status,summary:report.summary,gate:report.gate??null},null,2)+'\n');
  assert.ok(report.summary.BLOCKED>0,'Expected restricted sandbox environment');assert.notEqual(x.status,0);return {exitCode:x.status,summary:report.summary,gate:report.gate??null};
});
await check('RQA-09','Valid fixture restore succeeds before mismatch test; incomplete expected context rejected',()=>{
  const cp=join(temp,'valid');saveCheckpoint(cp,manifest,{'requirements.txt':'fake-req'});
  restoreCheckpoint(cp,manifest);assert.throws(()=>restoreCheckpoint(cp,{}));return 'Expected context missing blocks restore';
});
const summary=Object.fromEntries(['PASS','FAIL'].map(s=>[s,records.filter(x=>x.status===s).length]));
writeFileSync(evidence,JSON.stringify({recordedAt:new Date().toISOString(),command:'node poc/results/recheck-2026-11-28/qa/edge-cases.mjs <evidence>',environment:{node:process.version,platform:process.platform},records,summary},null,2)+'\n');
console.log(JSON.stringify({records,summary,evidence},null,2));
