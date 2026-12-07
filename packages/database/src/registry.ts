import type {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {validId} from '@agent-studio/provider-sdk';
import type {AccountStatus,ProfileReference} from '@agent-studio/provider-sdk';
import type {ExecutionContext} from '@agent-studio/agent-core';
type Row=Record<string,string|number|null>;
export interface Role {readonly id:string;readonly name:string;readonly revision:number;readonly archived:boolean}
export interface Agent extends Role {readonly roleId:string}
export interface Account extends Role {readonly providerId:string;readonly profileId:string;readonly status:AccountStatus['status']|'disabled';readonly authenticated:boolean;readonly identityVerified:boolean}
export interface BindingApproval {readonly approvalId:string;readonly policyRef:string}
export interface Binding {readonly id:string;readonly agentId:string;readonly accountId:string;readonly startedAt:number;readonly endedAt:number|null}
export interface ExecutionIdentity {readonly executionId:string;readonly roleId:string;readonly roleRevision:number;readonly roleName:string;readonly agentName:string}
const uuid=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
function id(value:string):void{if(!uuid(value))throw new Error('INVALID_REGISTRY_ID');}
function name(value:string):void{if(typeof value!=='string'||!value.trim()||value.length>80||/[\x00-\x1f\x7f]/.test(value))throw new Error('INVALID_DISPLAY_NAME');}
function revision(value:number):void{if(!Number.isSafeInteger(value)||value<1)throw new Error('INVALID_REVISION');}
function keys(value:object,allowed:readonly string[]):void{if(!value||typeof value!=='object'||Object.keys(value).some(k=>!allowed.includes(k)))throw new Error('INVALID_REGISTRY_FIELDS');}
const frozen=<T>(value:T):Readonly<T>=>Object.freeze(value);
/** Metadata only. All mutations use the journal's connection/transaction boundary. */
export class StudioRegistry {
  readonly #db:DatabaseSync;readonly #transaction:<T>(fn:()=>T)=>T;readonly #clock:()=>number;
  constructor(db:DatabaseSync,transaction:<T>(fn:()=>T)=>T,clock:()=>number){this.#db=db;this.#transaction=transaction;this.#clock=clock;}
  #get(table:string,value:string):Row{
    id(value);const row=this.#db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(value) as Row|undefined;
    if(!row)throw new Error('REGISTRY_NOT_FOUND');return row;
  }
  #live(row:Row):void{if(row['archived'])throw new Error('REGISTRY_ARCHIVED');}
  #version(row:Row,expected:number):void{revision(expected);if(row['revision']!==expected)throw new Error('REGISTRY_REVISION_CONFLICT');}
  #guard(column:'agent_id'|'account_id',value:string):void{
    if(column==='account_id'&&this.#db.prepare('SELECT 1 FROM studio_account_operations WHERE account_id=?').get(value))throw new Error('ACCOUNT_OPERATION_ACTIVE');
    // Expired execution must be reconciled/fenced before registry reassignment.
    if(this.#db.prepare(`SELECT 1 FROM executions WHERE ${column}=? AND state='running'`).get(value))throw new Error('REGISTRY_EXECUTION_ACTIVE');
    if(this.#db.prepare(`SELECT 1 FROM executions WHERE ${column}=? AND state='paused_quota'`).get(value))throw new Error('REGISTRY_QUOTA_PAUSED');
  }
  #role(row:Row):Role{return frozen({id:String(row['id']),name:String(row['name']),revision:Number(row['revision']),archived:Boolean(row['archived'])});}
  #agent(row:Row):Agent{return frozen({...this.#role(row),roleId:String(row['role_id'])});}
  #account(row:Row):Account{return frozen({...this.#role(row),providerId:String(row['provider_id']),profileId:String(row['profile_id']),
    status:row['status'] as Account['status'],authenticated:Boolean(row['authenticated']),identityVerified:Boolean(row['identity_verified'])});}
  #binding(row:Row):Binding{return frozen({id:String(row['id']),agentId:String(row['agent_id']),accountId:String(row['account_id']),startedAt:Number(row['started_at']),endedAt:row['ended_at']===null?null:Number(row['ended_at'])});}
  createRole(input:{name:string}):Role{
    keys(input,['name']);name(input.name);return this.#transaction(()=>{
      const value=randomUUID();this.#db.prepare('INSERT INTO studio_roles VALUES (?,?,1,0)').run(value,input.name);return this.getRole(value);
    });
  }
  getRole(value:string):Role{return this.#role(this.#get('studio_roles',value));}
  listRoles():readonly Role[]{return frozen((this.#db.prepare('SELECT * FROM studio_roles ORDER BY rowid').all() as Row[]).map(r=>this.#role(r)));}
  updateRole(value:string,expected:number,input:{name:string}):Role{
    keys(input,['name']);name(input.name);return this.#transaction(()=>{
      const row=this.#get('studio_roles',value);this.#live(row);this.#version(row,expected);
      this.#db.prepare('UPDATE studio_roles SET name=?,revision=revision+1 WHERE id=?').run(input.name,value);return this.getRole(value);
    });
  }
  archiveRole(value:string,expected:number):Role{return this.#transaction(()=>{
    const row=this.#get('studio_roles',value);this.#live(row);this.#version(row,expected);
    if(this.#db.prepare('SELECT 1 FROM studio_agents WHERE role_id=? AND archived=0').get(value))throw new Error('ROLE_IN_USE');
    this.#db.prepare('UPDATE studio_roles SET archived=1,revision=revision+1 WHERE id=?').run(value);return this.getRole(value);
  });}
  createAgent(input:{name:string;roleId:string}):Agent{
    keys(input,['name','roleId']);name(input.name);return this.#transaction(()=>{
      this.#live(this.#get('studio_roles',input.roleId));const value=randomUUID();
      this.#db.prepare('INSERT INTO studio_agents VALUES (?,?,?,1,0)').run(value,input.name,input.roleId);return this.getAgent(value);
    });
  }
  getAgent(value:string):Agent{return this.#agent(this.#get('studio_agents',value));}
  listAgents():readonly Agent[]{return frozen((this.#db.prepare('SELECT * FROM studio_agents ORDER BY rowid').all() as Row[]).map(r=>this.#agent(r)));}
  updateAgent(value:string,expected:number,input:{name:string;roleId:string}):Agent{
    keys(input,['name','roleId']);name(input.name);return this.#transaction(()=>{
      const row=this.#get('studio_agents',value);this.#live(row);this.#version(row,expected);this.#guard('agent_id',value);
      this.#live(this.#get('studio_roles',input.roleId));
      this.#db.prepare('UPDATE studio_agents SET name=?,role_id=?,revision=revision+1 WHERE id=?').run(input.name,input.roleId,value);return this.getAgent(value);
    });
  }
  archiveAgent(value:string,expected:number):Agent{return this.#transaction(()=>{
    const row=this.#get('studio_agents',value);this.#live(row);this.#version(row,expected);this.#guard('agent_id',value);
    if(this.activeBinding(value))throw new Error('AGENT_BOUND');
    this.#db.prepare('UPDATE studio_agents SET archived=1,revision=revision+1 WHERE id=?').run(value);return this.getAgent(value);
  });}
  createAccount(input:{name:string;providerId:string;profileId:string}):Account{
    keys(input,['name','providerId','profileId']);name(input.name);
    if(!validId(input.providerId)||!validId(input.profileId))throw new Error('INVALID_PROFILE_REFERENCE');
    return this.#transaction(()=>{
      if(this.#db.prepare('SELECT 1 FROM studio_accounts WHERE provider_id=? AND profile_id=?').get(input.providerId,input.profileId))throw new Error('PROFILE_ALREADY_REGISTERED');
      const value=randomUUID();this.#db.prepare("INSERT INTO studio_accounts VALUES (?,?,?,?,1,0,'unknown',0,0)").run(value,input.name,input.providerId,input.profileId);return this.getAccount(value);
    });
  }
  getAccount(value:string):Account{return this.#account(this.#get('studio_accounts',value));}
  listAccounts():readonly Account[]{return frozen((this.#db.prepare('SELECT * FROM studio_accounts ORDER BY rowid').all() as Row[]).map(r=>this.#account(r)));}
  updateAccount(value:string,expected:number,input:{name:string}):Account{
    keys(input,['name']);name(input.name);return this.#transaction(()=>{
      const row=this.#get('studio_accounts',value);this.#live(row);this.#version(row,expected);this.#guard('account_id',value);
      this.#db.prepare('UPDATE studio_accounts SET name=?,revision=revision+1 WHERE id=?').run(input.name,value);return this.getAccount(value);
    });
  }
  setAccountStatus(value:string,expected:number,status:AccountStatus,operationId?:string):Account{
    keys(status,['status','authenticated','identityVerified']);
    if(!['ready','signed_out','unknown'].includes(status?.status)||typeof status.authenticated!=='boolean'||typeof status.identityVerified!=='boolean'||
      status.authenticated!==(status.status==='ready')||status.identityVerified&&!status.authenticated)throw new Error('INVALID_ACCOUNT_STATUS');
    return this.#transaction(()=>{
      const row=this.#get('studio_accounts',value);this.#live(row);this.#version(row,expected);
      if(operationId){
        id(operationId);const operation=this.#db.prepare('SELECT operation_id FROM studio_account_operations WHERE account_id=?').get(value) as Row|undefined;
        if(operation?.['operation_id']!==operationId)throw new Error('ACCOUNT_OPERATION_MISMATCH');
        this.#db.prepare('DELETE FROM studio_account_operations WHERE account_id=?').run(value);
      }
      this.#guard('account_id',value);
      this.#db.prepare('UPDATE studio_accounts SET status=?,authenticated=?,identity_verified=?,revision=revision+1 WHERE id=?')
        .run(status.status,+status.authenticated,+status.identityVerified,value);return this.getAccount(value);
    });
  }
  beginAccountOperation(value:string,expected:number):string{return this.#transaction(()=>{
    const row=this.#get('studio_accounts',value);this.#live(row);this.#version(row,expected);this.#guard('account_id',value);
    const operation=randomUUID();this.#db.prepare('INSERT INTO studio_account_operations VALUES (?,?)').run(value,operation);return operation;
  });}
  endAccountOperation(value:string,operationId:string):void{this.#transaction(()=>{
    id(value);id(operationId);this.#db.prepare('DELETE FROM studio_account_operations WHERE account_id=? AND operation_id=?').run(value,operationId);
  });}
  pendingAccountOperations():readonly Readonly<{accountId:string;operationId:string}>[]{
    return frozen((this.#db.prepare('SELECT account_id,operation_id FROM studio_account_operations ORDER BY rowid').all() as Row[])
      .map(row=>frozen({accountId:String(row['account_id']),operationId:String(row['operation_id'])})));
  }
  recoverAccountOperation(value:string,operationId:string,expected:number,receipt:BindingApproval&{supervisorRef:string}):Account{
    keys(receipt,['approvalId','policyRef','supervisorRef']);
    if(![receipt.approvalId,receipt.policyRef,receipt.supervisorRef].every(validId))throw new Error('INVALID_RECOVERY_RECEIPT');
    return this.#transaction(()=>{
      id(operationId);const row=this.#get('studio_accounts',value);this.#live(row);this.#version(row,expected);
      const operation=this.#db.prepare('SELECT operation_id FROM studio_account_operations WHERE account_id=?').get(value) as Row|undefined;
      if(operation?.['operation_id']!==operationId)throw new Error('ACCOUNT_OPERATION_MISMATCH');
      this.#db.prepare('DELETE FROM studio_account_operations WHERE account_id=?').run(value);this.#guard('account_id',value);
      this.#db.prepare("UPDATE studio_accounts SET status='unknown',authenticated=0,identity_verified=0,revision=revision+1 WHERE id=?").run(value);
      this.#db.prepare('INSERT INTO studio_operation_recovery VALUES (?,?,?,?,?,?)')
        .run(operationId,value,receipt.approvalId,receipt.policyRef,receipt.supervisorRef,this.#clock());return this.getAccount(value);
    });
  }
  operationRecovery(operationId:string):Readonly<{accountId:string;approvalId:string;policyRef:string;supervisorRef:string}>|undefined{
    id(operationId);const row=this.#db.prepare('SELECT * FROM studio_operation_recovery WHERE operation_id=?').get(operationId) as Row|undefined;
    return row?frozen({accountId:String(row['account_id']),approvalId:String(row['approval_id']),policyRef:String(row['policy_ref']),supervisorRef:String(row['supervisor_ref'])}):undefined;
  }
  archiveAccount(value:string,expected:number):Account{return this.#transaction(()=>{
    const row=this.#get('studio_accounts',value);this.#live(row);this.#version(row,expected);this.#guard('account_id',value);
    if(this.#db.prepare('SELECT 1 FROM studio_bindings WHERE account_id=? AND ended_at IS NULL').get(value))throw new Error('ACCOUNT_BOUND');
    this.#db.prepare("UPDATE studio_accounts SET archived=1,status='disabled',authenticated=0,identity_verified=0,revision=revision+1 WHERE id=?").run(value);return this.getAccount(value);
  });}
  activeBinding(agentId:string):Binding|undefined{
    id(agentId);const row=this.#db.prepare('SELECT * FROM studio_bindings WHERE agent_id=? AND ended_at IS NULL').get(agentId) as Row|undefined;
    return row?this.#binding(row):undefined;
  }
  bindingHistory(agentId:string):readonly Binding[]{
    this.#get('studio_agents',agentId);return frozen((this.#db.prepare('SELECT * FROM studio_bindings WHERE agent_id=? ORDER BY rowid').all(agentId) as Row[]).map(r=>this.#binding(r)));
  }
  bind(agentId:string,accountId:string,expectedBindingId:string|null,approval?:BindingApproval):Binding{return this.#transaction(()=>{
    const agent=this.#get('studio_agents',agentId),account=this.#get('studio_accounts',accountId);this.#live(agent);this.#live(account);
    this.#live(this.#get('studio_roles',String(agent['role_id'])));
    this.#guard('agent_id',agentId);this.#guard('account_id',accountId);
    const active=this.activeBinding(agentId);if((active?.id??null)!==expectedBindingId)throw new Error('BINDING_REVISION_CONFLICT');
    const needsApproval=!!active||!!this.#db.prepare('SELECT 1 FROM studio_bindings WHERE agent_id=?').get(agentId);
    if(active)this.#guard('account_id',active.accountId);
    if(needsApproval){
      if(!approval||!validId(approval.approvalId)||!validId(approval.policyRef))throw new Error('REBIND_APPROVAL_REQUIRED');
      keys(approval,['approvalId','policyRef']);
    }
    if(account['status']!=='ready'||!account['authenticated']||!account['identity_verified'])throw new Error('ACCOUNT_NOT_READY');
    if(this.#db.prepare('SELECT 1 FROM studio_bindings WHERE account_id=? AND ended_at IS NULL').get(accountId))throw new Error('ACCOUNT_ALREADY_BOUND');
    const at=this.#clock();if(active)this.#db.prepare('UPDATE studio_bindings SET ended_at=? WHERE id=?').run(at,active.id);
    const value=randomUUID();this.#db.prepare('INSERT INTO studio_bindings VALUES (?,?,?,?,NULL)').run(value,agentId,accountId,at);
    if(needsApproval)this.#db.prepare('INSERT INTO studio_binding_approvals VALUES (?,?,?)').run(value,approval!.approvalId,approval!.policyRef);
    return this.activeBinding(agentId)!;
  });}
  bindingApproval(bindingId:string):BindingApproval|undefined{
    id(bindingId);const row=this.#db.prepare('SELECT * FROM studio_binding_approvals WHERE binding_id=?').get(bindingId) as Row|undefined;
    return row?frozen({approvalId:String(row['approval_id']),policyRef:String(row['policy_ref'])}):undefined;
  }
  unbind(agentId:string,expectedBindingId:string):void{this.#transaction(()=>{
    this.#get('studio_agents',agentId);this.#guard('agent_id',agentId);
    const active=this.activeBinding(agentId);if(!active||active.id!==expectedBindingId)throw new Error('BINDING_REVISION_CONFLICT');
    this.#guard('account_id',active.accountId);this.#db.prepare('UPDATE studio_bindings SET ended_at=? WHERE id=?').run(this.#clock(),active.id);
  });}
  selection(agentId:string):Readonly<{binding:Binding;account:Account;agent:Agent}>{
    const agent=this.getAgent(agentId),binding=this.activeBinding(agentId);if(!binding)throw new Error('AGENT_UNBOUND');
    return frozen({agent,binding,account:this.getAccount(binding.accountId)});
  }
  validateExecution(context:ExecutionContext,profile:ProfileReference|undefined):ExecutionIdentity{
    // Called exclusively from journal.begin's BEGIN IMMEDIATE transaction.
    const {agent,binding,account}=this.selection(context.agentId),role=this.getRole(agent.roleId);
    if(agent.archived||account.archived||role.archived)throw new Error('REGISTRY_ARCHIVED');
    if(binding.id!==context.bindingId||account.id!==context.accountId||account.providerId!==context.providerId||
      profile?.id!==account.profileId||profile.providerId!==account.providerId)throw new Error('EXECUTION_BINDING_MISMATCH');
    if(this.#db.prepare('SELECT 1 FROM studio_account_operations WHERE account_id=?').get(account.id))throw new Error('ACCOUNT_OPERATION_ACTIVE');
    if(account.status!=='ready'||!account.authenticated||!account.identityVerified)throw new Error('ACCOUNT_NOT_READY');
    if(this.#db.prepare("SELECT 1 FROM executions WHERE agent_id=? AND state='running'").get(agent.id))throw new Error('AGENT_ALREADY_RUNNING');
    if(this.#db.prepare("SELECT 1 FROM executions WHERE account_id=? AND state='running'").get(account.id))throw new Error('ACCOUNT_ALREADY_RUNNING');
    if(this.#db.prepare("SELECT 1 FROM executions WHERE (agent_id=? OR account_id=?) AND state='paused_quota'").get(agent.id,account.id))throw new Error('REGISTRY_QUOTA_PAUSED');
    return frozen({executionId:context.executionId,roleId:role.id,roleRevision:role.revision,roleName:role.name,agentName:agent.name});
  }
  executionIdentity(executionId:string):ExecutionIdentity|undefined{
    if(!validId(executionId))throw new Error('INVALID_EXECUTION_ID');
    const row=this.#db.prepare('SELECT * FROM studio_execution_identity WHERE execution_id=?').get(executionId) as Row|undefined;
    return row?frozen({executionId,roleId:String(row['role_id']),roleRevision:Number(row['role_revision']),roleName:String(row['role_name']),agentName:String(row['agent_name'])}):undefined;
  }
}
