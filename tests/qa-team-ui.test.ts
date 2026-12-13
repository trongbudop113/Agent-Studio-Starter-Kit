import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,mkdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {EventEmitter} from 'node:events';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {StudioTeamService} from '@agent-studio/studio/team-service';
import type {TeamDraft,TeamUiHost} from '@agent-studio/studio/team-service';
// @ts-expect-error Electron main handler is exercised against a synthetic event surface.
import {createTeamHandlers} from '../apps/desktop/team.mjs';
import {agentReportsFixture} from './agent-reports-helpers.ts';
import {collect} from './helpers.ts';
import {teamReadRequest,teamWriteRequest,decodeTeam,normalizeTeamData,normalizeTeamReceipt,createTeamBridge} from '@agent-studio/studio/team-ui';
import type {TeamReadRequest,TeamWriteRequest,TeamPreview,TeamHandoff} from '@agent-studio/studio/team-ui';

const close=async(f:Awaited<ReturnType<typeof agentReportsFixture>>)=>{await f.manager.shutdown();f.journal.close();};

test('QA-TUI01 prospective skill/routing preview verifies four actual roles and context without creating a run',async()=>{
 const f=await agentReportsFixture();try{const source=f.source(true),routes=f.journal.teamRoutes!,preview=routes.preview(source);
 assert.equal(preview.roles.length,4);assert.equal(f.journal.workflows.getProjectRun(source.projectId,source.runId),undefined);
 const designer=preview.roles.find(r=>r.name==='designer')!;assert.equal(designer.facts.agentId,f.agents.designer);
 assert.equal(designer.policy.purpose,'design');assert.equal(designer.sources.length,4);assert.ok(designer.selection.selected.some(s=>s.skillId==='designer-base'));
 assert.equal(designer.selection.decisions.every(d=>d.evidenceStatus==='unmeasured'),true);
 assert.throws(()=>routes.preview({...source,selections:source.selections.map(s=>s.facts.agentId===f.agents.designer?{...s,facts:{...s.facts,sources:s.facts.sources.filter(c=>c.kind!=='design-system')}}:s)}),/CONTEXT|REQUIRED/);
 assert.equal(f.journal.workflows.getProjectRun(source.projectId,source.runId),undefined);
 }finally{await close(f);}
});

test('QA-TUI02 preview rejects cross-project facts, source drift and wrong Agent membership',async()=>{
 const f=await agentReportsFixture();try{const source=f.source(false),routes=f.journal.teamRoutes!,selection=source.selections[0]!;
 assert.throws(()=>routes.preview({...source,selections:source.selections.map((s,i)=>i===0?{...s,facts:{...s.facts,projectId:randomUUID()}}:s)}));
 assert.throws(()=>routes.preview({...source,members:{...source.members,analyst:{...source.members.analyst,agentId:f.agents.developer}}}));
 const ref=selection.facts.sources[0]!.ref,stored=f.sources.get(ref)!;f.sources.set(ref,{...stored,text:stored.text+' changed'});
 assert.throws(()=>routes.preview(source),/CONTEXT|MISMATCH/);assert.equal(f.journal.workflows.getProjectRun(source.projectId,source.runId),undefined);
 }finally{await close(f);}
});

test('QA-TUI03 before-commit stale guard rolls back whole routed creation and rejects asynchronous guards',async()=>{
 const f=await agentReportsFixture();try{const routes=f.journal.teamRoutes!,source=f.source(false);
 assert.throws(()=>routes.create(source,()=>{throw Error('QA_STALE_PROJECT');}),/QA_STALE_PROJECT/);
 assert.equal(f.journal.workflows.getProjectRun(source.projectId,source.runId),undefined);
 assert.throws(()=>routes.create(source,async()=>{}),/GUARD|ASYNC|COMMIT/);
 assert.equal(f.journal.workflows.getProjectRun(source.projectId,source.runId),undefined);
 const run=routes.create(source);assert.equal(run.runId,source.runId);const recorded=routes.created(source.runId)!;assert.ok(recorded);
 assert.equal(routes.create(source).runId,source.runId);
 }finally{await close(f);}
});

