import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultWorkflow,validateWorkflow,createWorkflowVersion,verifyWorkflowVersion} from '@agent-studio/workflow-engine';
import type {WorkflowGraph,WorkflowCatalog,WorkflowNode,WorkflowVersion} from '@agent-studio/workflow-engine';
const roles={analyst:'role-analysis',developer:'role-development',tester:'role-qa'},catalog:WorkflowCatalog={roles:Object.values(roles),agents:['agent-designer']};
const copy=()=>JSON.parse(JSON.stringify(defaultWorkflow(roles))) as WorkflowGraph;

for(const condition of ['qa-failed','requirements-conflict','rejected'] as const)test('QA-WF01 negative '+condition+' cannot mark workflow done',()=>{
 const graph=copy(),edges=graph.edges.map(edge=>edge.on===condition?{...edge,to:'done'}:edge);assert.throws(()=>validateWorkflow({...graph,edges},catalog));
});

const version=(graph:WorkflowGraph=copy(),n=1)=>createWorkflowVersion({id:'qa-workflow',projectId:'qa-project',version:n,approvalRef:'qa-owner',graph},catalog);

test('QA-WF02 canonical version deeply snapshots graph/catalog and ignores node/edge property order',()=>{
 const source=JSON.parse(JSON.stringify(copy())) as {start:string;nodes:WorkflowNode[];edges:Array<{from:string;to:string;on:string;retry?:{maxAttempts:number;exhausted:string}}>},v=version(source as WorkflowGraph),permuted={...source,nodes:[...source.nodes].reverse(),edges:[...source.edges].reverse()};assert.equal(version(permuted as WorkflowGraph).hash,v.hash);const work=source.nodes.find(n=>n.kind==='work') as unknown as {selector:{roleId:string};permissions:{write:string}};work.selector.roleId='changed';work.permissions.write='allow';source.edges.find(e=>e.retry)!.retry!.maxAttempts=999;source.nodes.reverse();assert.equal(verifyWorkflowVersion(v,catalog).hash,v.hash);for(const n of v.graph.nodes){assert.equal(Object.isFrozen(n),true);if(n.kind==='work'){assert.equal(Object.isFrozen(n.selector),true);assert.equal(Object.isFrozen(n.permissions),true);}}for(const e of v.graph.edges){assert.equal(Object.isFrozen(e),true);if(e.retry)assert.equal(Object.isFrozen(e.retry),true);}assert.equal(Object.isFrozen(v.graph.nodes),true);assert.equal(Object.isFrozen(v.graph.edges),true);
});

test('QA-WF03 forged provenance/project/version/hash or injected provider selector metadata fail closed',()=>{
 const v=version();for(const change of [{projectId:'foreign-project'},{approvalRef:'different-owner'},{version:2},{hash:'0'.repeat(64)}])assert.throws(()=>verifyWorkflowVersion({...v,...change},catalog));for(const extra of [{providerId:'codex'},{accountId:'account-override'},{profileId:'profile-override'}]){const g=copy(),nodes=g.nodes.map(n=>n.kind==='work'?{...n,selector:{...n.selector,...extra}}:n);assert.throws(()=>validateWorkflow({...g,nodes} as WorkflowGraph,catalog),/SCHEMA_INVALID/);}assert.throws(()=>validateWorkflow(copy(),{roles:[],agents:catalog.agents}),/ROLE_UNAVAILABLE/);
});

test('QA-WF04 new Designer agent selector graph version keeps old snapshot unchanged and checks availability',()=>{
 const old=version(),g=copy(),analysis=g.nodes.find(n=>n.id==='analysis') as Extract<WorkflowNode,{kind:'work'}>,designer:WorkflowNode={...analysis,id:'designer',selector:{kind:'agent',agentId:'agent-designer'}},nodes=[...g.nodes,designer],edges=[...g.edges.map(e=>e.from==='analysis-review'&&e.on==='approved'?{...e,to:'designer'}:e),...g.edges.filter(e=>e.from==='analysis').map(e=>({...e,from:'designer',to:e.on==='completed'?'development':e.to}))];const next=version({...g,nodes,edges},2);assert.notEqual(next.hash,old.hash);assert.equal(old.graph.nodes.some(n=>n.id==='designer'),false);assert.equal(verifyWorkflowVersion(old,catalog).hash,old.hash);assert.throws(()=>validateWorkflow(next.graph,{roles:catalog.roles,agents:[]}),/AGENT_UNAVAILABLE/);assert.equal((next.graph.nodes.find(n=>n.id==='designer') as Extract<WorkflowNode,{kind:'work'}>).selector.kind,'agent');
});

