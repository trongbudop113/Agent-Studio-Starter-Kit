import type {DatabaseSync} from 'node:sqlite';
import {registryUuid} from './registry-management-contract.js';
type Row=Record<string,string|number|null>;
/** Explicit metadata columns only. Does not materialize profile refs or call any adapter. */
export class AccountViewRepository {
 constructor(private readonly db:DatabaseSync,private readonly tx:<T>(fn:()=>T)=>T){}
 #bool(v:unknown):boolean{if(v!==0&&v!==1)throw Error('ACCOUNT_VIEW_CORRUPT');return v===1;}
 #assignment(row:Row){if(typeof row.agent_name!=='string'||!Number.isSafeInteger(row.agent_revision)||Number(row.agent_revision)<1||!registryUuid(row.agent_id)||!registryUuid(row.id))throw Error('ACCOUNT_VIEW_CORRUPT');return {bindingId:String(row.id),agentId:String(row.agent_id),agentName:String(row.agent_name),agentRevision:Number(row.agent_revision)};}
 #account(row:Row){
  const id=String(row.id),bindings=this.db.prepare('SELECT b.id,b.agent_id,a.name AS agent_name,a.revision AS agent_revision,a.archived AS agent_archived FROM studio_bindings b LEFT JOIN studio_agents a ON a.id=b.agent_id WHERE b.account_id=? AND b.ended_at IS NULL LIMIT 2').all(id) as Row[];
  if(bindings.length>1||bindings.some(b=>this.#bool(b.agent_archived)))throw Error('ACCOUNT_VIEW_CORRUPT');
  const states=this.db.prepare("SELECT DISTINCT state FROM executions WHERE account_id=? AND state IN ('running','paused_quota','paused_auth') LIMIT 3").all(id).map(r=>String(r.state));
  return {id,name:String(row.name),providerId:String(row.provider_id),revision:Number(row.revision),archived:this.#bool(row.archived),recordedStatus:String(row.status),recordedAuthenticated:this.#bool(row.authenticated),recordedIdentityVerified:this.#bool(row.identity_verified),assignedAgent:bindings[0]?this.#assignment(bindings[0]):null,operationPending:!!this.db.prepare('SELECT 1 FROM studio_account_operations WHERE account_id=? LIMIT 1').get(id),recordedRunning:states.includes('running'),recordedQuotaPause:states.includes('paused_quota'),recordedAuthPause:states.includes('paused_auth'),statusCheckedAt:null,liveStatusVerified:false};
 }
 catalog(after:string|null){if(after!==null&&!registryUuid(after))throw Error('ACCOUNT_VIEW_INVALID');const read=()=>{const rows=this.db.prepare('SELECT id,name,provider_id,revision,archived,status,authenticated,identity_verified FROM studio_accounts WHERE id>? ORDER BY id LIMIT 101').all(after??'') as Row[];return {accounts:rows.slice(0,100).map(r=>this.#account(r)),nextAfter:rows.length>100?String(rows[99]!.id):null};};return this.db.isTransaction?read():this.tx(read);}
 detail(id:string){if(!registryUuid(id))throw Error('ACCOUNT_VIEW_INVALID');return this.tx(()=>{const row=this.db.prepare('SELECT id,name,provider_id,revision,archived,status,authenticated,identity_verified FROM studio_accounts WHERE id=?').get(id) as Row|undefined;if(!row)throw Error('ACCOUNT_VIEW_NOT_FOUND');const account=this.#account(row),rows=this.db.prepare('SELECT b.id,b.agent_id,b.started_at,b.ended_at,a.name AS agent_name,a.revision AS agent_revision FROM studio_bindings b LEFT JOIN studio_agents a ON a.id=b.agent_id WHERE b.account_id=? ORDER BY b.rowid DESC LIMIT 11').all(id) as Row[];
   return {account,history:rows.slice(0,10).map(b=>({...this.#assignment(b),startedAt:Number(b.started_at),endedAt:b.ended_at===null?null:Number(b.ended_at)})),historyTruncated:rows.length>10};});}
}
