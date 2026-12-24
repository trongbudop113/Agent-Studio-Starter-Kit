import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,mkdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {EventEmitter} from 'node:events';
import {agentReportsFixture} from '../../tests/agent-reports-helpers.ts';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {TeamConfigurationStore,StudioTeamConfigurationService,configureTeamUiHost} from '@agent-studio/studio/team-configuration-service';
import {configRequest,configData,createConfigurationBridge} from '@agent-studio/studio/team-configuration-ui';
import type {ConfigCatalog,ConfigRequest,ConfigMember} from '@agent-studio/studio/team-configuration-ui';
import {createConfigurationHandlers} from '../../apps/desktop/team-configuration.mjs';
import {StudioTeamService} from '@agent-studio/studio/team-service';
import type {TeamCatalog,TeamPreview} from '@agent-studio/studio/team-ui';

async function fixture(){
 const f=await agentReportsFixture(),root=mkdtempSync('/private/tmp/qa-phase10-'),directory=join(root,'project');mkdirSync(directory,{mode:0o700});
 const projectId=f.run.projectId,host=new StudioProjectHost(f.journal,[root]);host.register(projectId,{name:'Independent configuration project',path:directory,worktrees:[]});
 const storePath=join(root,'composition.sqlite'),store=new TeamConfigurationStore(storePath),service=new StudioTeamConfigurationService(f.journal,projectId,host,store);
 const request=(kind:'preview'|'save'='save')=>{const c=service.catalog();return {requestId:randomUUID(),kind,revision:c.revision,catalogHash:c.catalogHash,members:c.policies.filter(p=>p.purpose!=='design').map(p=>{const a=c.agents.find(a=>a.roleId===p.roleId)!;return {roleId:p.roleId,agentId:a.id,accountId:c.accounts.find(x=>x.boundAgentId===a.id)!.id,policyHash:p.hash,skillIds:p.skills.filter(s=>s.mandatory).map(s=>s.id)};})};};
 return {...f,projectId,root,directory,host,storePath,store,service,request,close:async()=>{store.close();await f.manager.shutdown();f.journal.close();}};
}
const commit=(f:Awaited<ReturnType<typeof fixture>>,request:ReturnType<Awaited<ReturnType<typeof fixture>>['request']>)=>f.service.prepare(request).commit(new AbortController().signal,()=>true);

test('Q10-01 current catalog exposes only safe metadata and scoped approved policy references',async()=>{const f=await fixture();try{
 const c=f.service.catalog(),text=JSON.stringify(c);assert.equal(c.projectId,f.projectId);assert.equal(c.runtimeReady,false);assert.equal(c.release,'BLOCKED');assert.equal(c.nativeEnabled,false);assert.equal(c.mergeEnabled,false);
 for(const forbidden of ['profileId','profile_id','approvalRef','permissions','authenticatedAt','token'])assert.equal(text.includes('"'+forbidden+'"'),false,forbidden);
 assert.equal(c.policies.length,4);for(const p of c.policies){assert.ok(c.roles.some(r=>r.id===p.roleId));assert.equal(p.hash.length,64);assert.ok(p.skills.length>0);}
 const p=f.service.read(f.request('preview'));assert.equal(p.ok,true);assert.equal((p.data as {runtimeReady:boolean}).runtimeReady,false);assert.equal(f.service.catalog().revision,0);
}finally{await f.close();}});

test('Q10-02 save is durable and idempotent while altered operation payload conflicts',async()=>{const f=await fixture();try{
 const before=f.journal.registry.listAgents().map(a=>f.journal.registry.activeBinding(a.id)),r=f.request(),receipt=commit(f,r);assert.equal(receipt.autoDispatched,false);assert.equal(receipt.revision,1);
 assert.deepEqual(f.service.lookup(r),receipt);assert.throws(()=>f.service.lookup({...r,members:r.members.map((m,i)=>i?m:{...m,skillIds:[...m.skillIds,'not-approved']})}),/CONFLICT/);
 const reopened=new TeamConfigurationStore(f.storePath);try{const service=new StudioTeamConfigurationService(f.journal,f.projectId,f.host,reopened),c=service.catalog();assert.equal(c.revision,1);assert.equal(c.current,true);assert.deepEqual(configRequest({...r,kind:'save'}).members,c.members);assert.deepEqual(service.lookup(r),receipt);}finally{reopened.close();}
 assert.deepEqual(f.journal.registry.listAgents().map(a=>f.journal.registry.activeBinding(a.id)),before);
}finally{await f.close();}});

