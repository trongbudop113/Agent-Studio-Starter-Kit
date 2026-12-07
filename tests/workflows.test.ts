import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorkflowVersion,verifyWorkflowVersion,validateWorkflow,defaultWorkflow} from '@agent-studio/workflow-engine';
import type {WorkflowGraph,WorkflowNode,WorkflowInput,WorkflowCatalog} from '@agent-studio/workflow-engine';
const roles={analyst:'role-analysis',developer:'role-dev',tester:'role-test'};
const catalog:WorkflowCatalog={roles:[...Object.values(roles),'role-design'],agents:['agent-fixed']};
const graph=()=>defaultWorkflow(roles);
const version=(g:WorkflowGraph=graph(),n=1)=>createWorkflowVersion({id:'workflow-default',projectId:'project-fixture',version:n,approvalRef:'owner-fixture',graph:g},catalog);
const clone=()=>JSON.parse(JSON.stringify(graph())) as {start:string;nodes:WorkflowNode[];edges:Array<{from:string;to:string;on:string;retry?:{maxAttempts:number;exhausted:string}}>};

test('default graph uses stable role IDs and explicit failure/approval/QA retry routes as data only',()=>{
 const v=version();assert.equal(v.graph.start,'backlog');assert.equal(v.graph.nodes.filter(n=>n.kind==='work').length,3);for(const node of v.graph.nodes)if(node.kind==='work')assert.equal(node.selector.kind,'role');
 assert.deepEqual(v.graph.edges.find(e=>e.on==='qa-failed')?.retry,{maxAttempts:3,exhausted:'paused-owner'});assert.equal(v.graph.edges.find(e=>e.from==='qa'&&e.on==='qa-failed')?.to,'development');assert.equal(v.graph.edges.find(e=>e.from==='development'&&e.on==='requirements-conflict')?.to,'analysis');
 assert.deepEqual(v.graph.nodes.find(n=>n.id==='approval'),{id:'approval',kind:'approval',purpose:'merge',binding:'exact-commit'});assert.equal(Object.isFrozen(v.graph.edges),true);assert.equal(defaultWorkflow({analyst:'one-role',developer:'one-role',tester:'one-role'}).nodes.filter(n=>n.kind==='work').length,3);
});

test('canonical hash ignores input order and nested caller mutation cannot change version/pin',()=>{
 const source=clone(),v=version(source as WorkflowGraph);source.edges.reverse();source.nodes.reverse();assert.equal(version(source as WorkflowGraph).hash,v.hash);source.edges[0]!.to='changed';assert.equal(verifyWorkflowVersion(v,catalog).hash,v.hash);assert.throws(()=>{(v.graph.edges[0] as {to:string}).to='changed';},TypeError);assert.ok(Object.isFrozen(v.graph.nodes.find(n=>n.kind==='work')?.permissions));
});

test('Designer is inserted through a new role-ID graph version while original snapshot stays unchanged',()=>{
 const old=version(),g=clone(),base=g.nodes.find(n=>n.id==='analysis')!;assert.equal(base.kind,'work');const designer:WorkflowNode={...(base as Extract<WorkflowNode,{kind:'work'}>),id:'design',selector:{kind:'role',roleId:'role-design'}};
 g.nodes.push(designer);g.edges.find(e=>e.from==='analysis-review'&&e.on==='approved')!.to='design';g.edges.push(...g.edges.filter(e=>e.from==='analysis').map(e=>({...e,from:'design',to:e.on==='completed'?'development':e.to})));
 const next=version(g as WorkflowGraph,2);assert.notEqual(next.hash,old.hash);assert.equal(old.graph.nodes.some(n=>n.id==='design'),false);assert.equal(verifyWorkflowVersion(old,catalog).hash,old.hash);assert.equal(next.graph.nodes.find(n=>n.id==='design')?.kind,'work');
});

test('unknown role/agent and provider/account selector extensions cannot validate',()=>{
 const g=clone(),work=g.nodes.find(n=>n.id==='development') as Extract<WorkflowNode,{kind:'work'}>;
 assert.throws(()=>validateWorkflow(graph(),{roles:[],agents:[]}),/ROLE_UNAVAILABLE/);
 g.nodes[g.nodes.indexOf(work)]={...work,selector:{kind:'agent',agentId:'agent-fixed'}};assert.equal(version(g as WorkflowGraph).graph.nodes.find(n=>n.id==='development')?.kind,'work');assert.throws(()=>validateWorkflow(g as WorkflowGraph,{roles:catalog.roles,agents:[]}),/AGENT_UNAVAILABLE/);
 (g.nodes.find(n=>n.id==='development') as unknown as {selector:unknown}).selector={kind:'agent',agentId:'agent-fixed',accountId:'account-override'};assert.throws(()=>version(g as WorkflowGraph),/SCHEMA_INVALID/);
});

