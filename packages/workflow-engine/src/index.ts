import {createHash} from 'node:crypto';
export {initialWorkflowSnapshot,transitionWorkflow,verifyWorkflowSnapshot,controlWorkflowRecovery,controlWorkflowHandoff} from './runtime.js';
export type {WorkflowSnapshot,WorkflowCounters} from './runtime.js';
import type {Permissions} from '@agent-studio/rule-engine';
export type Selector=Readonly<{kind:'role';roleId:string}|{kind:'agent';agentId:string}>;
export type PauseReason='owner'|'failure'|'cancelled'|'quota'|'auth';
export type WorkflowNode=Readonly<
 {id:string;kind:'start'}|{id:string;kind:'done'}|{id:string;kind:'pause';reason:PauseReason}|
 {id:string;kind:'work';selector:Selector;permissions:Permissions}|
 {id:string;kind:'approval';purpose:'analysis'|'merge';binding:'artifact-hash'|'exact-commit'}>;
export type Condition='next'|'completed'|'qa-failed'|'requirements-conflict'|'error'|'cancelled'|'quota'|'auth-required'|'approved'|'rejected';
export interface WorkflowEdge {readonly from:string;readonly to:string;readonly on:Condition;readonly retry?:Readonly<{maxAttempts:number;exhausted:string}>}
export interface WorkflowGraph {readonly start:string;readonly nodes:readonly WorkflowNode[];readonly edges:readonly WorkflowEdge[]}
export interface WorkflowInput {readonly id:string;readonly projectId:string;readonly version:number;readonly approvalRef:string;readonly graph:WorkflowGraph}
export interface WorkflowVersion extends WorkflowInput {readonly hash:string}
export interface WorkflowCatalog {readonly roles:readonly string[];readonly agents:readonly string[]}
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(v);
function keys(v:unknown,allowed:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw Error('WORKFLOW_SCHEMA_INVALID');}
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const requiredWork=['completed','error','cancelled','quota','auth-required'] as const;
const retryConditions=new Set(['qa-failed','requirements-conflict','rejected','error']);
/** Pure graph validation only: no transition execution, permission grant or approval service. */
export function validateWorkflow(source:WorkflowGraph,catalog:WorkflowCatalog):WorkflowGraph{
 keys(catalog,['roles','agents']);for(const values of [catalog.roles,catalog.agents])if(!Array.isArray(values)||values.length>10000||values.some(v=>!id(v))||new Set(values).size!==values.length)throw Error('WORKFLOW_CATALOG_INVALID');
 const roles=new Set(catalog.roles),agents=new Set(catalog.agents);
 keys(source,['start','nodes','edges']);if(!id(source.start)||!Array.isArray(source.nodes)||source.nodes.length<2||source.nodes.length>128||!Array.isArray(source.edges)||source.edges.length>1024)throw Error('WORKFLOW_GRAPH_INVALID');
 const nodes:WorkflowNode[]=source.nodes.map((node:WorkflowNode):WorkflowNode=>{
  if(!id(node?.id))throw Error('WORKFLOW_NODE_INVALID');
  switch(node.kind){
   case 'start':case 'done':keys(node,['id','kind']);return Object.freeze({id:node.id,kind:node.kind});
   case 'pause':keys(node,['id','kind','reason']);if(!['owner','failure','cancelled','quota','auth'].includes(node.reason))throw Error('WORKFLOW_PAUSE_INVALID');return Object.freeze({id:node.id,kind:'pause',reason:node.reason});
   case 'approval':keys(node,['id','kind','purpose','binding']);if(node.purpose!=='analysis'&&node.purpose!=='merge'||node.binding!==(node.purpose==='merge'?'exact-commit':'artifact-hash'))throw Error('WORKFLOW_APPROVAL_BINDING_INVALID');return Object.freeze({id:node.id,kind:'approval',purpose:node.purpose,binding:node.binding});
   case 'work':{
    keys(node,['id','kind','selector','permissions']);const s=node.selector;let selector:Selector;keys(s,s?.kind==='role'?['kind','roleId']:['kind','agentId']);
    if(s.kind==='role'){if(!id(s.roleId)||!roles.has(s.roleId))throw Error('WORKFLOW_ROLE_UNAVAILABLE');selector=Object.freeze({kind:'role',roleId:s.roleId});}
    else if(s.kind==='agent'){if(!id(s.agentId)||!agents.has(s.agentId))throw Error('WORKFLOW_AGENT_UNAVAILABLE');selector=Object.freeze({kind:'agent',agentId:s.agentId});}else throw Error('WORKFLOW_SELECTOR_INVALID');
    const p=node.permissions;keys(p,['write','commands','network','merge']);if(!['write','commands','network'].every(k=>['allow','deny'].includes(p[k as keyof Permissions]))||p.merge!=='deny')throw Error('WORKFLOW_PERMISSION_INVALID');
    return Object.freeze({id:node.id,kind:'work',selector,permissions:Object.freeze({network:p.network,write:p.write,commands:p.commands,merge:'deny'})});
   }
   default:throw Error('WORKFLOW_NODE_INVALID');
  }
 }).sort((a,b)=>compare(a.id,b.id));
 const byId=new Map(nodes.map(n=>[n.id,n]));if(byId.size!==nodes.length||byId.get(source.start)?.kind!=='start'||nodes.filter(n=>n.kind==='start').length!==1||!nodes.some(n=>n.kind==='done'))throw Error('WORKFLOW_START_OR_NODE_CONFLICT');
 const edgeKeys=new Set<string>();const edges:WorkflowEdge[]=source.edges.map((e:WorkflowEdge):WorkflowEdge=>{
  keys(e,['from','to','on','retry']);if(!id(e.from)||!id(e.to))throw Error('WORKFLOW_EDGE_INVALID');const from=byId.get(e.from),to=byId.get(e.to);if(!from||!to)throw Error('WORKFLOW_EDGE_TARGET_MISSING');
  const allowed=from.kind==='start'?['next']:from.kind==='approval'?['approved','rejected']:from.kind==='work'?[...requiredWork,'qa-failed','requirements-conflict']:[];
  if(!allowed.includes(e.on))throw Error('WORKFLOW_CONDITION_INVALID');const key=e.from+':'+e.on;if(edgeKeys.has(key))throw Error('WORKFLOW_NONDETERMINISTIC_EDGE');edgeKeys.add(key);
  const expectedReason=e.on==='error'?'failure':e.on==='cancelled'?'cancelled':e.on==='quota'?'quota':e.on==='auth-required'?'auth':undefined;
  if(expectedReason&&(to.kind!=='pause'||to.reason!==expectedReason))throw Error('WORKFLOW_FAILURE_ROUTE_INVALID');
  if(['qa-failed','requirements-conflict','rejected'].includes(e.on)&&to.kind!=='work'&&!(to.kind==='pause'&&to.reason==='owner'))throw Error('WORKFLOW_RESOLUTION_ROUTE_INVALID');
  if(e.on==='approved'&&from.kind==='approval'&&from.purpose==='merge'&&to.kind!=='done')throw Error('WORKFLOW_MERGE_ROUTE_INVALID');
  let retry:WorkflowEdge['retry'];if(e.retry!==undefined){keys(e.retry,['maxAttempts','exhausted']);const max=e.retry.maxAttempts,exhausted=byId.get(e.retry.exhausted);if(!retryConditions.has(e.on)||!Number.isSafeInteger(max)||max<1||max>1000||e.on==='qa-failed'&&max>3||!exhausted||exhausted.kind!=='pause'||exhausted.reason!=='owner')throw Error('WORKFLOW_RETRY_INVALID');retry=Object.freeze({maxAttempts:max,exhausted:e.retry.exhausted});}
  if(e.on==='qa-failed'&&!retry)throw Error('WORKFLOW_QA_RETRY_REQUIRED');
  return Object.freeze({from:e.from,to:e.to,on:e.on,...(retry?{retry}:{})});
 }).sort((a,b)=>compare(a.from,b.from)||compare(a.on,b.on));
 for(const n of nodes){const required=n.kind==='start'?['next']:n.kind==='work'?requiredWork:n.kind==='approval'?['approved','rejected']:[];if(required.some(on=>!edgeKeys.has(n.id+':'+on)))throw Error('WORKFLOW_REQUIRED_ROUTE_MISSING');}
 const reached=new Set<string>();const visit=(at:string)=>{if(reached.has(at))return;reached.add(at);for(const e of edges.filter(e=>e.from===at)){visit(e.to);if(e.retry)visit(e.retry.exhausted);}};visit(source.start);if(reached.size!==nodes.length)throw Error('WORKFLOW_UNREACHABLE_NODE');
 // Every possible cycle must cross a bounded retry edge. The future interpreter
 // must retain monotonic attempt counters; metadata alone is not runtime AC07.
 const visiting=new Set<string>(),visited=new Set<string>();const dag=(at:string)=>{if(visiting.has(at))throw Error('WORKFLOW_UNBOUNDED_CYCLE');if(visited.has(at))return;visiting.add(at);for(const e of edges.filter(e=>e.from===at&&!e.retry))dag(e.to);visiting.delete(at);visited.add(at);};for(const n of nodes)dag(n.id);
 const graph=Object.freeze({start:source.start,nodes:Object.freeze(nodes),edges:Object.freeze(edges)});if(Buffer.byteLength(JSON.stringify(graph))>262144)throw Error('WORKFLOW_SIZE_LIMIT');return graph;
}
export function createWorkflowVersion(input:WorkflowInput,catalog:WorkflowCatalog):WorkflowVersion{
 keys(input,['id','projectId','version','approvalRef','graph']);if(!id(input.id)||!id(input.projectId)||!id(input.approvalRef)||!Number.isSafeInteger(input.version)||input.version<1)throw Error('WORKFLOW_VERSION_INVALID');
 const body=Object.freeze({id:input.id,projectId:input.projectId,version:input.version,approvalRef:input.approvalRef,graph:validateWorkflow(input.graph,catalog)});return Object.freeze({...body,hash:digest(body)});
}
export function verifyWorkflowVersion(source:WorkflowVersion,catalog:WorkflowCatalog):WorkflowVersion{
 keys(source,['id','projectId','version','approvalRef','graph','hash']);const {hash,...body}=source,actual=createWorkflowVersion(body,catalog);if(actual.hash!==hash)throw Error('WORKFLOW_HASH_MISMATCH');return actual;
}
export function defaultWorkflow(roles:Readonly<{analyst:string;developer:string;tester:string}>):WorkflowGraph{
 keys(roles,['analyst','developer','tester']);if(!Object.values(roles).every(id))throw Error('WORKFLOW_ROLE_UNAVAILABLE');
 const deny:Permissions={network:'deny',write:'deny',commands:'deny',merge:'deny'};
 const work=(nodeId:string,roleId:string,permissions=deny):WorkflowNode=>({id:nodeId,kind:'work',selector:{kind:'role',roleId},permissions});
 const nodes:WorkflowNode[]=[{id:'backlog',kind:'start'},work('analysis',roles.analyst),{id:'analysis-review',kind:'approval',purpose:'analysis',binding:'artifact-hash'},work('development',roles.developer,{...deny,write:'allow',commands:'allow'}),work('qa',roles.tester),{id:'approval',kind:'approval',purpose:'merge',binding:'exact-commit'},{id:'done',kind:'done'},...(['owner','failure','cancelled','quota','auth'] as const).map(reason=>({id:'paused-'+reason,kind:'pause' as const,reason}))];
 const edges:WorkflowEdge[]=[{from:'backlog',to:'analysis',on:'next'},{from:'analysis',to:'analysis-review',on:'completed'},{from:'analysis-review',to:'development',on:'approved'},{from:'analysis-review',to:'paused-owner',on:'rejected'},{from:'development',to:'qa',on:'completed'},{from:'qa',to:'approval',on:'completed'},{from:'qa',to:'development',on:'qa-failed',retry:{maxAttempts:3,exhausted:'paused-owner'}},{from:'approval',to:'done',on:'approved'},{from:'approval',to:'paused-owner',on:'rejected'},...(['development','qa'] as const).map(from=>({from,to:'analysis',on:'requirements-conflict' as const,retry:{maxAttempts:3,exhausted:'paused-owner'}}))];
 for(const from of ['analysis','development','qa'])for(const [on,to] of [['error','failure'],['cancelled','cancelled'],['quota','quota'],['auth-required','auth']] as const)edges.push({from,to:'paused-'+to,on});
 return validateWorkflow({start:'backlog',nodes,edges},{roles:[...new Set(Object.values(roles))],agents:[]});
}
