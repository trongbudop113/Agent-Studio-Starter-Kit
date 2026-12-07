import type {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import type {StudioRegistry} from './registry.js';
import {validId} from '@agent-studio/provider-sdk';
import {normalizeRegistryMutation,normalizeRegistryEntity,registryUuid,registryExact} from './registry-management-contract.js';
import type {RegistryEntity,RegistryMutation,RegistryPlan,RegistryReceipt} from './registry-management-contract.js';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
type Row=Record<string,string|number|null>;
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
/** Global metadata writes only. No provider, binding, context or workflow mutation. */
export class RegistryManagementRepository {
 constructor(private readonly db:DatabaseSync,private readonly tx:<T>(fn:()=>T)=>T,private readonly registry:StudioRegistry,private readonly managed:()=>boolean){}
 #entity(kind:'role'|'agent',id:string):RegistryEntity{const e=kind==='role'?this.registry.getRole(id):this.registry.getAgent(id);return normalizeRegistryEntity({...e,roleId:'roleId' in e?e.roleId:null});}
 #id(projectId:string,r:RegistryMutation):string{if(r.id)return r.id;const b=createHash('sha256').update(JSON.stringify([projectId,r.requestId,r.entity])).digest();b[6]=(b[6]!&15)|80;b[8]=(b[8]!&63)|128;const s=b.toString('hex').slice(0,32);return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-');}
 #guard(r:RegistryMutation):string{
  if(r.action==='create')return hash([]);
  const rows=r.entity==='agent'?[this.registry.getAgent(r.id!)]:this.db.prepare('SELECT id,name,role_id,revision,archived FROM studio_agents WHERE role_id=? ORDER BY id LIMIT 1025').all(r.id!).map(a=>this.registry.getAgent(String(a.id)));
  if(rows.length>1024)throw Error('REGISTRY_UI_LIMIT');const pins:unknown[]=[];
  for(const a of rows){
   if(this.db.prepare("SELECT 1 FROM executions WHERE agent_id=? AND state IN ('running','paused_quota','paused_auth') LIMIT 1").get(a.id)||this.db.prepare('SELECT 1 FROM studio_account_operations o JOIN studio_bindings b ON b.account_id=o.account_id WHERE b.agent_id=? AND b.ended_at IS NULL LIMIT 1').get(a.id)||this.db.prepare('SELECT 1 FROM workflow_steps s JOIN workflow_runs w ON w.run_id=s.run_id LEFT JOIN workflow_step_finishes f ON f.execution_id=s.execution_id LEFT JOIN workflow_step_reconciliations c ON c.execution_id=s.execution_id WHERE (json_extract(s.body_json,\'$.agentId\')=? OR w.agent_id=?) AND f.execution_id IS NULL AND c.execution_id IS NULL LIMIT 1').get(a.id,a.id))throw Error('REGISTRY_UI_BUSY');
   if(this.db.prepare('SELECT 1 FROM workflow_recovery_entries e JOIN workflow_steps s ON s.execution_id=e.source_execution_id JOIN workflow_runs w ON w.run_id=s.run_id LEFT JOIN workflow_recovery_resumes r ON r.source_execution_id=e.source_execution_id WHERE (json_extract(s.body_json,\'$.agentId\')=? OR w.agent_id=?) AND r.source_execution_id IS NULL LIMIT 1').get(a.id,a.id))throw Error('REGISTRY_UI_BUSY');
   const binding=this.registry.activeBinding(a.id);pins.push([a,binding??null]);
  }
  if(r.action==='archive'&&r.entity==='agent'&&this.registry.activeBinding(r.id!))throw Error('AGENT_BOUND');
  if(r.action==='archive'&&r.entity==='role'&&rows.some(a=>!a.archived))throw Error('ROLE_IN_USE');return hash(pins);
 }
 #plan(projectId:string,raw:RegistryMutation):RegistryPlan{
  const request=normalizeRegistryMutation(raw);if(!validId(projectId)||!this.managed()||!this.db.prepare('SELECT 1 FROM studio_projects WHERE id=?').get(projectId))throw Error('REGISTRY_UI_UNAVAILABLE');
  const target=request.action==='create'?null:this.#entity(request.entity,request.id!);if(target&&(target.archived||target.revision!==request.revision))throw Error('REGISTRY_UI_STALE');
  const selectedRole=request.roleId?this.#entity('role',request.roleId):null;if(selectedRole&&(selectedRole.archived||selectedRole.revision!==request.roleRevision))throw Error('REGISTRY_UI_STALE');
  const body={projectId,scope:'global' as const,request,target,selectedRole,guardHash:this.#guard(request)};return Object.freeze({...body,planHash:hash(body)});
 }
 plan(projectId:string,r:RegistryMutation):RegistryPlan{return this.tx(()=>this.#plan(projectId,r));}
 #after(projectId:string,r:RegistryMutation,target:RegistryEntity|null):RegistryEntity{return normalizeRegistryEntity({id:this.#id(projectId,r),name:r.action==='archive'?target!.name:r.name,revision:r.revision+1,archived:r.action==='archive',roleId:r.entity==='role'?null:r.action==='archive'?target!.roleId:r.roleId});}
 #receipt(projectId:string,raw:RegistryMutation):RegistryReceipt|undefined{
  const request=normalizeRegistryMutation(raw);if(!validId(projectId))throw Error('REGISTRY_UI_INVALID');const row=this.db.prepare('SELECT request_hash,body_json,body_hash FROM studio_registry_receipts WHERE project_id=? AND request_id=?').get(projectId,request.requestId);if(!row)return undefined;
  const body=JSON.parse(String(row.body_json)) as {plan:RegistryPlan;after:RegistryEntity};if(row.request_hash!==hash(request)||row.body_hash!==hash(body)||!body.plan||!equal(body.plan.request,request)||body.plan.projectId!==projectId||body.plan.scope!=='global')throw Error('REGISTRY_UI_CONFLICT');
  registryExact(body,['plan','after']);registryExact(body.plan,['projectId','scope','request','target','selectedRole','guardHash','planHash']);
  const target=body.plan.target===null?null:normalizeRegistryEntity(body.plan.target),selected=body.plan.selectedRole===null?null:normalizeRegistryEntity(body.plan.selectedRole);
  if(request.action==='create'?target!==null:!target||target.id!==request.id||target.revision!==request.revision||target.archived||(request.entity==='role')!==(target.roleId===null))throw Error('REGISTRY_UI_CONFLICT');
  if(request.roleId===null?selected!==null:!selected||selected.id!==request.roleId||selected.revision!==request.roleRevision||selected.archived||selected.roleId!==null)throw Error('REGISTRY_UI_CONFLICT');
  if(!/^[a-f0-9]{64}$/.test(body.plan.guardHash))throw Error('REGISTRY_UI_CONFLICT');const {planHash,...plan}=body.plan;if(planHash!==hash(plan)||!equal(body.after,this.#after(projectId,request,body.plan.target)))throw Error('REGISTRY_UI_CONFLICT');
  const current=this.#entity(request.entity,body.after.id);if(current.revision<body.after.revision||current.revision===body.after.revision&&!equal(current,body.after))throw Error('REGISTRY_UI_CONFLICT');
  return Object.freeze({projectId,request,planHash,after:normalizeRegistryEntity(body.after),receiptHash:String(row.body_hash)});
 }
 receipt(projectId:string,r:RegistryMutation){return this.tx(()=>this.#receipt(projectId,r));}
 commit(projectId:string,raw:RegistryMutation,expectedHash:string,guard:()=>boolean):RegistryReceipt{return this.tx(()=>{
  const request=normalizeRegistryMutation(raw),existing=this.#receipt(projectId,request);if(existing)return existing;const plan=this.#plan(projectId,request);if(plan.planHash!==expectedHash)throw Error('REGISTRY_UI_STALE');
  const accepted:unknown=guard();if(accepted!==true){if(accepted instanceof Promise)void accepted.catch(()=>{});throw Error('REGISTRY_UI_STALE');}
  const after=this.#after(projectId,request,plan.target),table=request.entity==='role'?'studio_roles':'studio_agents';
  if(request.action==='create'){if(request.entity==='role')this.db.prepare('INSERT INTO studio_roles VALUES (?,?,1,0)').run(after.id,after.name);else this.db.prepare('INSERT INTO studio_agents VALUES (?,?,?,1,0)').run(after.id,after.name,after.roleId);}
  else if(request.action==='archive')this.db.prepare('UPDATE '+table+' SET archived=1,revision=revision+1 WHERE id=? AND revision=?').run(after.id,request.revision);
  else if(request.entity==='role')this.db.prepare('UPDATE studio_roles SET name=?,revision=revision+1 WHERE id=? AND revision=?').run(after.name,after.id,request.revision);
  else this.db.prepare('UPDATE studio_agents SET name=?,role_id=?,revision=revision+1 WHERE id=? AND revision=?').run(after.name,after.roleId,after.id,request.revision);
  if(!equal(this.#entity(request.entity,after.id),after))throw Error('REGISTRY_UI_STALE');const body={plan,after};this.db.prepare('INSERT INTO studio_registry_receipts VALUES (?,?,?,?,?)').run(projectId,request.requestId,hash(request),JSON.stringify(body),hash(body));return this.#receipt(projectId,request)!;
 });}
 catalog(roleAfter:string|null,agentAfter:string|null){if(roleAfter!==null&&!registryUuid(roleAfter)||agentAfter!==null&&!registryUuid(agentAfter))throw Error('REGISTRY_UI_INVALID');return this.tx(()=>{
  const roles=this.db.prepare('SELECT id FROM studio_roles WHERE id>? ORDER BY id LIMIT 101').all(roleAfter??'').map(r=>this.#entity('role',String(r.id))),agents=this.db.prepare('SELECT id FROM studio_agents WHERE id>? ORDER BY id LIMIT 101').all(agentAfter??'').map(r=>this.#entity('agent',String(r.id)));
  return Object.freeze({scope:'global' as const,roles:Object.freeze(roles.slice(0,100)),agents:Object.freeze(agents.slice(0,100)),nextRoleAfter:roles.length>100?roles[99]!.id:null,nextAgentAfter:agents.length>100?agents[99]!.id:null});
 });}
 detail(projectId:string,agentId:string){if(!validId(projectId)||!registryUuid(agentId))throw Error('REGISTRY_UI_INVALID');return this.tx(()=>{
  const agent=this.#entity('agent',agentId),role=this.#entity('role',agent.roleId!);
  const memory=this.db.prepare('SELECT task_id,revision,hash FROM memory_contexts c WHERE project_id=? AND agent_id=? AND revision=(SELECT MAX(revision) FROM memory_contexts x WHERE x.project_id=c.project_id AND x.agent_id=c.agent_id AND x.task_id=c.task_id) ORDER BY task_id LIMIT 11').all(projectId,agentId).map(c=>{const rows=this.db.prepare("SELECT value FROM json_each((SELECT content_json FROM memory_contexts WHERE project_id=? AND agent_id=? AND task_id=? AND revision=?),'$.ruleVersionHashes') LIMIT 11").all(projectId,agentId,c.task_id!,c.revision!);return {taskId:String(c.task_id),revision:Number(c.revision),hash:String(c.hash),ruleHashes:rows.slice(0,10).map(r=>String(r.value)),rulesTruncated:rows.length>10};});
  const checkpoints=this.db.prepare('SELECT id,task_id,digest,context_hash FROM memory_checkpoints WHERE project_id=? AND agent_id=? ORDER BY rowid DESC LIMIT 11').all(projectId,agentId).map(c=>({id:String(c.id),taskId:String(c.task_id),digest:String(c.digest),contextHash:String(c.context_hash)}));
  const bindings=this.db.prepare('SELECT id,started_at,ended_at FROM studio_bindings WHERE agent_id=? ORDER BY rowid DESC LIMIT 11').all(agentId).map(b=>({id:String(b.id),startedAt:Number(b.started_at),endedAt:b.ended_at===null?null:Number(b.ended_at)}));
  return {projectId,agent,role,memory:memory.slice(0,10),memoryTruncated:memory.length>10,checkpoints:checkpoints.slice(0,10),checkpointsTruncated:checkpoints.length>10,bindings:bindings.slice(0,10),bindingsTruncated:bindings.length>10,artifactContentsVerified:false};
 });}
}