test('missing, ambiguous, unreachable and dangling routes block graphs',()=>{
 const g=clone();g.edges=g.edges.filter(e=>!(e.from==='qa'&&e.on==='quota'));assert.throws(()=>version(g as WorkflowGraph),/REQUIRED_ROUTE_MISSING/);
 const ambiguous=clone();ambiguous.edges.push({from:'backlog',to:'done',on:'next'});assert.throws(()=>version(ambiguous as WorkflowGraph),/NONDETERMINISTIC/);
 const unreachable=clone();unreachable.nodes.push({id:'unused',kind:'pause',reason:'owner'});assert.throws(()=>version(unreachable as WorkflowGraph),/UNREACHABLE/);
 const missing=clone();missing.edges[0]!.to='missing';assert.throws(()=>version(missing as WorkflowGraph),/TARGET_MISSING/);
});

test('unbounded cycles and invalid QA retry budgets/exhaustion destinations are rejected',()=>{
 const cycle=clone();cycle.edges.find(e=>e.from==='development'&&e.on==='completed')!.to='analysis';cycle.edges.find(e=>e.from==='development'&&e.on==='requirements-conflict')!.to='qa';assert.throws(()=>version(cycle as WorkflowGraph),/UNBOUNDED_CYCLE/);
 for(const maxAttempts of [0,4,1.5,Infinity]){const g=clone();g.edges.find(e=>e.on==='qa-failed')!.retry!.maxAttempts=maxAttempts;assert.throws(()=>version(g as WorkflowGraph),/RETRY_INVALID/);}
 const noRetry=clone();delete noRetry.edges.find(e=>e.on==='qa-failed')!.retry;assert.throws(()=>version(noRetry as WorkflowGraph),/QA_RETRY_REQUIRED/);
 const exhausted=clone();exhausted.edges.find(e=>e.on==='qa-failed')!.retry!.exhausted='paused-quota';assert.throws(()=>version(exhausted as WorkflowGraph),/RETRY_INVALID/);
});

test('approval binding, merge permission and failure routes fail closed without granting execution',()=>{
 const g=clone(),approval=g.nodes.find(n=>n.id==='approval') as unknown as {binding:string};approval.binding='artifact-hash';assert.throws(()=>version(g as WorkflowGraph),/APPROVAL_BINDING_INVALID/);
 const permissions=clone();(permissions.nodes.find(n=>n.kind==='work') as unknown as {permissions:{merge:string}}).permissions.merge='approval-required';assert.throws(()=>version(permissions as WorkflowGraph),/PERMISSION_INVALID/);
 const route=clone();route.edges.find(e=>e.on==='cancelled')!.to='paused-failure';assert.throws(()=>version(route as WorkflowGraph),/FAILURE_ROUTE_INVALID/);
 const terminal=clone();terminal.edges.push({from:'done',to:'analysis',on:'next'});assert.throws(()=>version(terminal as WorkflowGraph),/CONDITION_INVALID/);
});

test('forged version/provenance hashes, unknown schema and bounded input limits are rejected',()=>{
 const v=version();for(const change of [{projectId:'other-project'},{version:2},{approvalRef:'other-owner'}])assert.throws(()=>verifyWorkflowVersion({...v,...change},catalog),/HASH_MISMATCH/);
 assert.throws(()=>createWorkflowVersion({...v,hash:undefined} as unknown as WorkflowInput,catalog),/SCHEMA_INVALID/);
 assert.throws(()=>validateWorkflow({...graph(),extra:true} as WorkflowGraph,catalog),/SCHEMA_INVALID/);assert.throws(()=>validateWorkflow(graph(),{roles:['dup','dup'],agents:[]}),/CATALOG_INVALID/);
 const large=clone();for(let n=0;n<128;n++)large.nodes.push({id:'extra-'+n,kind:'pause',reason:'owner'});assert.throws(()=>version(large as WorkflowGraph),/GRAPH_INVALID/);
});
