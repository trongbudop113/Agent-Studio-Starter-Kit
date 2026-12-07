import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFileSync,chmodSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {GitDescriptorReview} from '@agent-studio/studio/git-reader';
import {descriptorFixture,readerBinary,readerHash} from './git-reader-helpers.ts';
import {linkedPackedReviewFixture} from './git-packed-helpers.ts';
import {temporary} from './helpers.ts';
import {helperTimeout,helperSuccess,withHelperResults} from './git-startup-helpers.ts';
import type {HelperCall,HelperResult} from './git-startup-helpers.ts';
test('only first physical helper timeout retries once with identical immutable request and unchanged limits',async()=>{
 const f=await descriptorFixture(),calls:HelperCall[]=[];try{const result=withHelperResults(readerBinary(),(call,index)=>{calls.push(call);return index===1?helperTimeout():helperSuccess(f.objects.get(call.args[6]!)!);},()=>f.descriptorReader.review(f.binding));assert.equal(result.status,'snapshot');assert.equal(calls.length,5);assert.equal(calls[0]!.args,calls[1]!.args);assert.equal(Object.isFrozen(calls[0]!.args),true);for(const c of calls){assert.ok(c.options.timeout!>0&&c.options.timeout!<=500);assert.equal(c.options.maxBuffer,262144);assert.equal(c.options.killSignal,'SIGTERM');assert.equal(c.options.encoding,'buffer');}assert.equal(result.mergeEnabled,false);assert.equal(result.artifactVerified,false);}finally{await f.manager.shutdown();f.journal.close();}
});
test('second timeout, non-first call and next operation do not receive another startup retry',async()=>{
 const f=await descriptorFixture();try{let calls=0;const result=withHelperResults(readerBinary(),()=>{calls++;return helperTimeout();},()=>f.descriptorReader.review(f.binding));assert.equal(result.status,'blocked');assert.equal(calls,2);
  calls=0;assert.equal(withHelperResults(readerBinary(),()=>{calls++;return helperTimeout();},()=>f.descriptorReader.review(f.binding)).status,'blocked');assert.equal(calls,1);
  const fresh=new GitDescriptorReview(f.projectHost,{projectId:f.binding.projectId,baseCommit:f.baseCommit,helperPath:readerBinary(),helperSha256:readerHash()});calls=0;assert.equal(withHelperResults(readerBinary(),(call,index)=>{calls++;return index===2?helperTimeout():helperSuccess(f.objects.get(call.args[6]!)!);},()=>fresh.review(f.binding)).status,'blocked');assert.equal(calls,2);
 }finally{await f.manager.shutdown();f.journal.close();}
});
test('partial output, absent buffers, wrong error/signal/status and security denial never retry or yield content',async()=>{
 const f=await descriptorFixture();try{const variants:Partial<HelperResult>[]=[{stdout:Buffer.from('partial')},{stderr:Buffer.from('diagnostic')},{stdout:null as unknown as Buffer},{stderr:null as unknown as Buffer},{stdout:'' as unknown as Buffer},{error:Object.assign(Error('overflow'),{code:'ENOBUFS'})},{signal:'SIGKILL'},{signal:null},{status:2},{status:3},{status:2,signal:null,error:Object.assign(Error('denied'),{code:'EACCES'})}];
  for(const variant of variants){const reader=new GitDescriptorReview(f.projectHost,{projectId:f.binding.projectId,baseCommit:f.baseCommit,helperPath:readerBinary(),helperSha256:readerHash()});let calls=0;const result=withHelperResults(readerBinary(),()=>{calls++;return {...helperTimeout(),...variant};},()=>reader.review(f.binding));assert.equal(result.status,'blocked');assert.equal(calls,1);}
 }finally{await f.manager.shutdown();f.journal.close();}
});
test('the original 2s deadline includes timeout and identity checks; retry receives only remaining time',async()=>{
 const f=await descriptorFixture();try{let now=0;const calls:HelperCall[]=[];assert.equal(withHelperResults(readerBinary(),(call,index)=>{calls.push(call);if(index===1){now=1800;return helperTimeout();}return helperSuccess(f.objects.get(call.args[6]!)!);},()=>f.descriptorReader.review(f.binding),()=>now).status,'snapshot');assert.equal(calls[0]!.options.timeout,500);assert.equal(calls[1]!.options.timeout,200);
  const reader=new GitDescriptorReview(f.projectHost,{projectId:f.binding.projectId,baseCommit:f.baseCommit,helperPath:readerBinary(),helperSha256:readerHash()});now=0;let count=0;assert.equal(withHelperResults(readerBinary(),()=>{count++;now=2001;return helperTimeout();},()=>reader.review(f.binding),()=>now).status,'blocked');assert.equal(count,1);
  const reader2=new GitDescriptorReview(f.projectHost,{projectId:f.binding.projectId,baseCommit:f.baseCommit,helperPath:readerBinary(),helperSha256:readerHash()}),authorize=f.projectHost.authorize.bind(f.projectHost);let authCalls=0;f.projectHost.authorize=p=>{if(++authCalls===2)now=2001;return authorize(p);};now=0;count=0;assert.equal(withHelperResults(readerBinary(),()=>{count++;return helperTimeout();},()=>reader2.review(f.binding),()=>now).status,'blocked');assert.equal(count,1);f.projectHost.authorize=authorize;
 }finally{await f.manager.shutdown();f.journal.close();}
});
test('changed binary bytes/mode/inode or project identity prevents the second spawn',async()=>{
 for(const mode of ['bytes','permissions','binary-inode','project-inode']){const f=await descriptorFixture(),directory=temporary('git-startup-host-'),binary=join(directory,'reader');copyFileSync(readerBinary(),binary);chmodSync(binary,0o700);const reader=new GitDescriptorReview(f.projectHost,{projectId:f.binding.projectId,baseCommit:f.baseCommit,helperPath:binary,helperSha256:readerHash()});try{let calls=0;assert.equal(withHelperResults(binary,()=>{calls++;if(mode==='bytes')writeFileSync(binary,'changed');else if(mode==='permissions')chmodSync(binary,0o777);else if(mode==='binary-inode'){renameSync(binary,binary+'-original');copyFileSync(readerBinary(),binary);chmodSync(binary,0o700);}else{renameSync(f.path,f.path+'-original');mkdirSync(f.path,{mode:0o700});}return helperTimeout();},()=>reader.review(f.binding)).status,'blocked');assert.equal(calls,1);}finally{await f.manager.shutdown();f.journal.close();}}
});
test('selected linked worktree identity is revalidated before retry, including a read-only diff request',async()=>{
 const f=await linkedPackedReviewFixture();try{const reader=new GitDescriptorReview(f.projectHost,{projectId:f.current.projectId,baseCommit:f.baseCommit,helperPath:readerBinary(),helperSha256:readerHash(),worktreeId:f.worktreeId}),binding={projectId:f.current.projectId,runId:f.current.runId,proposalHash:f.current.approval!.proposalHash,commitHash:f.targetCommit};let calls=0;const view=withHelperResults(readerBinary(),()=>{calls++;renameSync(f.worktree,f.worktree+'-original');mkdirSync(f.worktree,{mode:0o700});return helperTimeout();},()=>reader.diff(binding,'main.ts'));assert.equal(view.status,'blocked');assert.deepEqual(view.lines,[]);assert.equal(calls,1);}finally{await f.manager.shutdown();f.journal.close();}
});
