import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {lstatSync,chmodSync} from 'node:fs';
import {dirname,isAbsolute} from 'node:path';
import type {SQLiteExecutionJournal} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {configRequest,configData,configMembers} from './team-configuration-ui.js';
import {soloRecord} from './solo-ui.js';
import type {TeamDraft,TeamUiHost} from './team-service.js';
import type {ConfigCatalog,ConfigMember,ConfigRequest,ConfigReceipt,ConfigPreview} from './team-configuration-ui.js';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const ddl=`CREATE TABLE IF NOT EXISTS team_configuration(project_id TEXT NOT NULL,revision INTEGER NOT NULL,request_id TEXT NOT NULL,request_hash TEXT NOT NULL,body TEXT NOT NULL,hash TEXT NOT NULL,PRIMARY KEY(project_id,revision),UNIQUE(project_id,request_id));
 CREATE TRIGGER IF NOT EXISTS team_config_no_update BEFORE UPDATE ON team_configuration BEGIN SELECT RAISE(ABORT,'IMMUTABLE_CONFIG');END;
 CREATE TRIGGER IF NOT EXISTS team_config_no_delete BEFORE DELETE ON team_configuration BEGIN SELECT RAISE(ABORT,'IMMUTABLE_CONFIG');END;`;
/** Separate metadata DB: never migrates the execution journal or stores credential/profile paths. */
export class TeamConfigurationStore {
 private readonly db:DatabaseSync;
 constructor(path:string){
  if(path!==':memory:'){
   if(!isAbsolute(path))throw Error('TEAM_CONFIGURATION_PATH');
   const parent=lstatSync(dirname(path));if(!parent.isDirectory()||parent.isSymbolicLink()||parent.uid!==process.getuid?.()||(parent.mode&0o077)!==0)throw Error('TEAM_CONFIGURATION_PATH');
   try{const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.uid!==process.getuid?.()||(s.mode&0o077)!==0)throw Error('TEAM_CONFIGURATION_PATH');}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  }
  this.db=new DatabaseSync(path);if(path!==':memory:')chmodSync(path,0o600);this.db.exec('PRAGMA busy_timeout=1000; PRAGMA journal_mode=DELETE;'+ddl);
 }
 latest(projectId:string){return this.db.prepare('SELECT * FROM team_configuration WHERE project_id=? ORDER BY revision DESC LIMIT 1').get(projectId);}
 receipt(projectId:string,r:ConfigRequest):ConfigReceipt|undefined{const row=this.db.prepare('SELECT * FROM team_configuration WHERE project_id=? AND request_id=?').get(projectId,r.requestId);if(!row)return undefined;if(row['request_hash']!==hash(r))throw Error('TEAM_CONFIGURATION_CONFLICT');this.verify(row);return {projectId,requestId:r.requestId,revision:Number(row['revision']),hash:String(row['hash']),historical:true,autoDispatched:false};}
 verify(row:Record<string,unknown>){const body=soloRecord(JSON.parse(String(row['body'])),['projectId','revision','members','catalogHash','requestHash']);if(hash(body)!==row['hash']||body.projectId!==row['project_id']||body.revision!==row['revision']||body.requestHash!==row['request_hash']||!Number.isSafeInteger(body.revision)||Number(body.revision)<1||typeof body.catalogHash!=='string'||!/^[a-f0-9]{64}$/.test(body.catalogHash)||JSON.stringify(configMembers(body.members))!==JSON.stringify(body.members))throw Error('TEAM_CONFIGURATION_CORRUPT');return body as {projectId:string;revision:number;members:ConfigMember[];catalogHash:string;requestHash:string};}
 commit(projectId:string,r:Exclude<ConfigRequest,{kind:'catalog'}>,guard:()=>void){this.db.exec('BEGIN IMMEDIATE');try{const old=this.receipt(projectId,r);if(old){this.db.exec('COMMIT');return old;}if(Number(this.latest(projectId)?.['revision']??0)!==r.revision)throw Error('TEAM_CONFIGURATION_STALE');if(r.revision>=4096)throw Error('TEAM_CONFIGURATION_LIMIT');guard();const requestHash=hash(r),body={projectId,revision:r.revision+1,members:r.members,catalogHash:r.catalogHash,requestHash},key=hash(body);this.db.prepare('INSERT INTO team_configuration VALUES(?,?,?,?,?,?)').run(projectId,body.revision,r.requestId,requestHash,JSON.stringify(body),key);this.db.exec('COMMIT');return this.receipt(projectId,r)!;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 close(){this.db.close();}
}
export class StudioTeamConfigurationService {
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly projectHost:StudioProjectHost,private readonly store:TeamConfigurationStore){}
 private authority(){return JSON.stringify(this.projectHost.authorize(this.projectId));}
 catalog():ConfigCatalog{
  const authority=this.authority(),roles=this.journal.registry.listRoles().filter(r=>!r.archived).map(({id,name,revision})=>({id,name,revision})),agents=this.journal.registry.listAgents().filter(a=>!a.archived&&roles.some(r=>r.id===a.roleId)).map(({id,name,roleId,revision})=>({id,name,roleId,revision}));
  const page=this.journal.accountsView.catalog(null);if(page.nextAfter)throw Error('TEAM_CONFIGURATION_LIMIT');
  const accounts=page.accounts.filter(a=>!a.archived).map(a=>({id:a.id,name:a.name,providerId:a.providerId,revision:a.revision,status:a.recordedStatus,authenticated:a.recordedAuthenticated,identityVerified:a.recordedIdentityVerified,boundAgentId:a.assignedAgent?.agentId??null,operationPending:a.operationPending,quotaPaused:a.recordedQuotaPause||a.recordedAuthPause||a.recordedRunning}));
  if([roles,agents,accounts].some(a=>a.length>128))throw Error('TEAM_CONFIGURATION_LIMIT');
  const policies=(this.journal.taskSkills?.configurationPolicies(this.projectId)??[]).filter(p=>agents.some(a=>a.roleId===p.roleId&&this.journal.skills?.agentSummary(this.projectId,a.id).profileHash===p.profileHash));
  const source={projectId:this.projectId,authority,roles,agents,accounts,policies},catalogHash=hash(source),row=this.store.latest(this.projectId),saved=row?this.store.verify(row):undefined;
  if(saved&&(saved.projectId!==this.projectId||saved.revision!==Number(row!['revision'])))throw Error('TEAM_CONFIGURATION_CORRUPT');
  const result={projectId:this.projectId,catalogHash,revision:saved?.revision??0,members:saved?.members??[],savedHash:row?String(row['hash']):null,current:!saved||saved.catalogHash===catalogHash,roles,agents,accounts,policies,nativeEnabled:false as const,mergeEnabled:false as const,release:'BLOCKED' as const,runtimeReady:false as const};
  if(authority!==this.authority())throw Error('TEAM_CONFIGURATION_STALE');return configData(result,this.projectId,{kind:'catalog',requestId:'catalog'}) as ConfigCatalog;
 }
 private plan(r:Exclude<ConfigRequest,{kind:'catalog'}>):ConfigPreview{
  const c=this.catalog();if(c.revision!==r.revision||c.catalogHash!==r.catalogHash)throw Error('TEAM_CONFIGURATION_STALE');
  const purposes=new Set<string>(),blockers=new Set<string>(['NATIVE_DISABLED','HOST_TASK_CONTEXT_REQUIRED']);
  for(const m of r.members){const a=c.agents.find(a=>a.id===m.agentId&&a.roleId===m.roleId),account=c.accounts.find(a=>a.id===m.accountId),policy=c.policies.find(p=>p.hash===m.policyHash&&p.roleId===m.roleId);if(!a||!account||!policy||purposes.has(policy.purpose)||m.skillIds.length>policy.maxSelected||m.skillIds.some(id=>!policy.skills.some(s=>s.id===id))||policy.skills.some(s=>s.mandatory&&!m.skillIds.includes(s.id)))throw Error('TEAM_CONFIGURATION_STALE');purposes.add(policy.purpose);
   if(account.operationPending||account.quotaPaused||account.boundAgentId!==null&&account.boundAgentId!==m.agentId)throw Error('TEAM_CONFIGURATION_STALE');
   if(!account.authenticated||!account.identityVerified||account.status!=='ready')blockers.add('ACCOUNT_NOT_VERIFIED');if(account.boundAgentId!==m.agentId)blockers.add('ACCOUNT_BINDING_REQUIRED');
  }
  if(['analysis','development','qa'].some(p=>!purposes.has(p)))throw Error('TEAM_CONFIGURATION_INCOMPLETE');
  return {projectId:this.projectId,revision:c.revision,catalogHash:c.catalogHash,members:r.members,blockers:[...blockers],runtimeReady:false};
 }
 /** Existing approved task drafts may consume saved composition; never manufactures task context/readback. */
 constrainDrafts(drafts:readonly TeamDraft[]):readonly TeamDraft[]{
  const c=this.catalog();if(!c.savedHash)return drafts;if(!c.current)return [];
  const valid=c.members.every(m=>c.accounts.some(a=>a.id===m.accountId&&a.boundAgentId===m.agentId&&a.status==='ready'&&a.authenticated&&a.identityVerified&&!a.quotaPaused&&!a.operationPending));if(!valid)return [];
  return drafts.flatMap(d=>{
   const actual=Object.values(d.source.members).filter(m=>m!==null);
   if(actual.some(m=>!c.members.some(s=>s.agentId===m.agentId&&s.roleId===m.roleId))||c.members.some(m=>!actual.some(a=>a.agentId===m.agentId)&&c.policies.find(p=>p.hash===m.policyHash)?.purpose!=='design'))return [];
   const alternatives=d.alternatives.map(a=>{const m=c.members.find(m=>m.roleId===a.roleId)!;return {...a,options:a.options.filter(o=>{
    if(o.enrollment.policyHash!==m.policyHash)return false;
    try{const preview=this.journal.teamRoutes!.preview({...d.source,selections:d.source.selections.map(s=>s.facts.roleId===a.roleId?o.enrollment:s)});const selected=preview.roles.find(r=>r.facts.roleId===m.roleId)!.selection.selected.map(s=>s.skillId).sort();return JSON.stringify(selected)===JSON.stringify(m.skillIds);}catch{return false;}
   })};});if(alternatives.some(a=>!a.options.length))return [];
   return [{...d,alternatives,source:{...d.source,context:{...d.source.context,knowledge:[...d.source.context.knowledge,JSON.stringify({kind:'team-configuration',projectId:this.projectId,revision:c.revision,hash:c.savedHash})]}}}];
  });
 }

 read(raw:unknown){const r=configRequest(raw);if(r.kind==='save')throw Error('TEAM_CONFIGURATION_INVALID');const data=r.kind==='catalog'?this.catalog():this.plan(r);return {requestId:r.requestId,ok:true,data};}
 lookup(raw:unknown){const r=configRequest(raw);this.authority();if(r.kind!=='save')throw Error('TEAM_CONFIGURATION_INVALID');return this.store.receipt(this.projectId,r);}
 prepare(raw:unknown){const r=configRequest(raw);if(r.kind!=='save')throw Error('TEAM_CONFIGURATION_INVALID');const authority=this.authority();this.plan(r);const c=this.catalog();let consumed=false;
  return {detail:'Project: '+this.projectId+'\nRevision: '+r.revision+'\n'+r.members.map(m=>{const p=c.policies.find(p=>p.hash===m.policyHash)!;return c.agents.find(a=>a.id===m.agentId)!.name+' ['+m.agentId+'] / '+c.roles.find(a=>a.id===m.roleId)!.name+' ['+m.roleId+'] / '+c.accounts.find(a=>a.id===m.accountId)!.name+' ['+m.accountId+'] / '+p.id+' v'+p.version+' '+p.hash+' / '+m.skillIds.join(', ');}).join('\n')+'\nMetadata only. No login, binding changes, task creation, dispatch, native or merge.',commit:(signal:AbortSignal,fresh:()=>boolean)=>{if(consumed)throw Error('TEAM_CONFIGURATION_CONSUMED');consumed=true;return this.store.commit(this.projectId,r,()=>{if(signal.aborted||fresh()!==true||authority!==this.authority())throw Error('TEAM_CONFIGURATION_STALE');this.plan(r);});}};
 }
}

export function configureTeamUiHost(configuration:StudioTeamConfigurationService,host:TeamUiHost|undefined):TeamUiHost|undefined{
 if(!host)return undefined;
 return {usesJournal:j=>host.usesJournal(j),drafts:p=>configuration.constrainDrafts(host.drafts(p)),...(host.receive?{receive:(delivery,signal)=>host.receive!(delivery,signal)}:{})};
}
