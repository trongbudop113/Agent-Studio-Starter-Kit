import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdirSync,renameSync,chmodSync} from 'node:fs';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {createProjectRegistrationBridge,decodeProjectRegistrationRequest,normalizeProjectRegistrationRequest,STUDIO_REGISTER_PROJECT_CHANNEL} from '@agent-studio/studio/project-registration';
import {projectFixture} from './projects-helpers.ts';
// @ts-expect-error Main policy module deliberately has no Electron runtime import.
import {createProjectRegistrationHandler} from '../apps/desktop/project-registration.mjs';
const url='studio-app://ui/index.html';
function deferred<T>(){let resolve!:(value:T)=>void;const promise=new Promise<T>(r=>resolve=r);return {promise,resolve};}
function fixture(){
 let destroyed=false,time=0,commits=0,pickers=0,confirms=0,registered=false;
 const frame={url},contents=Object.assign(new EventEmitter(),{mainFrame:frame,isDestroyed:()=>destroyed});
 const window=Object.assign(new EventEmitter(),{webContents:contents,isDestroyed:()=>destroyed});
 const event={sender:contents,senderFrame:frame},view=()=>({projectId:'project',registration:registered?'registered':'unregistered',name:registered?'Project':null,worktrees:[]});
 const host={view,canRegister:()=>!registered,prepareRegistration:(_p:string,source:{name:string;path:string})=>({name:source.name,path:source.path,commit:()=>{commits++;registered=true;}})};
 const dialogs={showOpenDialog:async(..._args:unknown[])=>{pickers++;return {canceled:false,filePaths:['/private/synthetic/project']};},showMessageBox:async(..._args:unknown[])=>{confirms++;return {response:1};}};
 const handler=createProjectRegistrationHandler(window,{projectId:'project',host,dialogs,now:()=>time});
 return {window,contents,frame,event,host,dialogs,handler,wire:JSON.stringify({requestId:'register',name:'Project'}),commits:()=>commits,pickers:()=>pickers,confirms:()=>confirms,expire:()=>time=120001,destroy:()=>{destroyed=true;}};
}
test('registration request exact bounded primitive schema, no renderer path/root/project/command',()=>{
 assert.deepEqual(normalizeProjectRegistrationRequest({requestId:'register',name:'Dự án'}),{requestId:'register',name:'Dự án'});
 for(const name of ['', ' space','space ','x'.repeat(129),'a\nb','a\u202eb','\ud800'])assert.throws(()=>normalizeProjectRegistrationRequest({requestId:'register',name}));
 for(const extra of ['path','projectId','approvedRoots','worktrees','command'])assert.throws(()=>normalizeProjectRegistrationRequest({requestId:'register',name:'Project',[extra]:'foreign'}));
 for(const wire of ['null','[]','{}','x'.repeat(2049),'é'.repeat(1025)])assert.throws(()=>decodeProjectRegistrationRequest(wire));
});
test('registration bridge snapshots request, verifies response scope/name/correlation and freezes DTO',async()=>{
 const gate=deferred<unknown>(),request={requestId:'register',name:'Project'};let captured:unknown;
 const bridge=createProjectRegistrationBridge('project',async(channel,r)=>{assert.equal(channel,STUDIO_REGISTER_PROJECT_CHANNEL);captured=r;return gate.promise;});
 const pending=bridge.registerProject(request);request.name='Changed';assert.deepEqual(captured,{requestId:'register',name:'Project'});
 const data={projectId:'project',registration:'registered',name:'Project',worktrees:[]};gate.resolve({requestId:'register',ok:true,data});const result=await pending;assert.equal(result.ok,true);if(result.ok)assert.equal(Object.isFrozen(result.data.worktrees),true);
 for(const forged of [{requestId:'other',ok:true,data},{requestId:'register',ok:true,data:{...data,path:'/private/synthetic'}},{requestId:'register',ok:true,data:{...data,projectId:'foreign'}},{requestId:'register',ok:true,data:{...data,name:'Changed'}},{requestId:'register',ok:false,code:'PRIVATE_ERROR'}])assert.deepEqual(await createProjectRegistrationBridge('project',async()=>forged).registerProject({requestId:'register',name:'Project'}),{requestId:'register',ok:false,code:'REGISTRATION_FAILED'});
});
test('registration handler rejects foreign/subframe/destroyed/malformed requests before native dialogs',async()=>{
 const f=fixture();for(const e of [null,{sender:{},senderFrame:f.frame},{sender:f.contents,senderFrame:{url}}])assert.equal((await f.handler(e,f.wire)).code,'INVALID_REQUEST');
 for(const wire of ['{}','x'.repeat(2049),JSON.stringify({requestId:'register',name:'Project',path:'/foreign'})])assert.equal((await f.handler(f.event,wire)).code,'INVALID_REQUEST');
 f.frame.url=url+'?alias';assert.equal((await f.handler(f.event,f.wire)).code,'INVALID_REQUEST');f.frame.url=url;f.destroy();assert.equal((await f.handler(f.event,f.wire)).code,'INVALID_REQUEST');assert.equal(f.pickers(),0);assert.equal(f.commits(),0);
});
test('registration handler binds native confirmation exact name/path, cancel and existing project never write',async()=>{
 const f=fixture();f.dialogs.showMessageBox=async(owner,options)=>{assert.equal(owner,f.window);assert.match((options as {detail:string}).detail,/Tên: Project\nThư mục: \/private\/synthetic\/project/);return {response:1};};
 const result=await f.handler(f.event,f.wire);assert.equal(result.ok,true);assert.equal(JSON.stringify(result).includes('/private'),false);assert.equal(f.commits(),1);assert.equal((await f.handler(f.event,f.wire)).code,'UNAVAILABLE');assert.equal(f.commits(),1);
 for(const stage of ['picker','confirm']){const c=fixture();if(stage==='picker')c.dialogs.showOpenDialog=async()=>({canceled:true,filePaths:[]});else c.dialogs.showMessageBox=async()=>({response:0});assert.equal((await c.handler(c.event,c.wire)).code,'CANCELLED');assert.equal(c.commits(),0);}
});
test('registration single flight preserves outstanding operation while duplicate returns BUSY',async()=>{
 const f=fixture(),gate=deferred<{canceled:boolean;filePaths:string[]}>();f.dialogs.showOpenDialog=()=>gate.promise;const pending=f.handler(f.event,f.wire);assert.equal((await f.handler(f.event,f.wire)).code,'BUSY');assert.equal((await f.handler(f.event,f.wire)).code,'BUSY');gate.resolve({canceled:true,filePaths:[]});assert.equal((await pending).code,'CANCELLED');f.dialogs.showOpenDialog=async()=>({canceled:true,filePaths:[]});assert.equal((await f.handler(f.event,f.wire)).code,'CANCELLED');
});
test('no approved current root returns unavailable before opening any picker',async()=>{
 const f=await projectFixture();try{const ui=fixture(),host=new StudioProjectHost(f.journal,[]),handler=createProjectRegistrationHandler(ui.window,{projectId:f.run.projectId,host,dialogs:ui.dialogs});assert.equal(host.canRegister(f.run.projectId),false);assert.equal((await handler(ui.event,ui.wire)).code,'UNAVAILABLE');assert.equal(ui.pickers(),0);assert.equal(f.host.canRegister(f.run.projectId),true);}finally{f.journal.close();}
});
test('same URL reload, renderer loss and expiry across either native await prevent old operation commit',async()=>{
 for(const stage of ['picker','confirm'])for(const invalidate of ['did-start-navigation','render-process-gone','expiry','destroy']){
  const f=fixture(),gate=deferred<any>();let reached=false;
  if(stage==='picker')f.dialogs.showOpenDialog=()=>{reached=true;return gate.promise;};else f.dialogs.showMessageBox=()=>{reached=true;return gate.promise;};
  const pending=f.handler(f.event,f.wire);await Promise.resolve();assert.equal(reached,true);
  if(invalidate==='expiry')f.expire();else if(invalidate==='destroy')f.destroy();else f.contents.emit(invalidate);
  gate.resolve(stage==='picker'?{canceled:false,filePaths:['/private/synthetic/project']}:{response:1});assert.equal((await pending).code,'STALE');assert.equal(f.commits(),0);
 }
});
test('native failures and prepared identity rejection return redacted errors and release busy state',async()=>{
 for(const stage of ['picker','confirm','prepare','commit']){const f=fixture(),fail=()=>{throw Error('SYNTHETIC_PRIVATE_PATH');};if(stage==='picker')f.dialogs.showOpenDialog=fail;else if(stage==='confirm')f.dialogs.showMessageBox=fail;else if(stage==='prepare')f.host.prepareRegistration=fail;else f.host.prepareRegistration=()=>({name:'Project',path:'/private/synthetic',commit:fail});assert.deepEqual(await f.handler(f.event,f.wire),{requestId:'register',ok:false,code:'REGISTRATION_FAILED'});assert.equal(f.commits(),0);assert.notEqual((await f.handler(f.event,f.wire)).code,'BUSY');}
});
test('prepared registration pins project identity through confirmation, consumes failure without persistence',async()=>{
 const f=await projectFixture();try{const prepared=f.host.prepareRegistration(f.run.projectId,{...f.registration,worktrees:[]});renameSync(f.path,f.path+'-original');mkdirSync(f.path,{mode:0o700});assert.throws(()=>prepared.commit(),/IDENTITY_CHANGED/);assert.equal(f.journal.projects.get(f.run.projectId),undefined);assert.throws(()=>prepared.commit(),/CONSUMED/);}finally{f.journal.close();}
});
test('prepared registration rechecks current permissions and persists only exact confirmed metadata across restart',async()=>{
 const f=await projectFixture();try{const request={...f.registration,worktrees:[]},prepared=f.host.prepareRegistration(f.run.projectId,request);request.name='Mutated';chmodSync(f.path,0o777);assert.throws(()=>prepared.commit(),/PERMISSION/);assert.equal(f.journal.projects.get(f.run.projectId),undefined);chmodSync(f.path,0o700);const good=f.host.prepareRegistration(f.run.projectId,{...f.registration,worktrees:[]});good.commit();assert.throws(()=>good.commit(),/CONSUMED/);const journal=new SQLiteExecutionJournal(f.directory);try{assert.equal(new StudioProjectHost(journal,[f.root]).view(f.run.projectId).name,'Synthetic project');assert.equal(new StudioProjectHost(journal,[]).view(f.run.projectId).registration,'unavailable');}finally{journal.close();}}finally{f.journal.close();}
});
