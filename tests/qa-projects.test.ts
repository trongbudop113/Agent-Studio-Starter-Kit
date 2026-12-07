import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,renameSync,symlinkSync,chmodSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {StudioReadService,createStudioBridge} from '@agent-studio/studio';
import {workflowFixture} from './workflow-persistence-helpers.ts';
import {DatabaseSync} from 'node:sqlite';

function dirs(){const root=mkdtempSync('/private/tmp/studio-project-qa-'),project=join(root,'project'),tree=join(project,'tree');mkdirSync(project,{mode:0o700});mkdirSync(tree,{mode:0o700});return {root,project,tree};}
const registration=(d:ReturnType<typeof dirs>)=>({name:'QA project',path:d.project,worktrees:[{id:'qa-tree',name:'QA directory',path:d.tree}]});

test('QA-P01 project bridge rejects sparse worktree array rather than returning non-DTO entries',async()=>{
 const req={requestId:'qa-project',kind:'project' as const};const bad={requestId:req.requestId,ok:true,kind:'project',data:{projectId:'qa-project',registration:'registered',name:'QA',worktrees:new Array(1)}};
 assert.deepEqual(await createStudioBridge('qa-project',async()=>bad).read(req),{requestId:req.requestId,ok:false,code:'READ_FAILED'});
});

test('QA-P02 revoked roots or missing host never downgrade registered project to legacy read',async()=>{
 const f=await workflowFixture(),d=dirs();try{const host=new StudioProjectHost(f.journal,[d.root]);host.register(f.run.projectId,registration(d));assert.equal(host.view(f.run.projectId).registration,'registered');for(const reader of [undefined,new StudioProjectHost(f.journal,[])]){const service=new StudioReadService(f.journal,f.run.projectId,reader);const view=service.handle({requestId:'p',kind:'project'});assert.equal(view.ok,true);if(view.ok&&view.kind==='project')assert.equal(view.data.registration,'unavailable');assert.deepEqual(service.handle({requestId:'w',kind:'workflow',runId:f.run.runId}),{requestId:'w',ok:false,code:'READ_FAILED'});}}finally{await f.manager.shutdown();f.journal.close();rmSync(d.root,{recursive:true,force:true});}
});

test('QA-P03 project inode replacement, worktree symlink and write permissions fail closed without path disclosure',async()=>{
 const f=await workflowFixture(),d=dirs();try{const host=new StudioProjectHost(f.journal,[d.root]);host.register(f.run.projectId,registration(d));chmodSync(d.tree,0o777);assert.equal(host.view(f.run.projectId).registration,'unavailable');chmodSync(d.tree,0o700);assert.equal(host.view(f.run.projectId).registration,'registered');renameSync(d.tree,d.tree+'-original');symlinkSync(d.tree+'-original',d.tree);assert.equal(host.view(f.run.projectId).registration,'unavailable');rmSync(d.tree);renameSync(d.tree+'-original',d.tree);renameSync(d.project,d.project+'-old');mkdirSync(d.project,{mode:0o700});assert.equal(host.view(f.run.projectId).registration,'unavailable');assert.equal(JSON.stringify(host.view(f.run.projectId)).includes(d.root),false);}finally{await f.manager.shutdown();f.journal.close();rmSync(d.root,{recursive:true,force:true});}
});

test('QA-P04 root prefix siblings, ancestor links, credential directory and other-project worktree denied atomically',async()=>{
 const f=await workflowFixture(),d=dirs();try{const host=new StudioProjectHost(f.journal,[d.root]);const outside=d.root+'-sibling';mkdirSync(outside,{mode:0o700});try{assert.throws(()=>host.register('prefix-project',{name:'QA',path:outside,worktrees:[]}));}finally{rmSync(outside,{recursive:true,force:true});}const link=join(d.root,'link');symlinkSync(d.project,link);assert.throws(()=>host.register('link-project',{name:'QA',path:link,worktrees:[]}));const credential=join(d.root,'.ssh');mkdirSync(credential,{mode:0o700});assert.throws(()=>host.register('credential-project',{name:'QA',path:credential,worktrees:[]}));const other=join(d.root,'other');mkdirSync(other,{mode:0o700});assert.throws(()=>host.register(f.run.projectId,{...registration(d),worktrees:[{id:'foreign',name:'QA',path:other}]}));assert.equal(f.journal.projects.get(f.run.projectId),undefined);}finally{await f.manager.shutdown();f.journal.close();rmSync(d.root,{recursive:true,force:true});}
});