test('Q10-03 incomplete team, cross-role Agent and unapproved skill fail without persistence',async()=>{const f=await fixture();try{
 const r=f.request(),first=r.members[0]!,other=r.members[1]!;
 for(const members of [r.members.slice(1),r.members.map((m,i)=>i?m:{...m,agentId:other.agentId}),r.members.map((m,i)=>i?m:{...m,skillIds:['unapproved']}),r.members.map((m,i)=>i?m:{...m,policyHash:'f'.repeat(64)})])assert.throws(()=>f.service.prepare({...r,members}));
 assert.equal(f.service.catalog().revision,0);assert.equal(f.service.lookup(r),undefined);assert.notEqual(first.agentId,other.agentId);
}finally{await f.close();}});

test('Q10-04 account change and project replacement during confirmation invalidate plan',async()=>{const f=await fixture();try{
 const r=f.request(),plan=f.service.prepare(r),account=f.journal.registry.getAccount(r.members[0]!.accountId);f.journal.registry.updateAccount(account.id,account.revision,{name:'Changed approved account label'});
 assert.throws(()=>plan.commit(new AbortController().signal,()=>true),/STALE/);assert.equal(f.service.catalog().revision,0);
 const next=f.request(),p=f.service.prepare(next);renameSync(f.directory,f.directory+'-old');mkdirSync(f.directory,{mode:0o700});assert.throws(()=>p.commit(new AbortController().signal,()=>true));
}finally{await f.close();}});

test('Q10-05 revision CAS and final guard prevent concurrent/stale or aborted save',async()=>{const f=await fixture();try{
 const a=f.request(),b=f.request(),pa=f.service.prepare(a),pb=f.service.prepare(b);pa.commit(new AbortController().signal,()=>true);assert.throws(()=>pb.commit(new AbortController().signal,()=>true),/STALE/);assert.equal(f.service.catalog().revision,1);
 const r=f.request(),controller=new AbortController(),p=f.service.prepare(r);controller.abort();assert.throws(()=>p.commit(controller.signal,()=>true),/STALE/);assert.equal(f.service.lookup(r),undefined);
 const next=f.request();assert.throws(()=>f.service.prepare(next).commit(new AbortController().signal,()=>false),/STALE/);assert.equal(f.service.catalog().revision,1);
}finally{await f.close();}});

test('Q10-06 strict requests reject forged authority, duplicate identities and accessor side effects',()=>{
 const base={requestId:'qa-catalog',kind:'catalog'};for(const extra of [{projectId:'other'},{authority:true},{nativeEnabled:true},{accountStatus:'ready'}])assert.throws(()=>configRequest({...base,...extra}));
 let calls=0;const raw={...base};Object.defineProperty(raw,'projectId',{enumerable:true,get(){calls++;return 'foreign';}});assert.throws(()=>configRequest(raw));assert.equal(calls,0);
 const m:ConfigMember={roleId:'role-a',agentId:'agent-a',accountId:'account-a',policyHash:'a'.repeat(64),skillIds:['approved']};assert.throws(()=>configRequest({requestId:'qa-write',kind:'save',revision:0,catalogHash:'a'.repeat(64),members:[m,m]}));
});

test('Q10-07 preload validates response correlation and refuses forged enablement',async()=>{const f=await fixture();try{
 const c=f.service.catalog(),r={requestId:'qa-bridge',kind:'catalog'} as const;assert.throws(()=>configData({...c,nativeEnabled:true},f.projectId,r));assert.throws(()=>configData({...c,projectId:'foreign'},f.projectId,r));
 const bridge=createConfigurationBridge(f.projectId,async()=>({requestId:'wrong',ok:true,data:c}));assert.equal((await bridge.readTeamConfiguration(r)).ok,false);assert.equal((await bridge.saveTeamConfiguration(r)).code,'INVALID_REQUEST');
}finally{await f.close();}});

function surface(){const contents=Object.assign(new EventEmitter(),{mainFrame:{url:'studio-app://ui/index.html'},isDestroyed:()=>false}),window=Object.assign(new EventEmitter(),{webContents:contents,isDestroyed:()=>false}),event={sender:contents,senderFrame:contents.mainFrame};return {contents,window,event};}
test('Q10-08 main rejects wrong frames/cancel/busy/navigation and exact retry avoids second confirmation',async()=>{const f=await fixture();try{
 const s=surface();let answer=0,calls=0;const handlers=createConfigurationHandlers(s.window,{service:f.service,dialogs:{async showMessageBox(){calls++;return {response:answer};}}});const r=f.request(),wire=JSON.stringify(r);
 assert.equal((await handlers.write({...s.event,senderFrame:{url:s.contents.mainFrame.url}},wire)).code,'INVALID_REQUEST');assert.equal((await handlers.write(s.event,wire)).code,'CANCELLED');assert.equal(f.service.lookup(r),undefined);
 answer=1;assert.equal((await handlers.write(s.event,wire)).ok,true);const oldCalls=calls;assert.equal((await handlers.write(s.event,wire)).ok,true);assert.equal(calls,oldCalls);
 let resolve!:(v:{response:number})=>void;const blocked=createConfigurationHandlers(s.window,{service:f.service,dialogs:{showMessageBox:()=>new Promise<{response:number}>(r=>resolve=r)}});const next=f.request(),pending=blocked.write(s.event,JSON.stringify(next));assert.equal((await blocked.write(s.event,JSON.stringify(f.request()))).code,'BUSY');s.contents.emit('did-start-navigation');resolve({response:1});assert.equal((await pending).code,'STALE');assert.equal(f.service.lookup(next),undefined);
}finally{await f.close();}});

