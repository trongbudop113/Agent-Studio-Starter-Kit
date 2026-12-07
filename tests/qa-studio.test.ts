import test from 'node:test';
import assert from 'node:assert/strict';
import {StudioReadService,createStudioBridge,decodeStudioRequest,STUDIO_READ_CHANNEL} from '@agent-studio/studio';
import type {StudioReadRequest} from '@agent-studio/studio';
import {workflowFixture} from './workflow-persistence-helpers.ts';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
const request={requestId:'qa-read',kind:'workflow' as const,runId:'placeholder'};

for(const field of ['status','code'] as const)test('QA-ST01 transport coercible '+field+' object cannot become a valid primitive DTO field',async()=>{
 const f=await workflowFixture();try{const service=new StudioReadService(f.journal,f.run.projectId),req={...request,runId:f.run.runId},good=service.handle(req);assert.equal(good.ok,true);const bad=field==='status'?{...good,data:{...(good.ok&&good.kind==='workflow'?good.data:{}),status:{toString:()=> 'start',private:'SYNTHETIC_PRIVATE_OBJECT'}}}:{requestId:req.requestId,ok:false,code:{toString:()=> 'READ_FAILED',private:'SYNTHETIC_PRIVATE_OBJECT'}};const bridge=createStudioBridge(f.run.projectId,async()=>bad),actual=await bridge.read(req);assert.deepEqual(actual,{requestId:req.requestId,ok:false,code:'READ_FAILED'});}finally{await f.manager.shutdown();f.journal.close();}
});

test('QA-ST02 foreign project record is denied before materializing its private/corrupt state',async()=>{
 const f=await workflowFixture(),raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const v=f.journal.workflows.publish({id:'foreign-workflow',projectId:'foreign-project',version:1,approvalRef:'qa-owner',graph:f.graph},0),other=f.journal.workflows.createRun({runId:randomUUID(),projectId:v.projectId,taskId:randomUUID(),agentId:f.agent.id,workflowId:v.id,version:1,workflowHash:v.hash});raw.exec('DROP TRIGGER workflow_revisions_no_update');raw.prepare("UPDATE workflow_run_revisions SET body_json='{}' WHERE run_id=?").run(other.runId);const service=new StudioReadService(f.journal,f.run.projectId);assert.deepEqual(service.handle({...request,runId:other.runId}),{requestId:request.requestId,ok:false,code:'NOT_FOUND'});}finally{raw.close();await f.manager.shutdown();f.journal.close();}
});

test('QA-ST03 privileged/malformed requests cannot reach transport and decoder counts UTF8 bytes',async()=>{
 let calls=0;const bridge=createStudioBridge('project-fixture',async()=>{calls++;return {};});
 for(const raw of [null,[],{requestId:'x',kind:'workflow',runId:'r',channel:'execute'},{requestId:'x',kind:'workflow',runId:'r',nativeEnabled:true},{requestId:'x',kind:'workflows',limit:Infinity},{requestId:'x',kind:'workflows',limit:'1'},{requestId:'x',kind:'execute',runId:'r'},{requestId:'x',kind:'workflows',limit:1,accountId:'private'}])assert.deepEqual(await bridge.read(raw as StudioReadRequest),{requestId:null,ok:false,code:'INVALID_REQUEST'});
 assert.equal(calls,0);assert.deepEqual(Object.keys(bridge),['read']);assert.equal(Object.isFrozen(bridge),true);assert.throws(()=>decodeStudioRequest('é'.repeat(1025)),/TOO_LARGE/);
});

test('QA-ST04 foreign identities, extra authority, invalid state and duplicate or oversized list fail closed',async()=>{
 const f=await workflowFixture();try{const req={...request,runId:f.run.runId},good=new StudioReadService(f.journal,f.run.projectId).handle(req);if(!good.ok||good.kind!=='workflow')throw Error('EXPECTED_SUMMARY');
  for(const bad of [{...good,data:{...good.data,runId:'different'}},{...good,data:{...good.data,projectId:'different'}},{...good,actor:{secret:'PRIVATE'}},{...good,data:{...good.data,status:'invented'}},{...good,data:{...good.data,status:'pause',pauseReason:null}},{...good,data:{...good.data,pauseReason:{toString:()=> 'owner'}}},{...good,data:{...good.data,qaFailures:4}},{...good,data:{...good.data,nativeEnabled:true}},{...good,data:{...good.data,context:{secret:'PRIVATE'}}}])assert.deepEqual(await createStudioBridge(f.run.projectId,async()=>bad).read(req),{requestId:req.requestId,ok:false,code:'READ_FAILED'});
  for(const [limit,rows] of [[1,[good.data,good.data]],[2,[good.data,good.data]]] as const){const list={requestId:req.requestId,ok:true,kind:'workflows',data:rows};assert.deepEqual(await createStudioBridge(f.run.projectId,async()=>list).read({requestId:req.requestId,kind:'workflows',limit}),{requestId:req.requestId,ok:false,code:'READ_FAILED'});}
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('QA-ST05 getter values captured once and returned list cannot mutate journal or later views',async()=>{
 const f=await workflowFixture();try{const service=new StudioReadService(f.journal,f.run.projectId),req={...request,runId:f.run.runId},good=service.handle(req);if(!good.ok||good.kind!=='workflow')throw Error('EXPECTED_SUMMARY');let statusReads=0,requestReads=0;const raw={requestId:req.requestId,kind:'workflow',get runId(){requestReads++;return requestReads===1?req.runId:'wrong';}};const row={...good.data,get status(){statusReads++;return statusReads===1?'start':{private:'PRIVATE'};}};let channel:string|undefined;const result=await createStudioBridge(f.run.projectId,async(c,captured)=>{channel=c;assert.equal(captured.kind,'workflow');if(captured.kind==='workflow')assert.equal(captured.runId,req.runId);return {...good,data:row};}).read(raw as StudioReadRequest);assert.equal(result.ok,true);assert.equal(requestReads,1);assert.equal(statusReads,1);assert.equal(channel,STUDIO_READ_CHANNEL);
  const list=await createStudioBridge(f.run.projectId,async(_c,r)=>service.handle(r)).read({requestId:'list',kind:'workflows',limit:1});if(!list.ok||list.kind!=='workflows')throw Error('EXPECTED_LIST');assert.equal(Object.isFrozen(list.data),true);assert.equal(Object.isFrozen(list.data[0]),true);assert.throws(()=>{(list.data as unknown[]).push({});});assert.throws(()=>{(list.data[0] as unknown as {nodeId:string}).nodeId='fake';});assert.deepEqual(service.handle(req),good);
 }finally{await f.manager.shutdown();f.journal.close();}
});

test('QA-ST06 thrown accessor diagnostics are redacted at request and response boundary',async()=>{
 let calls=0;const invalid={requestId:'x',kind:'workflows',get limit(){throw Error('SYNTHETIC_PRIVATE_ACCESSOR');}};const bridge=createStudioBridge('project-fixture',async()=>{calls++;return {};});assert.deepEqual(await bridge.read(invalid as unknown as StudioReadRequest),{requestId:null,ok:false,code:'INVALID_REQUEST'});assert.equal(calls,0);
 const broken={requestId:'x',ok:false,get code(){throw Error('SYNTHETIC_PRIVATE_ACCESSOR');}};assert.deepEqual(await createStudioBridge('project-fixture',async()=>broken).read({requestId:'x',kind:'workflows',limit:1}),{requestId:'x',ok:false,code:'READ_FAILED'});
});
