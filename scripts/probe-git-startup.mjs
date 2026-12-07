// Synthetic first-use qualification only. No argv, paths or object/source contents in results.
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {copyFileSync,chmodSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {GitDescriptorReview} from '@agent-studio/studio/git-reader';
import {linkedPackedReviewFixture} from '../tests/git-packed-helpers.ts';
import {readerBinary,readerHash} from '../tests/git-reader-helpers.ts';
import {temporary} from '../tests/helpers.ts';
const output=resolve(process.argv[2]??'phase6/git-startup/results/developer-first-use');mkdirSync(output,{recursive:true});const count=Number(process.argv[3]??5);if(!Number.isSafeInteger(count)||count<1||count>10)throw Error('SAMPLE_COUNT_INVALID');
const f=await linkedPackedReviewFixture({before:'const before = 1;\n',after:'const after = 2;\n'}),original=childProcess.spawnSync,samples=[];
const binding={projectId:f.current.projectId,runId:f.current.runId,proposalHash:f.current.approval.proposalHash,commitHash:f.targetCommit};
let currentBinary,records=[],previousArgs;
childProcess.spawnSync=function(command,args,options){if(command!==currentBinary)return original.call(this,command,args,options);const started=performance.now(),sameArgsAsPrevious=args===previousArgs;previousArgs=args;const result=original.call(this,command,args,options);records.push({durationMs:Math.round((performance.now()-started)*1000)/1000,timeoutMs:options.timeout,exitCode:result.status,signal:result.signal??null,errorCode:result.error?.code??null,stdoutBytes:result.stdout?.length??0,stderrBytes:result.stderr?.length??0,stdoutBuffer:Buffer.isBuffer(result.stdout),stderrBuffer:Buffer.isBuffer(result.stderr),sameArgsAsPrevious});return result;};syncBuiltinESMExports();
try{
 for(let index=0;index<count;index++){
  const dir=temporary('git-startup-first-use-');currentBinary=join(dir,'reader');copyFileSync(readerBinary(),currentBinary);chmodSync(currentBinary,0o700);records=[];previousArgs=undefined;
  const reader=new GitDescriptorReview(f.projectHost,{projectId:f.current.projectId,baseCommit:f.baseCommit,helperPath:currentBinary,helperSha256:readerHash(),worktreeId:f.worktreeId});
  const start=performance.now(),view=reader.diff(binding,'main.ts'),durationMs=Math.round((performance.now()-start)*1000)/1000,first=records[0];
  const firstEligibleTimeout=first?.errorCode==='ETIMEDOUT'&&first.signal==='SIGTERM'&&first.exitCode===null&&first.stdoutBuffer&&first.stderrBuffer&&first.stdoutBytes===0&&first.stderrBytes===0;
  const retried=!!firstEligibleTimeout&&records[1]?.sameArgsAsPrevious===true;
  const sample={index,firstUse:true,independentPrivatePathAndInode:true,status:view.status,reason:view.reason,durationMs,firstEligibleTimeout:!!firstEligibleTimeout,retryObserved:retried,helperCalls:records.length,records:[...records]};samples.push(sample);
  assert.equal(view.status,'text');assert.equal(view.objectsVerified,true);assert.equal(view.artifactVerified,false);assert.equal(view.mergeEnabled,false);assert.ok(records.length<=84);assert.ok(records.every(r=>r.timeoutMs>0&&r.timeoutMs<=500));if(firstEligibleTimeout)assert.equal(retried,true);
 }
 writeFileSync(join(output,'summary.json'),JSON.stringify({status:'PASS',node:process.version,platform:process.platform,arch:process.arch,helperSha256:readerHash(),samples,scope:'First execution on separate private helper paths/inodes; OS caches not reset, no universal cold-start or OS-rootcause claim; first invocation is a real scoped read, no out-of-budget warmup.',productionPerCallLimitMs:500,productionOperationLimitMs:2000,callLimit:84,nativeEnabled:false,mergeEnabled:false},null,2)+'\n');console.log('FIRST USE PASS '+samples.length+'; eligible timeout retries '+samples.filter(s=>s.retryObserved).length);
}catch(error){writeFileSync(join(output,'summary.json'),JSON.stringify({status:'FAIL',samples,error:String(error),scope:'Safe timing/return metadata only; no args/paths/contents'},null,2)+'\n');throw error;}
finally{childProcess.spawnSync=original;syncBuiltinESMExports();await f.manager.shutdown();f.journal.close();}
