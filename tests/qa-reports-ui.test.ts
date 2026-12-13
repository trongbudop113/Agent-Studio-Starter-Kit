import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {EventEmitter} from 'node:events';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {StudioReportsService} from '@agent-studio/studio/reports-service';
import {reportsRequest,decodeReports,normalizeReportsData,createReportsBridge,REPORTS_READ} from '@agent-studio/studio/reports-ui';
import type {ReportsRequest,ReportsPage,ReportDetail,ReportSummary,ReportsResponse} from '@agent-studio/studio/reports-ui';
import {agentReportsFixture} from './agent-reports-helpers.ts';
import {collect,temporary} from './helpers.ts';
// @ts-expect-error Main Electron handler tested against a synthetic untrusted IPC surface.
import {createReportsReadHandler} from '../apps/desktop/reports.mjs';

async function fixture(){
 const f=await agentReportsFixture(),root=temporary('agent-studio-qa-reports-ui-'),path=join(root,'project');mkdirSync(path,{mode:0o700});
 const host=new StudioProjectHost(f.journal,[root]);host.register(f.run.projectId,{name:'Independent report UI project',path,worktrees:[]});
 const run=f.create(false);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});const step=f.plan(run.runId,'analyst');
 await collect(f.coordinator.execute(step,'Synthetic verified handoff request'));const offer=f.offerSource(step);f.journal.handoffs!.offer(offer);const record=f.reports.publish(f.request(step.executionId));
 const service=new StudioReportsService(f.journal,run.projectId,host),request:ReportsRequest={requestId:randomUUID(),kind:'run',runId:run.runId,after:0};
 return {f,root,path,host,run,step,offer,record,service,request};
}
const close=async(f:Awaited<ReturnType<typeof agentReportsFixture>>)=>{await f.manager.shutdown();f.journal.close();};
function data<T>(r:ReportsResponse):T{assert.equal(r.ok,true);if(!r.ok)throw Error('EXPECTED_REPORT_SUCCESS');return r.data as T;}
const detailRequest=(p:ReportsPage):ReportsRequest=>{const r=p.items[0]!.report;return {requestId:randomUUID(),kind:'detail',runId:r.runId,agentId:r.agentId,executionId:r.executionId,version:r.version,hash:r.hash};};
const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value));

// Negative cases exercise the public wire/service boundary rather than reimplementing production logic.
test('QA-RUI01 strict report requests reject extra authority, accessors, invalid IDs and unsupported operations',()=>{
 const raw={requestId:'qa-read',kind:'agent',agentId:'qa-agent',after:0};assert.deepEqual(reportsRequest(raw),raw);
 for(const bad of [{...raw,projectId:'foreign'},{...raw,approvalRef:'forged'},{...raw,command:'publish'}, {...raw,after:-1},{...raw,after:1.5},{...raw,kind:'publish'},{...raw,agentId:'../outside'},null,[],Object.create(raw)])assert.throws(()=>reportsRequest(bad));
 let reads=0;const accessor={...raw};Object.defineProperty(accessor,'agentId',{enumerable:true,get(){reads++;return 'qa-agent';}});assert.throws(()=>reportsRequest(accessor));assert.equal(reads,0);
});

test('QA-RUI02 report decoder bounds UTF8 bytes and bridge invalid requests never reach transport',async()=>{
 const raw={requestId:'qa-read',kind:'agent',agentId:'qa-agent',after:0};assert.deepEqual(decodeReports(JSON.stringify(raw)),raw);assert.throws(()=>decodeReports(JSON.stringify({...raw,ignored:'ệ'.repeat(1000)})));assert.throws(()=>decodeReports({}));
 let calls=0;const bridge=createReportsBridge('qa-project',async()=>{calls++;throw Error('MUST_NOT_CALL');});const response=await bridge.readReports({...raw,publish:true});assert.equal(response.ok,false);assert.equal(calls,0);assert.equal('publishReports'in bridge,false);assert.deepEqual(Object.keys(bridge),['readReports']);
});

test('QA-RUI03 service projects immutable source identity and pins without account/profile/approval capabilities',async()=>{
 const {f,service,request,run,step}=await fixture();try{const page=data<ReportsPage>(service.read(request));assert.equal(page.items.length,1);assert.equal(page.items[0]!.report.executionId,step.executionId);assert.equal(page.items[0]!.report.runId,run.runId);
 const detail=data<ReportDetail>(service.read(detailRequest(page)));assert.equal(detail.report.agentId,f.agents.analyst);assert.equal(detail.report.kind,'analysis');assert.equal(detail.claimAuthority,'agent-narrative');assert.equal(detail.verificationAuthority,'trusted-host-offer');assert.equal(detail.pins.length,8);assert.equal(detail.criteria[0]!.status,'PASS');assert.equal(detail.tests.length,0);
 const serialized=JSON.stringify(detail);for(const forbidden of ['accountId','profileId','bindingId','approvalRef','externalSandboxVerified','sourceRoot'])assert.equal(serialized.includes('"'+forbidden+'"'),false,forbidden);
 assert.equal(f.journal.workflows.get(run.runId).state.nodeId,'analysis-review');
 }finally{await close(f);}
});

