import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,renameSync,symlinkSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioReadService,createStudioBridge} from '@agent-studio/studio';
import type {StudioReadRequest} from '@agent-studio/studio';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {projectFixture} from './projects-helpers.ts';

test('project registration persists immutable identities, scopes worktrees and renders minimal read DTO after reopen',async()=>{
 const f=await projectFixture();f.host.register(f.run.projectId,f.registration);const first=f.journal.projects.get(f.run.projectId)!;assert.equal(first.directory.path,f.path);assert.match(first.directory.inode,/^[0-9]+$/);assert.deepEqual(f.host.register(f.run.projectId,f.registration),first);f.journal.close();const journal=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(journal.projects.get(f.run.projectId),first);const host=new StudioProjectHost(journal,[f.root]),service=new StudioReadService(journal,f.run.projectId,host),bridge=createStudioBridge(f.run.projectId,async(_c,r)=>service.handle(r));const view=await bridge.read({requestId:'project',kind:'project'});assert.equal(view.ok,true);if(!view.ok||view.kind!=='project')throw Error('EXPECTED_PROJECT');assert.deepEqual(view.data,{projectId:f.run.projectId,registration:'registered',name:'Synthetic project',worktrees:[{id:'tree-a',name:'Task A'}]});assert.equal(Object.isFrozen(view.data.worktrees[0]),true);assert.equal(JSON.stringify(view).includes(f.root),false);assert.equal((await bridge.read({requestId:'list',kind:'workflows',limit:1})).ok,true);assert.equal(host.view('foreign-project').registration,'unregistered');}finally{journal.close();}
});

test('approved root revocation or missing path host never downgrades registered project to legacy metadata access',async()=>{
 const f=await projectFixture();try{const legacy=new StudioReadService(f.journal,f.run.projectId);assert.equal(legacy.handle({requestId:'legacy',kind:'workflows',limit:1}).ok,true);f.host.register(f.run.projectId,f.registration);for(const host of [undefined,new StudioProjectHost(f.journal,[])]){const service=new StudioReadService(f.journal,f.run.projectId,host);assert.deepEqual(service.handle({requestId:'fence',kind:'workflows',limit:1}),{requestId:'fence',ok:false,code:'READ_FAILED'});const view=service.handle({requestId:'view',kind:'project'});assert.equal(view.ok,true);if(view.ok&&view.kind==='project')assert.equal(view.data.registration,'unavailable');}}finally{f.journal.close();}
});

test('replacement, unsafe permissions and symlink directory fail closed on each read without revealing paths',async()=>{
 const f=await projectFixture();try{f.host.register(f.run.projectId,f.registration);chmodSync(f.tree,0o777);assert.equal(f.host.view(f.run.projectId).registration,'unavailable');chmodSync(f.tree,0o700);assert.equal(f.host.view(f.run.projectId).registration,'registered');renameSync(f.path,f.path+'-original');mkdirSync(f.path,{mode:0o700});assert.equal(f.host.view(f.run.projectId).registration,'unavailable');assert.throws(()=>f.host.register(f.run.projectId,{...f.registration,worktrees:[]}),/REVOKED/);const alias=join(f.root,'alias');symlinkSync(f.path,alias);assert.throws(()=>f.host.register('alias-project',{name:'Alias',path:alias,worktrees:[]}),/DENIED/);}finally{f.journal.close();}
});

test('registration validates full batch before commit and rejects traversal, sibling prefix and foreign worktree',async()=>{
 const f=await projectFixture();try{const sibling=f.path+'-sibling';mkdirSync(sibling,{mode:0o700});for(const path of [join(f.root,'..','outside'),f.path+'/../project',f.path+'/',join(f.root,'.ssh')])assert.throws(()=>f.host.register(f.run.projectId,{...f.registration,path}));assert.throws(()=>f.host.register(f.run.projectId,{...f.registration,worktrees:[{id:'bad',name:'Foreign',path:sibling}]}),/SCOPE/);assert.equal(f.journal.projects.get(f.run.projectId),undefined);assert.throws(()=>f.host.register(f.run.projectId,{...f.registration,worktrees:[...f.registration.worktrees,{id:'',name:'Invalid',path:f.path}]}));assert.equal(f.journal.projects.get(f.run.projectId),undefined);f.host.register(f.run.projectId,f.registration);assert.throws(()=>f.host.register('nested-project',{name:'Nested',path:f.tree,worktrees:[]}),/CONFLICT/);assert.throws(()=>f.host.register(f.run.projectId,{...f.registration,name:'Rebind'}),/CONFLICT/);}finally{f.journal.close();}
});

test('schema17 migration preserves workflows while adding append-only project/worktree records',async()=>{
 const f=await projectFixture();f.journal.close();const old=new DatabaseSync(join(f.directory,'execution.sqlite'));old.exec('DROP TABLE studio_worktrees;DROP TABLE studio_projects;PRAGMA user_version=17');old.close();const journal=new SQLiteExecutionJournal(f.directory);try{assert.deepEqual(journal.workflows.get(f.run.runId),f.run);assert.equal(journal.projects.get(f.run.projectId),undefined);new StudioProjectHost(journal,[f.root]).register(f.run.projectId,f.registration);const raw=new DatabaseSync(join(f.directory,'execution.sqlite'));try{assert.equal(raw.prepare('PRAGMA user_version').get()!['user_version'],22);assert.throws(()=>raw.exec('DELETE FROM studio_projects'),/IMMUTABLE/);assert.throws(()=>raw.exec("UPDATE studio_worktrees SET path='/foreign'"),/IMMUTABLE/);}finally{raw.close();}}finally{journal.close();}
});

test('project bridge rejects path authority, malformed project responses and caller-selected project before transport',async()=>{
 const good={projectId:'fixture-project',registration:'registered',name:'Project',worktrees:[{id:'tree',name:'Task'}]};for(const data of [{...good,rootPath:'/private/synthetic'},{...good,projectId:'foreign'}, {...good,registration:{toString:()=> 'registered'}},{...good,worktrees:[{id:'tree',name:'Task',path:'/private/synthetic'}]},{...good,registration:'unregistered'},{...good,worktrees:Array.from({length:101},(_,i)=>({id:'tree-'+i,name:'Task'}))}]){const bridge=createStudioBridge('fixture-project',async()=>({requestId:'project',ok:true,kind:'project',data}));assert.deepEqual(await bridge.read({requestId:'project',kind:'project'}),{requestId:'project',ok:false,code:'READ_FAILED'});}let calls=0;const bridge=createStudioBridge('fixture-project',async()=>{calls++;});assert.deepEqual(await bridge.read({requestId:'bad',kind:'project',projectId:'foreign'} as unknown as StudioReadRequest),{requestId:null,ok:false,code:'INVALID_REQUEST'});assert.equal(calls,0);
});