test('QA-WF05 QA retry bounds/exhaustion and forbidden retry conditions cannot bypass owner pause metadata',()=>{
 for(const maxAttempts of [NaN,0,-1,3.5,4,Number.MAX_SAFE_INTEGER]){const g=copy();assert.throws(()=>validateWorkflow({...g,edges:g.edges.map(e=>e.on==='qa-failed'?{...e,retry:{maxAttempts,exhausted:'paused-owner'}}:e)},catalog),/RETRY_INVALID/);}for(const exhausted of ['done','paused-quota','qa','missing']){const g=copy();assert.throws(()=>validateWorkflow({...g,edges:g.edges.map(e=>e.on==='qa-failed'?{...e,retry:{maxAttempts:3,exhausted}}:e)},catalog),/RETRY_INVALID/);}const g=copy();assert.throws(()=>validateWorkflow({...g,edges:g.edges.map(e=>e.from==='development'&&e.on==='completed'?{...e,retry:{maxAttempts:3,exhausted:'paused-owner'}}:e)},catalog),/RETRY_INVALID/);for(const maxAttempts of [1,3])assert.equal(validateWorkflow({...g,edges:g.edges.map(e=>e.on==='qa-failed'?{...e,retry:{maxAttempts,exhausted:'paused-owner'}}:e)},catalog).edges.find(e=>e.on==='qa-failed')?.retry?.maxAttempts,maxAttempts);
});

test('QA-WF06 every work negative state route is mandatory, correctly typed and deterministic',()=>{
 for(const on of ['completed','error','cancelled','quota','auth-required']){const g=copy();assert.throws(()=>validateWorkflow({...g,edges:g.edges.filter(e=>!(e.from==='development'&&e.on===on))},catalog),/REQUIRED_ROUTE_MISSING/);}for(const [on,target] of [['error','paused-owner'],['cancelled','paused-quota'],['quota','paused-auth'],['auth-required','paused-failure']] as const){const g=copy();assert.throws(()=>validateWorkflow({...g,edges:g.edges.map(e=>e.from==='development'&&e.on===on?{...e,to:target}:e)},catalog),/FAILURE_ROUTE_INVALID/);}const g=copy();assert.throws(()=>validateWorkflow({...g,edges:[...g.edges,{from:'development',to:'done',on:'completed'}]},catalog),/NONDETERMINISTIC/);assert.throws(()=>validateWorkflow({...g,nodes:[...g.nodes,{id:'orphan',kind:'pause',reason:'owner'}]},catalog),/UNREACHABLE/);
});

test('QA-WF07 a separate bounded loop does not legalize another unbounded reachable cycle',()=>{
 const g=copy(),edges=g.edges.map(e=>e.from==='analysis-review'&&e.on==='approved'?{...e,to:'approval'}:e.from==='analysis-review'&&e.on==='rejected'?{...e,to:'development'}:e.from==='qa'&&e.on==='completed'?{...e,to:'development'}:e);assert.throws(()=>validateWorkflow({...g,edges},catalog),/UNBOUNDED_CYCLE/);const duplicates={...g,nodes:[...g.nodes,{id:'analysis',kind:'done' as const}]};assert.throws(()=>validateWorkflow(duplicates,catalog),/NODE_CONFLICT/);assert.throws(()=>validateWorkflow({...g,start:'development'},catalog),/START_OR_NODE_CONFLICT/);
});

test('QA-WF08 approval bindings/merge grants and outgoing terminal transitions cannot be forged',()=>{
 const g=copy();for(const binding of ['none','artifact-hash'])assert.throws(()=>validateWorkflow({...g,nodes:g.nodes.map(n=>n.id==='approval'?{...n,binding}:n) as WorkflowNode[]},catalog),/APPROVAL_BINDING_INVALID/);for(const merge of ['allow','approval-required'])assert.throws(()=>validateWorkflow({...g,nodes:g.nodes.map(n=>n.kind==='work'?{...n,permissions:{...n.permissions,merge}}:n) as WorkflowNode[]},catalog),/PERMISSION_INVALID/);assert.throws(()=>validateWorkflow({...g,edges:g.edges.map(e=>e.from==='approval'&&e.on==='approved'?{...e,to:'development'}:e)},catalog),/MERGE_ROUTE_INVALID/);assert.throws(()=>validateWorkflow({...g,edges:[...g.edges,{from:'done',to:'analysis',on:'next'}]},catalog),/CONDITION_INVALID/);assert.throws(()=>validateWorkflow({...g,edges:[...g.edges,{from:'paused-owner',to:'analysis',on:'next'}]},catalog),/CONDITION_INVALID/);
});