test('Q10-09 trusted task host consumes exact saved composition and invalidates stale configuration',async()=>{const f=await fixture();try{
 const source=f.source(false),prospective=f.journal.teamRoutes!.preview(source),r=f.request();r.members=r.members.map(m=>({...m,skillIds:prospective.roles.find(p=>p.facts.roleId===m.roleId)!.selection.selected.map(s=>s.skillId)}));commit(f,r);
 const draft={id:'qa-approved-team-task',label:'QA approved task',source,alternatives:source.selections.map(s=>({roleId:s.facts.roleId,options:[{id:'approved-task-choice',label:'Approved',enrollment:s}]}))};
 const host=configureTeamUiHost(f.service,{usesJournal:j=>j===f.journal,drafts:()=>[draft]})!;assert.equal(host.usesJournal(f.journal),true);assert.equal(host.receive,undefined);assert.equal(configureTeamUiHost(f.service,undefined),undefined);
 const constrained=host.drafts(f.projectId);assert.equal(constrained.length,1);assert.equal(constrained[0]!.alternatives.length,3);const marker=constrained[0]!.source.context.knowledge.map(s=>{try{return JSON.parse(s);}catch{return null;}}).find(x=>x?.kind==='team-configuration');assert.equal(marker.revision,1);assert.equal(marker.hash,f.service.catalog().savedHash);
 assert.equal(f.journal.workflows.getProjectRun(f.projectId,source.runId),undefined);
 const role=f.journal.registry.getRole(r.members[0]!.roleId);f.journal.registry.updateRole(role.id,role.revision,{name:'Changed role'});assert.equal(f.service.catalog().current,false);assert.deepEqual(host.drafts(f.projectId),[]);
}finally{await f.close();}});

test('Q10-10 foreign policy volume does not alter current project configuration catalog',async()=>{const f=await fixture();try{
 const before=f.service.catalog();for(let i=0;i<130;i++)f.journal.taskSkills!.publish({...f.policies.analyst!.value,id:'qa-foreign-policy-'+i,projectId:'qa-foreign-project'});
 const after=f.service.catalog();assert.equal(after.policies.length,before.policies.length);assert.equal(after.catalogHash,before.catalogHash);assert.deepEqual(after.policies,before.policies);
}finally{await f.close();}});

test('Q10-11 four-role configuration keeps optional Designer and task context immutable',async()=>{const f=await fixture();try{
 const withDesign=f.source(true),withoutDesign=f.source(false),prospective=f.journal.teamRoutes!.preview(withDesign),c=f.service.catalog(),r=f.request();r.members=c.policies.map(p=>{const role=prospective.roles.find(a=>a.facts.roleId===p.roleId)!;return {roleId:p.roleId,agentId:role.facts.agentId,accountId:c.accounts.find(a=>a.boundAgentId===role.facts.agentId)!.id,policyHash:p.hash,skillIds:role.selection.selected.map(s=>s.skillId)};});commit(f,r);
 const drafts=[withDesign,withoutDesign].map((source,i)=>({id:'qa-optional-designer-'+i,label:'Approved '+i,source,alternatives:source.selections.map(s=>({roleId:s.facts.roleId,options:[{id:'approved',label:'Approved',enrollment:s}]}))})),before=JSON.stringify(drafts),constrained=f.service.constrainDrafts(drafts);
 assert.equal(constrained.length,2);assert.equal(constrained[0]!.alternatives.length,4);assert.equal(constrained[1]!.alternatives.length,3);assert.equal(JSON.stringify(drafts),before);assert.equal(f.service.catalog().members.length,4);
}finally{await f.close();}});