test('QA-RUI04 detail requires exact project/run/Agent/execution/version/hash without upgrading read permission',async()=>{
 const {f,service,request,run}=await fixture();try{const page=data<ReportsPage>(service.read(request)),raw=detailRequest(page);assert.equal(raw.kind,'detail');if(raw.kind!=='detail')throw Error();
 for(const bad of [{...raw,runId:randomUUID()},{...raw,agentId:f.agents.tester},{...raw,executionId:randomUUID()},{...raw,version:2},{...raw,hash:'e'.repeat(64)}])assert.throws(()=>service.read(bad));
 const other=f.create(false);assert.throws(()=>service.read({...raw,runId:other.runId}));
 const foreign=new StudioReportsService(f.journal,randomUUID(),new StudioProjectHost(f.journal,[]));assert.throws(()=>foreign.read({requestId:randomUUID(),kind:'summary',runId:run.runId}));
 const noAgentFilter=data<ReportDetail>(service.read({...raw,agentId:null}));assert.equal(noAgentFilter.report.hash,page.items[0]!.report.hash);
 }finally{await close(f);}
});

test('QA-RUI05 Agent report index follows actual admitted worker across team handoff, not root-run owner',async()=>{
 const {f,service,run,offer}=await fixture();try{
 const first=f.reports.list(run.projectId,run.runId).items[0]!.record;f.approve(run.runId,first.offerHash!);f.journal.handoffs!.decide(f.accept(run.runId));
 const step=f.plan(run.runId,'developer');await collect(f.coordinator.execute(step,'Synthetic verified handoff request'));f.journal.handoffs!.offer(f.offerSource(step));f.reports.publish(f.request(step.executionId));
 const read=(agentId:string)=>data<ReportsPage>(service.read({requestId:randomUUID(),kind:'agent',agentId,after:0}));assert.equal(read(f.agents.analyst).items.length,1);const dev=read(f.agents.developer);assert.equal(dev.items.length,1);assert.equal(dev.items[0]!.report.executionId,step.executionId);assert.equal(dev.items[0]!.report.kind,'implementation');assert.equal(read(f.agents.tester).items.length,0);assert.equal(read(f.agents.designer).items.length,0);assert.ok(offer);
 }finally{await close(f);}
});

test('QA-RUI06 revoked project directory blocks service reads and stale success is not returned',async()=>{
 const {f,service,request,root}=await fixture();try{assert.equal(service.read(request).ok,true);renameSync(root,root+'-revoked');mkdirSync(root,{mode:0o700});assert.throws(()=>service.read(request));
 }finally{await close(f);}
});

test('QA-RUI07 report callback changing project filesystem authority is rejected after the read',async()=>{
 const {f,run,root,request}=await fixture();let journal:SQLiteExecutionJournal|undefined;try{let once=false;journal=new SQLiteExecutionJournal(f.directory,{...f.options,reports:{...f.options.reports,authorize:()=>{if(!once){once=true;renameSync(root,root+'-changed');mkdirSync(root,{mode:0o700});}return {approvalRef:'qa-authority-drift'};}}});
 const service=new StudioReportsService(journal,run.projectId,new StudioProjectHost(journal,[root]));assert.throws(()=>service.read(request));assert.equal(once,true);
 }finally{journal?.close();await close(f);}
});

test('QA-RUI08 bridge rejects wrong request/project/run identities and malformed error envelopes',async()=>{
 const {f,service,request,run}=await fixture();try{const success=service.read(request);assert.equal(success.ok,true);
 for(const value of [{...success,requestId:'wrong'}, {...success,extra:true},{requestId:request.requestId,ok:false,code:'FAILED',data:{}}, {requestId:request.requestId,ok:false,code:'COMMITTED'}, {requestId:request.requestId,ok:true,data:{...data<ReportsPage>(success),projectId:randomUUID()}}]){const bridge=createReportsBridge(run.projectId,async()=>value);assert.equal((await bridge.readReports(request)).ok,false);}
 const bridge=createReportsBridge(run.projectId,async(channel,raw)=>{assert.equal(channel,REPORTS_READ);return service.read(raw);});assert.equal((await bridge.readReports(request)).ok,true);
 }finally{await close(f);}
});