test('QA-TUI04 recorded handoff decisions survive new offer and artifact drift without renewing current admission',async()=>{
 const f=await agentReportsFixture();try{const run=f.create(false);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});
 const analysis=f.plan(run.runId,'analyst');await collect(f.coordinator.execute(analysis,'Synthetic verified handoff request'));const offered=f.offerSource(analysis),hash=f.journal.handoffs!.offer(offered);f.approve(run.runId,hash);
 const request=f.accept(run.runId);const receipt=f.journal.handoffs!.decide(request);const recorded=f.journal.handoffs!.decision(run.runId,request.requestId)!;
 assert.equal(recorded.request.requestId,request.requestId);assert.equal(recorded.request.offerHash,request.offerHash);
 const dev=f.plan(run.runId,'developer');await collect(f.coordinator.execute(dev,'Synthetic verified handoff request'));f.journal.handoffs!.offer(f.offerSource(dev));
 const artifact=offered.artifacts[0]!.ref;f.artifacts.set(artifact,{...f.artifacts.get(artifact)!,text:'Changed historical artifact'});
 assert.deepEqual(f.journal.handoffs!.decision(run.runId,request.requestId),recorded);assert.ok(receipt);
 assert.equal(f.journal.handoffs!.decision(run.runId,'unrecorded-request'),undefined);
 }finally{await close(f);}
});

const h='a'.repeat(64),project='qa-team-project';
const baseChoices=[{roleId:'role-a',optionId:'option-a'},{roleId:'role-b',optionId:'option-b'},{roleId:'role-c',optionId:'option-c'}];
const previewRequest:Extract<TeamReadRequest,{kind:'preview'}>={requestId:'qa-preview',kind:'preview',draftId:'draft-a',draftHash:h,choices:baseChoices};
function previewWire():TeamPreview{return {projectId:project,draftId:'draft-a',draftHash:h,runId:'run-a',planHash:h,objective:'Keep approved objective',designRequired:false,designReason:'Backend-only task',roles:baseChoices.map((c,i)=>({roleId:c.roleId,agentId:'agent-'+i,roleName:'Role '+i,agentName:'Agent '+i,purpose:['analysis','development','qa'][i]!,policyId:'policy-'+i,policyVersion:1,policyHash:h,profileHash:h,catalogHash:h,instructionBytes:10,selected:[{skillId:'skill-'+i,version:1,hash:h}],decisions:[{skillId:'skill-'+i,selected:true,mandatory:true,reason:'policy-fit',evidenceStatus:'unmeasured'}],sources:[{kind:'requirements',ref:'requirements-'+i,revision:1,sha256:h}]}))};}
function handoffWire():TeamHandoff{return {projectId:project,runId:'run-a',revision:3,status:'available',deliveryHash:h,offerHash:h,recipientAgentId:'agent-next',sourceAgentId:'agent-source',objective:'Keep approved objective',nextNodeId:'development',criteria:[{id:'AC01',status:'PASS',verifierRef:'verifier-a'}],artifacts:[{ref:'artifact-a',sha256:h,kind:'artifact',text:'Bounded actual source text'}],blockers:[],nextActions:['review-before-work'],canAccept:true,canReject:true,rejections:0,latest:null};}

test('QA-TUI05 fixed team requests reject renderer authority, unknown fields, getters and duplicate role choices',()=>{
 assert.deepEqual(teamReadRequest(previewRequest),previewRequest);
 for(const extra of [{projectId:'foreign'},{authority:'forged'},{permissions:{write:'allow'}},{facts:{}},{readback:{}},{policyHash:h}])assert.throws(()=>teamReadRequest({...previewRequest,...extra}));
 assert.throws(()=>teamReadRequest({...previewRequest,choices:[baseChoices[0],baseChoices[0],baseChoices[2]]}));
 let getters=0;const raw={requestId:'getter',kind:'catalog'};Object.defineProperty(raw,'projectId',{enumerable:true,get(){getters++;return project;}});assert.throws(()=>teamReadRequest(raw));assert.equal(getters,0);
 const request:TeamWriteRequest={requestId:'decision-a',kind:'decide',runId:'run-a',revision:3,deliveryHash:h,decision:'accept',reason:'Review exact payload'};
 assert.deepEqual(teamWriteRequest(request),request);assert.throws(()=>teamWriteRequest({...request,recipientAgentId:'forged-agent'}));assert.throws(()=>teamWriteRequest({...request,readback:{deliveryHash:h}}));
 assert.throws(()=>decodeTeam('x'.repeat(8193)));assert.throws(()=>decodeTeam(JSON.stringify({...request,reason:'é'.repeat(5000)}),true));
});