test('Q10-12 unbound/signed-out account remains a declared blocker and never creates binding or task',async()=>{const f=await fixture();try{
 const initial=f.request(),m=initial.members[0]!,binding=f.journal.registry.activeBinding(m.agentId)!;f.journal.registry.unbind(m.agentId,binding.id);
 const account=f.journal.registry.getAccount(m.accountId);f.journal.registry.setAccountStatus(account.id,account.revision,{status:'signed_out',authenticated:false,identityVerified:false});
 const c=f.service.catalog(),r={...initial,requestId:randomUUID(),revision:c.revision,catalogHash:c.catalogHash},preview=f.service.read({...r,kind:'preview'}).data as {blockers:string[]};assert.ok(preview.blockers.includes('ACCOUNT_NOT_VERIFIED'));assert.ok(preview.blockers.includes('ACCOUNT_BINDING_REQUIRED'));commit(f,r);assert.equal(f.journal.registry.activeBinding(m.agentId),undefined);
 const s=f.source(false),draft={id:'qa-no-binding',label:'Approved',source:s,alternatives:s.selections.map(s=>({roleId:s.facts.roleId,options:[{id:'approved',label:'Approved',enrollment:s}]}))};assert.deepEqual(f.service.constrainDrafts([draft]),[]);assert.equal(f.journal.workflows.getProjectRun(f.projectId,s.runId),undefined);
}finally{await f.close();}});

test('Q10-13 configured host traverses real team service creation and pins composition without launching worker',async()=>{const f=await fixture();try{
 const source=f.source(true),prospective=f.journal.teamRoutes!.preview(source),c=f.service.catalog(),r=f.request(),beforeRuns=f.journal.workflows.listRuns(f.projectId),beforeBindings=f.journal.registry.listAgents().map(a=>f.journal.registry.activeBinding(a.id));
 r.members=c.policies.map(p=>{const role=prospective.roles.find(a=>a.facts.roleId===p.roleId)!;return {roleId:p.roleId,agentId:role.facts.agentId,accountId:c.accounts.find(a=>a.boundAgentId===role.facts.agentId)!.id,policyHash:p.hash,skillIds:role.selection.selected.map(s=>s.skillId)};});const saved=commit(f,r);
 const draft={id:'qa-full-consumer',label:'Approved four-role task',source,alternatives:source.selections.map(s=>({roleId:s.facts.roleId,options:[{id:'approved',label:'Approved task skills',enrollment:s}]}))},host=configureTeamUiHost(f.service,{usesJournal:j=>j===f.journal,drafts:()=>[draft]})!,service=new StudioTeamService(f.journal,f.projectId,f.host,host);
 const read=service.read({requestId:'qa-actual-catalog',kind:'catalog'});assert.equal(read.ok,true);const d=(read.data as TeamCatalog).drafts[0]!;assert.ok(d);const choices=d.roles.map(role=>({roleId:role.roleId,optionId:'approved'})),preview=service.read({requestId:'qa-actual-preview',kind:'preview',draftId:d.id,draftHash:d.hash,choices});assert.equal(preview.ok,true);const p=preview.data as TeamPreview;
 const request={requestId:randomUUID(),kind:'create' as const,runId:p.runId,draftId:d.id,draftHash:d.hash,planHash:p.planHash,choices},receipt=await service.prepare(request).commit(new AbortController().signal,()=>true);assert.equal(receipt.autoDispatched,false);
 const run=f.journal.workflows.get(source.runId),created=f.journal.teamRoutes!.created(source.runId)!;assert.equal(run.revision,0);assert.equal(f.journal.workflows.inspectTask(f.projectId,run.runId)!.stepTotal,0);
 const marker=created.input.context.knowledge.map(s=>{try{return JSON.parse(s);}catch{return null;}}).find(x=>x?.kind==='team-configuration');assert.deepEqual(marker,{kind:'team-configuration',projectId:f.projectId,revision:saved.revision,hash:saved.hash});
 const enrollment=f.journal.skills!.run(run.runId)!;for(const member of r.members){const selection=enrollment.selections.find(s=>s.roleId===member.roleId)!;assert.deepEqual([...selection.skillIds].sort(),[...member.skillIds].sort());}
 assert.deepEqual(f.journal.registry.listAgents().map(a=>f.journal.registry.activeBinding(a.id)),beforeBindings);for(const old of beforeRuns)assert.deepEqual(f.journal.workflows.get(old.runId),old);
 assert.deepEqual(service.lookup(request),receipt);
 const role=f.journal.registry.getRole(r.members[0]!.roleId);f.journal.registry.updateRole(role.id,role.revision,{name:'Changed after saved run'});assert.deepEqual((service.read({requestId:'qa-stale-new-draft',kind:'catalog'}).data as TeamCatalog).drafts,[]);assert.equal(f.journal.workflows.get(run.runId).revision,0);
}finally{await f.close();}});