test('QA-RUI09 page cursor, scope, duplicate history entries and deep/oversized responses fail closed',async()=>{
 const {f,service,request,run}=await fixture();try{const page=data<ReportsPage>(service.read(request)),first=page.items[0]!;
 for(const bad of [{...page,items:[{...first,cursor:0}]},{...page,items:[first,first]},{...page,limited:true,nextAfter:null},{...page,limited:true,nextAfter:first.cursor+1},{...page,items:[{...first,report:{...first.report,runId:randomUUID()}}]}])assert.throws(()=>normalizeReportsData(bad,run.projectId,request));
 const cycle:Record<string,unknown>={};cycle.x=cycle;assert.throws(()=>normalizeReportsData(cycle,run.projectId,request));assert.throws(()=>normalizeReportsData({...page,ignored:'ệ'.repeat(45000)},run.projectId,request));
 let accessed=0;const getter={...page};Object.defineProperty(getter,'items',{enumerable:true,get(){accessed++;return page.items;}});assert.throws(()=>normalizeReportsData(getter,run.projectId,request));assert.equal(accessed,0);
 }finally{await close(f);}
});

test('QA-RUI10 summary refuses readiness forged from analysis output, current evidence drift or approval metadata',async()=>{
 const {f,service,run}=await fixture();try{const request:ReportsRequest={requestId:randomUUID(),kind:'summary',runId:run.runId},summary=data<ReportSummary>(service.read(request));assert.equal(summary.status,'INCOMPLETE');
 assert.throws(()=>normalizeReportsData({...summary,status:'QA_STEP_VERIFIED'},run.projectId,request));assert.throws(()=>normalizeReportsData({...summary,status:'OWNER_APPROVAL_RECORDED',ownerApprovalRecorded:true},run.projectId,request));
 for(const bad of [{...summary,nativeEnabled:true},{...summary,mergeEnabled:true},{...summary,releaseStatus:'READY'},{...summary,ownerApprovalIsSigned:true}])assert.throws(()=>normalizeReportsData(bad,run.projectId,request));
 }finally{await close(f);}
});

test('QA-RUI11 detail wire rejects substituted hashes, missing pins, role confusion and false verified tests',async()=>{
 const {f,service,request,run}=await fixture();try{const raw=detailRequest(data<ReportsPage>(service.read(request))),detail=data<ReportDetail>(service.read(raw));
 for(const bad of [{...detail,report:{...detail.report,hash:'e'.repeat(64)}},{...detail,pins:detail.pins.slice(1)},{...detail,pins:[...detail.pins.slice(1),detail.pins[1]]},{...detail,roleDetails:[{label:'verdict',refs:['PASS']}]},{...detail,roleDetails:detail.roleDetails.map((r,i)=>i===0?{...r,refs:['foreign-ref']}:r)}])assert.throws(()=>normalizeReportsData(bad,run.projectId,raw));
 const testCase={id:'not-verified',command:'metadata command',environment:'fixture',expected:'done',actual:'done',exitCode:0,durationMs:1,evidenceRef:'test-ref',claimedStatus:'PASS',verifiedStatus:'PASS',verifierRef:null};assert.throws(()=>normalizeReportsData({...detail,tests:[testCase]},run.projectId,raw));
 assert.throws(()=>normalizeReportsData({...detail,verificationAuthority:'source-terminal-only'},run.projectId,raw));
 const historical=normalizeReportsData({...detail,report:{...detail.report,currentEvidence:'unavailable'}},run.projectId,raw) as ReportDetail;assert.equal(historical.report.currentEvidence,'unavailable');assert.equal(historical.criteria[0]!.status,'PASS');
 }finally{await close(f);}
});

test('QA-RUI12 paged Agent history retains immutable versions and current evidence drift cannot become readiness',async()=>{
 const {f,service,run,step,offer}=await fixture();try{for(let version=2;version<=22;version++)f.reports.publish({...f.request(step.executionId,version),risks:['Historical risk v'+version]});const request:ReportsRequest={requestId:randomUUID(),kind:'agent',agentId:f.agents.analyst,after:0};
 const first=data<ReportsPage>(service.read(request));assert.equal(first.limited,true);assert.equal(first.items.length,20);assert.ok(first.nextAfter);const second=data<ReportsPage>(service.read({...request,requestId:randomUUID(),after:first.nextAfter!}));assert.equal(second.limited,false);assert.deepEqual([...first.items,...second.items].map(i=>i.report.version),Array.from({length:22},(_,i)=>i+1));
 const ref=offer.artifacts[0]!.ref;f.artifacts.set(ref,{...f.artifacts.get(ref)!,text:'Changed after publication'});const current=data<ReportsPage>(service.read(request));assert.equal(current.items.every(i=>i.report.currentEvidence==='unavailable'),true);const summary=data<ReportSummary>(service.read({requestId:randomUUID(),kind:'summary',runId:run.runId}));assert.equal(summary.status,'BLOCKED');
 }finally{await close(f);}
});