test('QA-TUI06 team wire enforces scope/correlation and never accepts forged dispatch or owner identity receipt',async()=>{
 const source=previewWire();assert.deepEqual(normalizeTeamData(source,project,previewRequest),source);
 assert.throws(()=>normalizeTeamData({...source,projectId:'foreign'},project,previewRequest));assert.throws(()=>normalizeTeamData({...source,draftHash:'b'.repeat(64)},project,previewRequest));
 const request:TeamWriteRequest={requestId:'write-a',kind:'create',runId:'run-a',draftId:'draft-a',draftHash:h,planHash:h,choices:baseChoices},receipt={projectId:project,runId:'run-a',requestId:'write-a',hash:h,kind:'create',decision:null,historical:true,autoDispatched:false};
 assert.deepEqual(normalizeTeamReceipt(receipt,project,request),receipt);assert.throws(()=>normalizeTeamReceipt({...receipt,autoDispatched:true},project,request));assert.throws(()=>normalizeTeamReceipt({...receipt,ownerVerified:true},project,request));
 const bridge=createTeamBridge(project,async()=>({requestId:'wrong-request',ok:true,data:source}));const failed=await bridge.readTeam(previewRequest);assert.equal(failed.ok,false);if(failed.ok)throw Error();assert.equal(failed.code,'FAILED');
});

test('QA-TUI07 available handoff wire requires actual content/criteria and owner-review cannot grant Agent actions',()=>{
 const request:TeamReadRequest={requestId:'read-handoff',kind:'handoff',runId:'run-a'},wire=handoffWire();assert.deepEqual(normalizeTeamData(wire,project,request),wire);
 assert.throws(()=>normalizeTeamData({...wire,runId:'foreign'},project,request));assert.throws(()=>normalizeTeamData({...wire,recipientAgentId:null},project,request));
 assert.throws(()=>normalizeTeamData({...wire,criteria:[]},project,request));assert.throws(()=>normalizeTeamData({...wire,artifacts:[]},project,request));
 assert.throws(()=>normalizeTeamData({...wire,status:'owner-review',recipientAgentId:null},project,request));
 assert.throws(()=>normalizeTeamData({...wire,criteria:[{id:'AC01',status:'PASS',verifierRef:null}]},project,request));
});

test('QA-TUI08 skill preview wire rejects incomplete required context, mismatched selected decisions and invented measured skill claims',()=>{
 const source=previewWire();assert.throws(()=>normalizeTeamData({...source,roles:source.roles.map((r,i)=>i===0?{...r,sources:[]}:r)},project,previewRequest));
 assert.throws(()=>normalizeTeamData({...source,roles:source.roles.map((r,i)=>i===0?{...r,decisions:[{...r.decisions[0]!,selected:false,mandatory:false,reason:'permissions'}]}:r)},project,previewRequest));
 assert.throws(()=>normalizeTeamData({...source,roles:source.roles.map((r,i)=>i===0?{...r,decisions:[{...r.decisions[0]!,evidenceStatus:'best-in-world'}]}:r)},project,previewRequest));
 assert.throws(()=>normalizeTeamData({...source,roles:[source.roles[0],source.roles[0],source.roles[2]]},project,previewRequest));
});

