import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,symlinkSync,writeFileSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {TeamConfigurationStore,StudioTeamConfigurationService,configureTeamUiHost} from '@agent-studio/studio/team-configuration-service';
import {configRequest,decodeConfiguration} from '@agent-studio/studio/team-configuration-ui';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {agentReportsFixture} from './agent-reports-helpers.ts';
test('team configuration store rejects unsafe parent and linked metadata database',()=>{
 const root=mkdtempSync('/private/tmp/team-config-path-'),unsafe=join(root,'unsafe');mkdirSync(unsafe,{mode:0o755});assert.throws(()=>new TeamConfigurationStore(join(unsafe,'state.sqlite')),/PATH/);
 const target=join(root,'target');writeFileSync(target,'not a database',{mode:0o600});const linked=join(root,'linked.sqlite');symlinkSync(target,linked);assert.throws(()=>new TeamConfigurationStore(linked),/PATH/);
 chmodSync(unsafe,0o700);const store=new TeamConfigurationStore(join(unsafe,'state.sqlite'));store.close();
});
test('team configuration wire has a UTF8 cap and never executes accessor inputs',()=>{
 assert.throws(()=>decodeConfiguration(' '.repeat(8193)));let invoked=0;const raw={requestId:'read',kind:'catalog'};Object.defineProperty(raw,'authority',{enumerable:true,get(){invoked++;return true;}});assert.throws(()=>configRequest(raw));assert.equal(invoked,0);
});
test('team configuration corrupted row links are rejected even if body remains hashed',()=>{
 const root=mkdtempSync('/private/tmp/team-config-corrupt-'),path=join(root,'configuration.sqlite'),store=new TeamConfigurationStore(path),db=new DatabaseSync(path);
 try{db.prepare('INSERT INTO team_configuration VALUES(?,?,?,?,?,?)').run('project',1,'request','wrong','{}','bad');assert.throws(()=>store.verify(store.latest('project')!),/SOLO_WIRE|CORRUPT/);}finally{db.close();store.close();}
});
test('configuration consumer never fabricates a team host and saves no execution or binding',async()=>{
 const f=await agentReportsFixture(),root=mkdtempSync('/private/tmp/team-config-service-'),path=join(root,'project');mkdirSync(path,{mode:0o700});const host=new StudioProjectHost(f.journal,[root]);host.register(f.run.projectId,{name:'Synthetic configuration',path,worktrees:[]});const store=new TeamConfigurationStore(':memory:'),service=new StudioTeamConfigurationService(f.journal,f.run.projectId,host,store);
 try{assert.equal(configureTeamUiHost(service,undefined),undefined);const c=service.catalog(),members=c.policies.filter(p=>p.purpose!=='design').map(p=>{const agent=c.agents.find(a=>a.roleId===p.roleId)!;return {roleId:p.roleId,agentId:agent.id,accountId:c.accounts.find(a=>a.boundAgentId===agent.id)!.id,policyHash:p.hash,skillIds:p.skills.filter(s=>s.mandatory).map(s=>s.id)};});
  const bindings=c.agents.map(a=>f.journal.registry.activeBinding(a.id)),runs=f.journal.workflows.listRuns(c.projectId),request={requestId:randomUUID(),kind:'save',revision:c.revision,catalogHash:c.catalogHash,members};const receipt=service.prepare(request).commit(new AbortController().signal,()=>true);assert.equal(receipt.revision,1);assert.equal(service.catalog().current,true);assert.deepEqual(service.lookup(request),receipt);assert.deepEqual(f.journal.workflows.listRuns(c.projectId),runs);assert.deepEqual(c.agents.map(a=>f.journal.registry.activeBinding(a.id)),bindings);
 }finally{store.close();await f.manager.shutdown();f.journal.close();}
});