test('QA-RUI13 IPC accepts only its main document and bounds raw wire; unavailable host returns fixed failure',async()=>{
 const contents=Object.assign(new EventEmitter(),{isDestroyed:()=>false,mainFrame:{url:'studio-app://ui/index.html'}}),window={webContents:contents,isDestroyed:()=>false},event={sender:contents,senderFrame:contents.mainFrame},wire=JSON.stringify({requestId:'qa-ipc',kind:'agent',agentId:'qa-agent',after:0});
 let calls=0;const handler=createReportsReadHandler(window,{service:{read:(r:ReportsRequest)=>{calls++;return {requestId:r.requestId,ok:false,code:'UNAVAILABLE'};}}});assert.equal((await handler(event,wire)).code,'UNAVAILABLE');assert.equal(calls,1);
 for(const bad of [{sender:{},senderFrame:contents.mainFrame},{sender:contents,senderFrame:{url:'studio-app://ui/index.html'}},{sender:contents,senderFrame:{url:'https://outside.invalid'}},null]){assert.equal((await handler(bad,wire)).code,'INVALID_REQUEST');}assert.equal(calls,1);
 assert.equal((await handler(event,'x'.repeat(2049))).code,'INVALID_REQUEST');contents.mainFrame.url='studio-app://ui/other.html';assert.equal((await handler(event,wire)).code,'INVALID_REQUEST');assert.equal(calls,1);
});

test('QA-RUI14 report UI is unavailable on a legacy journal without implicitly opening schema29',async()=>{
 const {f,root}=await fixture();let journal:SQLiteExecutionJournal|undefined;try{const directory=temporary('agent-studio-qa-report-legacy-');journal=new SQLiteExecutionJournal(directory);const path=join(root,'legacy');mkdirSync(path,{mode:0o700});const host=new StudioProjectHost(journal,[root]);host.register('legacy-report-project',{name:'Legacy project',path,worktrees:[]});
 const service=new StudioReportsService(journal,'legacy-report-project',host);const response=service.read({requestId:'legacy-read',kind:'agent',agentId:'legacy-agent',after:0});assert.equal(response.ok,false);if(response.ok)throw Error();assert.equal(response.code,'UNAVAILABLE');assert.equal(journal.reports,undefined);
 }finally{journal?.close();await close(f);}
});

test('QA-RUI15 terminal auth failure report displays NOT_RUN/current terminal-only instead of verified completion',async()=>{
 const {f,service}=await fixture();try{const run=f.create(false);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});const step=f.plan(run.runId,'analyst'),original=f.fake.execute.bind(f.fake);f.fake.execute=async function*(request){for await(const event of original(request))yield event.type==='completed'?{...event,type:'error',code:'AUTH_REQUIRED'} as never:event;};
 await collect(f.coordinator.execute(step,'Synthetic verified handoff request'));f.reports.publish(f.request(step.executionId));const page=data<ReportsPage>(service.read({requestId:randomUUID(),kind:'run',runId:run.runId,after:0})),detail=data<ReportDetail>(service.read(detailRequest(page)));assert.equal(detail.report.currentEvidence,'terminal-only');assert.equal(detail.report.executionState,'paused_auth');assert.equal(detail.verificationAuthority,'source-terminal-only');assert.equal(detail.offerHash,null);assert.equal(detail.criteria.every(c=>c.status==='NOT_RUN'&&c.verifierRef===null),true);const summary=data<ReportSummary>(service.read({requestId:randomUUID(),kind:'summary',runId:run.runId}));assert.notEqual(summary.status,'QA_STEP_VERIFIED');assert.notEqual(summary.status,'OWNER_APPROVAL_RECORDED');
 }finally{await close(f);}
});

test('QA-RUI16 repository read authority stays default-deny behind an otherwise registered project host',async()=>{
 const {f,run,root}=await fixture();let journal:SQLiteExecutionJournal|undefined;try{journal=new SQLiteExecutionJournal(f.directory,{...f.options,reports:{}});const service=new StudioReportsService(journal,run.projectId,new StudioProjectHost(journal,[root]));
 for(const raw of [{requestId:randomUUID(),kind:'run',runId:run.runId,after:0},{requestId:randomUUID(),kind:'agent',agentId:f.agents.analyst,after:0},{requestId:randomUUID(),kind:'summary',runId:run.runId}])assert.throws(()=>service.read(raw),/AUTHORITY_UNAVAILABLE/);
 }finally{journal?.close();await close(f);}
});