type ReadDelivery=Parameters<NonNullable<TeamUiHost['receive']>>[0];
type ReadResult=Awaited<ReturnType<NonNullable<TeamUiHost['receive']>>>;
const readback=(d:ReadDelivery)=>({deliveryHash:d.hash,offerHash:d.offerHash,recipientAgentId:d.recipientAgentId,requirementsHash:d.requirementsHash,decisionsHash:d.decisionsHash,objective:d.objective,completedCriteria:[...d.completedCriteria].sort(),pendingCriteria:[...d.pendingCriteria].sort(),nextNodeId:d.nextNodeId});
async function uiFixture(design=false){
 const f=await agentReportsFixture(),root=mkdtempSync('/private/tmp/qa-team-ui-project-'),directory=join(root,'project');mkdirSync(directory,{mode:0o700});
 const projectHost=new StudioProjectHost(f.journal,[root]);projectHost.register(f.run.projectId,{name:'QA team UI project',path:directory,worktrees:[]});
 const source=f.source(design),draft:TeamDraft={id:'qa-approved-draft',label:'QA approved skill choices',source,alternatives:source.selections.map(s=>({roleId:s.facts.roleId,options:[{id:'ui',label:'Approved UI bundle',enrollment:s},{id:'backend',label:'Approved backend bundle',enrollment:{...s,facts:{...s.facts,taskTags:['backend']}}}]}))};
 const state:{drafts:TeamDraft[];reads:number;closed:boolean;receive:(d:ReadDelivery,s:AbortSignal)=>Promise<unknown>}={drafts:[draft],reads:0,closed:false,receive:async d=>({agentId:d.recipientAgentId!,sessionRef:'qa-read-session',readOnly:true,readback:readback(d)})};
 const host:TeamUiHost={usesJournal:j=>j===f.journal,drafts:()=>state.drafts,receive:async(d,s)=>{state.reads++;assert.equal(Object.hasOwn(d,'expectedReadback'),false);return await state.receive(d,s) as ReadResult;}};
 const service=new StudioTeamService(f.journal,f.run.projectId,projectHost,host);
 const createRequest=()=>{const catalog=service.read({requestId:'qa-catalog',kind:'catalog'});if(!catalog.ok)throw Error();const d=(catalog.data as import('@agent-studio/studio/team-ui').TeamCatalog).drafts[0]!,choices=d.roles.map(r=>({roleId:r.roleId,optionId:'ui'}));const preview=service.read({requestId:'qa-choice-preview',kind:'preview',draftId:d.id,draftHash:d.hash,choices});if(!preview.ok)throw Error();const p=preview.data as TeamPreview;return {requestId:randomUUID(),kind:'create' as const,draftId:d.id,draftHash:d.hash,runId:p.runId,planHash:p.planHash,choices};};
 const handoff=async()=>{const run=f.create(design);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});const step=f.plan(run.runId,'analyst');await collect(f.coordinator.execute(step,'Synthetic verified handoff request'));const offer=f.offerSource(step),hash=f.journal.handoffs!.offer(offer);f.approve(run.runId,hash);return {run,step,offer};};
 const decision=(runId:string,mode:'accept'|'reject'='accept')=>{const view=service.read({requestId:randomUUID(),kind:'handoff',runId});if(!view.ok)throw Error();const d=view.data as TeamHandoff;return {requestId:randomUUID(),kind:'decide' as const,runId,revision:d.revision,deliveryHash:d.deliveryHash!,decision:mode,reason:mode==='accept'?'Read exact source payload':'Criterion needs correction'};};
 return {...f,f,root,directory,dbDirectory:f.directory,projectHost,draft,state,host,service,createRequest,handoff,decision,close:async()=>{if(!state.closed)await close(f);}};
}

test('QA-TUI09 confirmed skill creation is atomic and semantically identical key order is an exact retry',async()=>{
 const f=await uiFixture(true);try{const request=f.createRequest(),receipt=await f.service.prepare(request).commit(new AbortController().signal,()=>true);
 assert.equal(receipt.autoDispatched,false);assert.equal(f.journal.workflows.get(request.runId).revision,0);assert.equal(f.journal.workflows.inspectTask(f.run.projectId,request.runId)!.stepTotal,0);assert.equal(f.state.reads,0);
 assert.deepEqual(f.service.lookup(request),receipt);
 const reordered=Object.fromEntries(Object.entries(request).reverse());assert.deepEqual(f.service.lookup(reordered),receipt);
 assert.throws(()=>f.service.lookup({...request,choices:request.choices.map((c,i)=>i===0?{...c,optionId:'backend'}:c)}),/CONFLICT/);
 }finally{await f.close();}
});

test('QA-TUI10 accept requires actual exact recipient read-only session and records it durably without dispatch',async()=>{
 const f=await uiFixture();try{const {run}=await f.handoff();
 for(const bad of ['agent','write','readback'] as const){f.state.receive=async d=>({agentId:bad==='agent'?f.agents.analyst:d.recipientAgentId,sessionRef:'qa-bad-'+bad,readOnly:bad!=='write',readback:bad==='readback'?{...readback(d),objective:'Invented objective'}:readback(d)});const request=f.decision(run.runId);await assert.rejects(f.service.prepare(request).commit(new AbortController().signal,()=>true));assert.equal(f.journal.handoffs!.decision(run.runId,request.requestId),undefined);}
 f.state.receive=async d=>({agentId:d.recipientAgentId,sessionRef:'qa-good-session',readOnly:true,readback:readback(d)});const request=f.decision(run.runId),receipt=await f.service.prepare(request).commit(new AbortController().signal,()=>true),reads=f.state.reads,record=f.journal.handoffs!.decision(run.runId,request.requestId)!;
 assert.equal(record.request.readbackSession!.actorId,f.agents.developer);assert.equal(record.request.readbackSession!.sessionRef,'qa-good-session');assert.equal(record.request.readbackSession!.readOnly,true);assert.equal(receipt.autoDispatched,false);
 assert.deepEqual(f.service.lookup(request),receipt);assert.equal(f.state.reads,reads);assert.equal(f.journal.workflows.inspectTask(f.run.projectId,run.runId)!.stepTotal,1);
 const view=f.service.read({requestId:'after-accept',kind:'handoff',runId:run.runId});assert.equal(view.ok,true);if(!view.ok)throw Error();assert.equal((view.data as TeamHandoff).canAccept,false);assert.equal((view.data as TeamHandoff).latest!.sessionRef,'qa-good-session');
 }finally{await f.close();}
});

