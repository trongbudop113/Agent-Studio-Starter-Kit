import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {StudioReadService,createStudioBridge,decodeStudioRequest,normalizeStudioRequest,STUDIO_READ_CHANNEL} from '@agent-studio/studio';
import type {StudioReadRequest} from '@agent-studio/studio';
import {workflowFixture} from './workflow-persistence-helpers.ts';
import {interruptedWorkflowFixture,recoveryReceipt} from './workflow-completion-helpers.ts';

test('studio fixed read bridge projects real workflow status without internal actor/context/authority fields',async()=>{
 const f=await workflowFixture();try{const service=new StudioReadService(f.journal,f.run.projectId),calls:string[]=[],bridge=createStudioBridge(f.run.projectId,async(channel,request)=>{calls.push(channel);return service.handle(request);});const response=await bridge.read({requestId:'read-one',kind:'workflow',runId:f.run.runId});assert.equal(response.ok,true);if(!response.ok||response.kind!=='workflow')throw Error('EXPECTED_SUMMARY');assert.equal(response.data.status,'start');assert.equal(response.data.revision,0);assert.equal(response.data.nativeEnabled,false);assert.equal(response.data.mergeEnabled,false);for(const key of ['actor','context','approvalRef','bindingId','accountId','profile','stepHash','permissions'])assert.equal(Object.hasOwn(response.data,key),false);assert.deepEqual(calls,[STUDIO_READ_CHANNEL]);assert.equal(Object.isFrozen(bridge),true);assert.deepEqual(Object.keys(bridge),['read']);assert.equal(Object.isFrozen(response.data),true);}finally{f.journal.close();}
});

test('request decoding rejects malformed/extra/mutation channel and enforces bounds before transport',async()=>{
 assert.deepEqual(decodeStudioRequest('{"requestId":"one","kind":"workflows","limit":5}'),{requestId:'one',kind:'workflows',limit:5});for(const text of ['[]','null','{bad','{"requestId":"one","kind":"execute","limit":1}','{"requestId":"one","kind":"workflow","runId":"run","projectId":"other"}'])assert.throws(()=>decodeStudioRequest(text));assert.throws(()=>decodeStudioRequest('x'.repeat(2049)),/TOO_LARGE/);for(const limit of [0,-1,101,1.5,NaN])assert.throws(()=>normalizeStudioRequest({requestId:'one',kind:'workflows',limit}));let calls=0;const bridge=createStudioBridge('project-fixture',async()=>{calls++;return {};});const invalid=await bridge.read({requestId:'one',kind:'merge',runId:'fake'} as unknown as StudioReadRequest);assert.equal(invalid.ok,false);assert.equal(calls,0);
});

test('trusted project scope hides foreign run and bounded list cannot override scope',async()=>{
 const f=await workflowFixture();try{const other=new StudioReadService(f.journal,'foreign-project');assert.deepEqual(other.handle({requestId:'one',kind:'workflow',runId:f.run.runId}),{requestId:'one',ok:false,code:'NOT_FOUND'});const list=other.handle({requestId:'two',kind:'workflows',limit:1});assert.equal(list.ok,true);if(list.ok&&list.kind==='workflows')assert.equal(list.data.length,0);const current=new StudioReadService(f.journal,f.run.projectId).handle({requestId:'three',kind:'workflows',limit:1});assert.equal(current.ok,true);if(current.ok&&current.kind==='workflows')assert.equal(current.data[0]?.runId,f.run.runId);assert.throws(()=>f.journal.workflows.listRuns(f.run.projectId,101));}finally{f.journal.close();}
});

test('bridge snapshots request before await and rejects wrong correlation, project and authority metadata',async()=>{
 const f=await workflowFixture();try{const service=new StudioReadService(f.journal,f.run.projectId),request={requestId:'snapshot',kind:'workflow' as const,runId:f.run.runId};let release!:(v:unknown)=>void,captured!:StudioReadRequest;const bridge=createStudioBridge(f.run.projectId,async(_c,r)=>{captured=r;return new Promise(resolve=>release=resolve);});const pending=bridge.read(request);request.runId='changed';assert.equal(captured.kind,'workflow');if(captured.kind==='workflow')assert.equal(captured.runId,f.run.runId);release(service.handle(captured));assert.equal((await pending).ok,true);
  const good=service.handle({requestId:'bad',kind:'workflow',runId:f.run.runId});if(!good.ok||good.kind!=='workflow')throw Error('EXPECTED_SUMMARY');for(const bad of [{...good,requestId:'wrong'},{...good,data:{...good.data,projectId:'foreign'}},{...good,data:{...good.data,approvalRef:'private'}},{...good,data:{...good.data,mergeEnabled:true}}]){const result=await createStudioBridge(f.run.projectId,async()=>bad).read({requestId:'bad',kind:'workflow',runId:f.run.runId});assert.deepEqual(result,{requestId:'bad',ok:false,code:'READ_FAILED'});}
 }finally{f.journal.close();}
});

test('studio reports recovering state accurately without exposing recovery receipt or source context',async()=>{
 const f=await interruptedWorkflowFixture();try{const plan=f.journal.workflows.planRecovery(f.step.executionId,'enter');const run=f.coordinator.applyRecovery(plan,recoveryReceipt(plan));const result=new StudioReadService(f.journal,run.projectId).handle({requestId:'recovery-view',kind:'workflow',runId:run.runId});assert.equal(result.ok,true);if(result.ok&&result.kind==='workflow'){assert.equal(result.data.status,'recovering');assert.equal(result.data.nodeId,'analysis');assert.equal(result.data.qaFailures,0);assert.equal(JSON.stringify(result).includes('fixture-worker-stopped'),false);assert.equal(JSON.stringify(result).includes(f.contextVersion.content.requirements),false);}}finally{await f.manager.shutdown();f.journal.close();}
});

test('service and transport failures return fixed safe errors, no raw provider/database diagnostics',async()=>{
 const f=await workflowFixture(),service=new StudioReadService(f.journal,f.run.projectId);f.journal.close();const result=service.handle({requestId:'closed',kind:'workflow',runId:f.run.runId});assert.deepEqual(result,{requestId:'closed',ok:false,code:'READ_FAILED'});const bridge=createStudioBridge('project-fixture',async()=>{throw Error('SYNTHETIC_PRIVATE_DIAGNOSTIC');});assert.deepEqual(await bridge.read({requestId:'safe',kind:'workflow',runId:randomUUID()}),{requestId:'safe',ok:false,code:'READ_FAILED'});
});