test('QA-P05 exact registration retry succeeds but identity rebind and duplicate worktree rollback',async()=>{
 const f=await workflowFixture(),d=dirs();try{const host=new StudioProjectHost(f.journal,[d.root]),input=registration(d);const p=host.register(f.run.projectId,input);assert.deepEqual(host.register(f.run.projectId,input),p);assert.throws(()=>host.register(f.run.projectId,{...input,name:'Changed'}));assert.deepEqual(f.journal.projects.get(f.run.projectId),p);assert.throws(()=>host.register('new-project',{...input,worktrees:[...input.worktrees,...input.worktrees]}));assert.equal(f.journal.projects.get('new-project'),undefined);assert.equal(f.journal.projects.worktrees(f.run.projectId).length,1);}finally{await f.manager.shutdown();f.journal.close();rmSync(d.root,{recursive:true,force:true});}
});

test('QA-P06 project DTO rejects path leakage, foreign identity, extras and inconsistent registration',async()=>{
 const req={requestId:'qa-project',kind:'project' as const},data={projectId:'qa-project',registration:'registered',name:'QA',worktrees:[{id:'qa-tree',name:'QA tree'}]};for(const value of [{...data,path:'/PRIVATE'},{...data,projectId:'foreign'},{...data,registration:'unavailable'},{...data,worktrees:[{...data.worktrees[0],directory:{path:'/PRIVATE'}}]},{...data,worktrees:[data.worktrees[0],data.worktrees[0]]}])assert.deepEqual(await createStudioBridge('qa-project',async()=>({requestId:req.requestId,ok:true,kind:'project',data:value})).read(req),{requestId:req.requestId,ok:false,code:'READ_FAILED'});
});

test('QA-P07 SQL worktree insert failure rolls project batch back, then permits exact clean retry',async()=>{
 const f=await workflowFixture(),d=dirs(),db=new DatabaseSync(join(f.directory,'execution.sqlite'));try{const host=new StudioProjectHost(f.journal,[d.root]);db.exec("CREATE TRIGGER qa_project_fault BEFORE INSERT ON studio_worktrees BEGIN SELECT RAISE(ABORT,'QA_SYNTHETIC_FAULT'); END;");assert.throws(()=>host.register(f.run.projectId,registration(d)),/QA_SYNTHETIC_FAULT/);assert.equal(f.journal.projects.get(f.run.projectId),undefined);assert.equal(f.journal.projects.worktrees(f.run.projectId).length,0);db.exec('DROP TRIGGER qa_project_fault');host.register(f.run.projectId,registration(d));assert.equal(host.view(f.run.projectId).registration,'registered');assert.throws(()=>db.prepare('DELETE FROM studio_projects WHERE id=?').run(f.run.projectId),/IMMUTABLE/);}finally{db.close();await f.manager.shutdown();f.journal.close();rmSync(d.root,{recursive:true,force:true});}
});

test('QA-P08 replacing approved root with a fresh directory invalidates persisted proof even at same path',async()=>{
 const f=await workflowFixture(),d=dirs();try{const host=new StudioProjectHost(f.journal,[d.root]);host.register(f.run.projectId,registration(d));renameSync(d.root,d.root+'-old');mkdirSync(d.root,{mode:0o700});assert.equal(host.view(f.run.projectId).registration,'unavailable');assert.equal(new StudioProjectHost(f.journal,[d.root]).view(f.run.projectId).registration,'unavailable');assert.throws(()=>host.register('fresh-project',{name:'QA',path:d.root,worktrees:[]}));}finally{await f.manager.shutdown();f.journal.close();rmSync(d.root,{recursive:true,force:true});rmSync(d.root+'-old',{recursive:true,force:true});}
});