test('QA-TUI11 reject does not forge recipient readback and bounded rejection blocks later admission',async()=>{
 const f=await uiFixture();try{const {run}=await f.handoff();const noReceiver:TeamUiHost={usesJournal:j=>j===f.journal,drafts:()=>[f.draft]},service=new StudioTeamService(f.journal,f.run.projectId,f.projectHost,noReceiver);
 for(let i=0;i<3;i++){const request=f.decision(run.runId,'reject');await service.prepare(request).commit(new AbortController().signal,()=>true);assert.equal(f.journal.handoffs!.decision(run.runId,request.requestId)!.request.readbackSession,undefined);}
 const view=service.read({requestId:'after-rejects',kind:'handoff',runId:run.runId});assert.equal(view.ok,true);if(!view.ok)throw Error();assert.equal((view.data as TeamHandoff).rejections,3);assert.equal((view.data as TeamHandoff).canAccept,false);assert.equal((view.data as TeamHandoff).canReject,false);assert.equal(f.state.reads,0);
 assert.throws(()=>f.plan(run.runId,'developer'),/READBACK|OWNER/);const retry=f.decision(run.runId,'reject');await assert.rejects(Promise.resolve().then(()=>service.prepare(retry).commit(new AbortController().signal,()=>true)),/OWNER|STALE/);assert.equal(f.journal.handoffs!.decision(run.runId,retry.requestId),undefined);
 }finally{await f.close();}
});

test('QA-TUI12 abort or source artifact drift while waiting for recipient cannot write acceptance',async()=>{
 const f=await uiFixture();try{const {run,offer}=await f.handoff();let release:(v:unknown)=>void=()=>{},delivery:ReadDelivery|undefined;
 f.state.receive=async d=>{delivery=d;return await new Promise(r=>release=r);};let request=f.decision(run.runId),controller=new AbortController(),pending=f.service.prepare(request).commit(controller.signal,()=>true);assert.ok(delivery);controller.abort('qa-navigation');release({agentId:delivery!.recipientAgentId,sessionRef:'qa-aborted-session',readOnly:true,readback:readback(delivery!)});await assert.rejects(pending,/STALE/);assert.equal(f.journal.handoffs!.decision(run.runId,request.requestId),undefined);
 request=f.decision(run.runId);controller=new AbortController();pending=f.service.prepare(request).commit(controller.signal,()=>true);const artifact=offer.artifacts[0]!.ref;f.artifacts.set(artifact,{...f.artifacts.get(artifact)!,text:'Changed while readback awaited'});release({agentId:delivery!.recipientAgentId,sessionRef:'qa-stale-session',readOnly:true,readback:readback(delivery!)});await assert.rejects(pending,/MISMATCH|CHANGED|STALE/);assert.equal(f.journal.handoffs!.decision(run.runId,request.requestId),undefined);
 }finally{await f.close();}
});

test('QA-TUI13 project revocation or changed approved draft after prepare rolls back create',async()=>{
 const f=await uiFixture();try{let request=f.createRequest(),plan=f.service.prepare(request);f.state.drafts=[{...f.draft,label:'Changed approval option'}];await assert.rejects(plan.commit(new AbortController().signal,()=>true),/STALE/);assert.equal(f.journal.workflows.getProjectRun(f.run.projectId,request.runId),undefined);
 f.state.drafts=[f.draft];request=f.createRequest();plan=f.service.prepare(request);renameSync(f.directory,f.directory+'-moved');try{await assert.rejects(plan.commit(new AbortController().signal,()=>true));}finally{renameSync(f.directory+'-moved',f.directory);}assert.equal(f.journal.workflows.getProjectRun(f.run.projectId,request.runId),undefined);
 }finally{await f.close();}
});

