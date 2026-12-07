import type {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {validId} from '@agent-studio/provider-sdk';
import type {HostActionIntent,HostActionReservation,HostActionLedger} from '@agent-studio/rule-engine';
type Row=Record<string,string|number|null>;
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const digest=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function keys(v:unknown,allowed:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw Error('ACTION_SCHEMA_INVALID');}
function intent(v:HostActionIntent):HostActionIntent{
 keys(v,['executionId','actionId','effectiveHash','effectHash','kind']);if(!validId(v.executionId)||!validId(v.actionId)||!digest(v.effectiveHash)||!digest(v.effectHash)||!['write','command','network'].includes(v.kind))throw Error('ACTION_SCHEMA_INVALID');
 return Object.freeze({executionId:v.executionId,actionId:v.actionId,effectiveHash:v.effectiveHash,effectHash:v.effectHash,kind:v.kind});
}
export interface ActionReconciliation {readonly executionId:string;readonly actionId:string;readonly intentHash:string;readonly resolution:'applied'|'not-applied';readonly approvalRef:string;readonly supervisorRef:string;readonly evidenceRef:string}
export interface ActionRecord extends HostActionReservation {readonly projectId:string;readonly taskId:string;readonly epoch:number;readonly outcome:'pending'|'completed'|'unknown';readonly reconciliation:Readonly<ActionReconciliation>|null}
/** Append-only receipts. Reconciliation assertions come from a trusted supervisor;
 * they are not process termination proofs or signed approval credentials.
 */
export class ActionRepository implements HostActionLedger {
 constructor(private readonly db:DatabaseSync,private readonly transaction:<T>(fn:()=>T)=>T,private readonly clock:()=>number){}
 #live(executionId:string):Row{
  const row=this.db.prepare(`SELECT e.*,t.active_execution_id,t.expires_at,t.epoch AS task_epoch FROM executions e JOIN execution_tasks t ON t.task_id=e.task_id WHERE e.execution_id=?`).get(executionId) as Row|undefined;
  if(!row||row['state']!=='running'||row['active_execution_id']!==executionId||row['epoch']!==row['task_epoch']||Number(row['expires_at'])<=this.clock())throw Error('ACTION_STALE_EXECUTION');return row;
 }
 #root(taskId:string):string{const row=this.db.prepare('SELECT root_task_id FROM workflow_steps WHERE task_id=?').get(taskId) as Row|undefined;return row?String(row['root_task_id']):taskId;}
 pending(taskId:string):boolean{
  if(!validId(taskId))throw Error('ACTION_SCHEMA_INVALID');return !!this.db.prepare(`SELECT 1 FROM host_action_intents i LEFT JOIN host_action_outcomes o ON o.intent_hash=i.intent_hash LEFT JOIN host_action_reconciliations r ON r.intent_hash=i.intent_hash WHERE i.task_id=? AND r.intent_hash IS NULL AND (o.outcome IS NULL OR o.outcome='unknown') LIMIT 1`).get(this.#root(taskId));
 }
 reserve(source:HostActionIntent):HostActionReservation{
  const clean=intent(source);return this.transaction(()=>{
   const execution=this.#live(clean.executionId),pin=this.db.prepare('SELECT effective_json FROM execution_rules WHERE execution_id=?').get(clean.executionId) as Row|undefined;
   if(!pin)throw Error('ACTION_RULE_PIN_MISMATCH');
   const rules=JSON.parse(String(pin['effective_json'])) as {hash:string;permissions:Record<string,string>};
   if(rules.hash!==clean.effectiveHash)throw Error('ACTION_RULE_PIN_MISMATCH');
   const controls=this.db.prepare('SELECT controls_json FROM execution_controls WHERE execution_id=?').get(clean.executionId) as Row|undefined;
   if(rules.permissions[clean.kind==='command'?'commands':clean.kind]!=='allow'||controls&&JSON.parse(String(controls['controls_json'])).tools==='none')throw Error('ACTION_PERMISSION_DENIED');
   const ceiling=this.db.prepare('SELECT ceiling_json FROM workflow_step_admissions WHERE execution_id=?').get(clean.executionId) as Row|undefined;
   if(ceiling&&JSON.parse(String(ceiling['ceiling_json'])).permissions[clean.kind==='command'?'commands':clean.kind]!=='allow')throw Error('ACTION_WORKFLOW_PERMISSION_DENIED');
   const rootTask=this.#root(String(execution['task_id']));
   if(this.db.prepare('SELECT 1 FROM host_action_intents WHERE execution_id=? AND action_id=? OR project_id=? AND task_id=? AND effect_hash=?').get(clean.executionId,clean.actionId,execution['project_id']!,rootTask,clean.effectHash))throw Error('ACTION_ALREADY_CONSUMED');
   if(this.pending(String(execution['task_id'])))throw Error('ACTION_RECONCILIATION_REQUIRED');
   const body={...clean,projectId:String(execution['project_id']),taskId:rootTask,epoch:Number(execution['epoch'])},intentHash=hash(body);
   this.db.prepare('INSERT INTO host_action_intents VALUES (?,?,?,?,?,?,?,?,?)').run(clean.executionId,clean.actionId,body.projectId,body.taskId,body.epoch,clean.effectiveHash,clean.effectHash,clean.kind,intentHash);
   return Object.freeze({...clean,intentHash});
  });
 }
 finish(source:HostActionReservation,outcome:'completed'|'unknown'):void{
  keys(source,['executionId','actionId','effectiveHash','effectHash','kind','intentHash']);const {intentHash,...body}=source,clean=intent(body);if(!digest(intentHash)||!['completed','unknown'].includes(outcome))throw Error('ACTION_SCHEMA_INVALID');
  this.transaction(()=>{
   const live=this.#live(clean.executionId),record=this.get(clean.executionId,clean.actionId);if(!record||record.intentHash!==intentHash||record.epoch!==live['epoch']||record.effectHash!==clean.effectHash||record.effectiveHash!==clean.effectiveHash||record.kind!==clean.kind||record.reconciliation)throw Error('ACTION_RESERVATION_MISMATCH');
   if(record.outcome!=='pending'){if(record.outcome===outcome)return;throw Error('ACTION_OUTCOME_CONFLICT');}
   this.db.prepare('INSERT INTO host_action_outcomes VALUES (?,?)').run(intentHash,outcome);
  });
 }
 get(executionId:string,actionId:string):ActionRecord|undefined{
  if(!validId(executionId)||!validId(actionId))throw Error('ACTION_SCHEMA_INVALID');
  const row=this.db.prepare(`SELECT i.*,o.outcome,r.receipt_json FROM host_action_intents i LEFT JOIN host_action_outcomes o ON o.intent_hash=i.intent_hash LEFT JOIN host_action_reconciliations r ON r.intent_hash=i.intent_hash WHERE i.execution_id=? AND i.action_id=?`).get(executionId,actionId) as Row|undefined;
  if(!row)return undefined;return Object.freeze({executionId:String(row['execution_id']),actionId:String(row['action_id']),projectId:String(row['project_id']),taskId:String(row['task_id']),epoch:Number(row['epoch']),effectiveHash:String(row['effective_hash']),effectHash:String(row['effect_hash']),kind:row['kind'] as HostActionIntent['kind'],intentHash:String(row['intent_hash']),outcome:(row['outcome']??'pending') as ActionRecord['outcome'],reconciliation:row['receipt_json']?Object.freeze(JSON.parse(String(row['receipt_json'])) as ActionReconciliation):null});
 }
 reconcile(source:ActionReconciliation):ActionRecord{
  keys(source,['executionId','actionId','intentHash','resolution','approvalRef','supervisorRef','evidenceRef']);if(![source.executionId,source.actionId,source.approvalRef,source.supervisorRef,source.evidenceRef].every(validId)||!digest(source.intentHash)||!['applied','not-applied'].includes(source.resolution))throw Error('ACTION_SCHEMA_INVALID');
  const receipt=Object.freeze({executionId:source.executionId,actionId:source.actionId,intentHash:source.intentHash,resolution:source.resolution,approvalRef:source.approvalRef,supervisorRef:source.supervisorRef,evidenceRef:source.evidenceRef});
  return this.transaction(()=>{
   const record=this.get(receipt.executionId,receipt.actionId);if(!record||record.intentHash!==receipt.intentHash||record.outcome==='completed'||record.reconciliation)throw Error('ACTION_RECONCILIATION_CONFLICT');
   // An expired lease still requires explicit fencing by recoverInterrupted.
   if(this.db.prepare("SELECT 1 FROM executions WHERE execution_id=? AND state='running'").get(receipt.executionId)||this.db.prepare('SELECT 1 FROM execution_tasks WHERE task_id=? AND active_execution_id IS NOT NULL').get(record.taskId))throw Error('ACTION_SOURCE_NOT_FENCED');
   if(this.db.prepare('SELECT 1 FROM workflow_steps s JOIN execution_tasks t ON t.task_id=s.task_id WHERE s.root_task_id=? AND t.active_execution_id IS NOT NULL').get(record.taskId))throw Error('ACTION_SOURCE_NOT_FENCED');
   this.db.prepare('INSERT INTO host_action_reconciliations VALUES (?,?)').run(receipt.intentHash,JSON.stringify(receipt));return this.get(receipt.executionId,receipt.actionId)!;
  });
 }
}