test('QA-TUI14 recorded create receipt survives reopen and changed draft without reapplying selection',async()=>{
 const f=await uiFixture();let reopened:SQLiteExecutionJournal|undefined;try{const request=f.createRequest(),receipt=await f.service.prepare(request).commit(new AbortController().signal,()=>true);await f.manager.shutdown();f.journal.close();f.state.closed=true;
 reopened=new SQLiteExecutionJournal(f.dbDirectory,f.options);const host:TeamUiHost={usesJournal:j=>j===reopened,drafts:()=>[],receive:async()=>{throw Error('Unexpected repeated recipient work');}},service=new StudioTeamService(reopened,f.run.projectId,new StudioProjectHost(reopened,[f.root]),host);
 assert.deepEqual(service.lookup(request),receipt);assert.equal(reopened.workflows.get(request.runId).revision,0);assert.equal(reopened.workflows.inspectTask(f.run.projectId,request.runId)!.stepTotal,0);
 }finally{reopened?.close();await f.close();}
});

test('QA-TUI15 native confirmation lifetime, foreign frame, cancellation and busy cannot commit',async()=>{
 const f=await uiFixture();try{const request=f.createRequest(),contents=Object.assign(new EventEmitter(),{isDestroyed:()=>false,mainFrame:{url:'studio-app://ui/index.html'}}),window=Object.assign(new EventEmitter(),{webContents:contents,isDestroyed:()=>false}),event={sender:contents,senderFrame:contents.mainFrame};let release:(v:unknown)=>void=()=>{},calls=0,now=0;
 const handlers=createTeamHandlers(window,{service:f.service,dialogs:{showMessageBox:()=>{calls++;return new Promise(r=>release=r);}},now:()=>now}),wire=JSON.stringify(request);
 assert.equal((await handlers.write({sender:{},senderFrame:contents.mainFrame},wire)).code,'INVALID_REQUEST');assert.equal(calls,0);
 let pending=handlers.write(event,wire);assert.equal(calls,1);assert.equal((await handlers.write(event,wire)).code,'BUSY');contents.emit('did-navigate-in-page');release({response:1});assert.equal((await pending).code,'STALE');assert.equal(f.journal.workflows.getProjectRun(f.run.projectId,request.runId),undefined);
 pending=handlers.write(event,wire);release({response:0});assert.equal((await pending).code,'CANCELLED');assert.equal(f.journal.workflows.getProjectRun(f.run.projectId,request.runId),undefined);
 pending=handlers.write(event,wire);now=120001;release({response:1});assert.equal((await pending).code,'STALE');assert.equal(f.journal.workflows.getProjectRun(f.run.projectId,request.runId),undefined);
 }finally{await f.close();}
});

test('QA-TUI16 source drift in enrollment authority callback cannot commit a stale confirmed team',async()=>{
 const f=await uiFixture();let journal:SQLiteExecutionJournal|undefined;try{const ref=f.draft.source.selections[0]!.facts.sources[0]!.ref,original=f.sources.get(ref)!;let changed=false;
 journal=new SQLiteExecutionJournal(f.f.directory,{...f.options,taskSkills:{...f.options.taskSkills,authorize:plan=>{if(plan.kind==='enroll'&&!changed){changed=true;f.sources.set(ref,{...original,text:original.text+' changed during approval'});}return {approvalRef:'qa-source-drift-grant'};}}});
 const host:TeamUiHost={usesJournal:j=>j===journal,drafts:()=>[f.draft]},service=new StudioTeamService(journal,f.run.projectId,new StudioProjectHost(journal,[f.root]),host),catalog=service.read({requestId:'qa-drift-catalog',kind:'catalog'});if(!catalog.ok)throw Error();const draft=(catalog.data as import('@agent-studio/studio/team-ui').TeamCatalog).drafts[0]!,choices=draft.roles.map(r=>({roleId:r.roleId,optionId:'ui'})),preview=service.read({requestId:'qa-drift-preview',kind:'preview',draftId:draft.id,draftHash:draft.hash,choices});if(!preview.ok)throw Error();const p=preview.data as TeamPreview,request={requestId:'qa-source-drift-create',kind:'create',draftId:draft.id,draftHash:draft.hash,runId:p.runId,planHash:p.planHash,choices};
 await assert.rejects(service.prepare(request).commit(new AbortController().signal,()=>true),/STALE|CHANGED|MISMATCH/);assert.equal(changed,true);assert.equal(journal.workflows.getProjectRun(f.run.projectId,p.runId),undefined);
 }finally{journal?.close();await f.close();}
});
