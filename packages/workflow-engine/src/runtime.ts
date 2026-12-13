import {assign,createActor,createMachine} from 'xstate';
import type {AnyStateMachine,AnyMachineSnapshot} from 'xstate';
import type {WorkflowVersion,Condition} from './index.js';
export interface WorkflowCounters {readonly retries:Readonly<Record<string,number>>;readonly qaFailures:number}
export interface WorkflowSnapshot {readonly schemaVersion:1;readonly workflowHash:string;readonly nodeId:string;readonly counters:WorkflowCounters;readonly actor:unknown;readonly recovery?:true}
const copy=<T>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
function freeze<T>(v:T):T{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
function exact(v:unknown,allowed:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw Error('WORKFLOW_SNAPSHOT_INVALID');}
function validateSnapshot(version:WorkflowVersion,source:WorkflowSnapshot,aliases:Map<string,string>):void{
 exact(source,['schemaVersion','workflowHash','nodeId','counters','actor','recovery']);if(source.schemaVersion!==1||source.workflowHash!==version.hash||!aliases.has(source.nodeId)||source.recovery!==undefined&&source.recovery!==true)throw Error('WORKFLOW_SNAPSHOT_INVALID');
 const c=source.counters;exact(c,['retries','qaFailures']);if(!Number.isSafeInteger(c.qaFailures)||c.qaFailures<0||c.qaFailures>3)throw Error('WORKFLOW_SNAPSHOT_INVALID');
 const retries=c.retries;if(!retries||typeof retries!=='object'||Array.isArray(retries))throw Error('WORKFLOW_SNAPSHOT_INVALID');let qaTotal=0;
 for(const [key,value] of Object.entries(retries)){const e=version.graph.edges.find(e=>e.from+':'+e.on===key&&e.retry);if(!e||!Number.isSafeInteger(value)||value<1||value>e.retry!.maxAttempts)throw Error('WORKFLOW_SNAPSHOT_INVALID');if(e.on==='qa-failed')qaTotal+=value;}
 if(qaTotal!==c.qaFailures)throw Error('WORKFLOW_SNAPSHOT_INVALID');
 const a=source.actor;exact(a,['status','value','historyValue','context','children']);const node=version.graph.nodes.find(n=>n.id===source.nodeId)!;
 if(source.recovery&&node.kind!=='work')throw Error('WORKFLOW_SNAPSHOT_INVALID');
 if(a['value']!==(source.recovery?'r'+aliases.get(source.nodeId):aliases.get(source.nodeId))||a['status']!==(node.kind==='pause'||node.kind==='done'?'done':'active')||JSON.stringify(a['context'])!==JSON.stringify(c))throw Error('WORKFLOW_SNAPSHOT_INVALID');
 exact(a['historyValue'],[]);exact(a['children'],[]);
 if(c.qaFailures===3&&!(node.kind==='pause'&&node.reason==='owner'))throw Error('WORKFLOW_SNAPSHOT_INVALID');
}
function machineFor(version:WorkflowVersion):{machine:AnyStateMachine;aliases:Map<string,string>;reverse:Map<string,string>}{
 const aliases=new Map(version.graph.nodes.map((n,i)=>[n.id,'s'+i])),reverse=new Map([...aliases].map(([k,v])=>[v,k]));
 const states:Record<string,object>=Object.create(null) as Record<string,object>;
 for(const node of version.graph.nodes){
  const on:Record<string,unknown>=Object.create(null) as Record<string,unknown>;
  for(const edge of version.graph.edges.filter(e=>e.from===node.id)){
   const key=edge.from+':'+edge.on;
   const increment=assign(({context}:{context:WorkflowCounters})=>({retries:{...context.retries,...(edge.retry?{[key]:(context.retries[key]??0)+1}:{})},qaFailures:context.qaFailures+(edge.on==='qa-failed'?1:0)}));
   const normal={target:aliases.get(edge.to)!,actions:increment};
   on[edge.on]=edge.retry?[
    {guard:({context}:{context:WorkflowCounters})=>edge.on==='qa-failed'&&context.qaFailures+1>=3||(context.retries[key]??0)+1>=edge.retry!.maxAttempts,target:aliases.get(edge.retry.exhausted)!,actions:increment},normal
   ]:normal;
  }
  if(node.kind==='work'){const recovery='r'+aliases.get(node.id)!;on['__enter_recovery']={target:recovery};states[recovery]={on:{__resume_recovery:{target:aliases.get(node.id)!}}};reverse.set(recovery,node.id);}
  states[aliases.get(node.id)!]={...(node.kind==='done'||node.kind==='pause'?{type:'final'}:{}),on};
 }
 return {machine:createMachine({id:'workflow-'+version.hash,initial:aliases.get(version.graph.start)!,context:{retries:{},qaFailures:0},states}),aliases,reverse};
}
function result(version:WorkflowVersion,reverse:Map<string,string>,actor:ReturnType<typeof createActor>):WorkflowSnapshot{
 const live=actor.getSnapshot() as AnyMachineSnapshot,nodeId=reverse.get(String(live.value));if(!nodeId)throw Error('WORKFLOW_SNAPSHOT_INVALID');
 const context=live.context as WorkflowCounters;
 return freeze({schemaVersion:1,workflowHash:version.hash,nodeId,counters:{retries:{...context.retries},qaFailures:context.qaFailures},actor:copy(actor.getPersistedSnapshot()),...(String(live.value).startsWith('rs')?{recovery:true as const}:{})});
}
/** No invokes, spawns, timers or effects. Only XState transitions are persisted. */
export function verifyWorkflowSnapshot(version:WorkflowVersion,source:WorkflowSnapshot):WorkflowSnapshot{
 validateSnapshot(version,source,machineFor(version).aliases);return freeze(copy(source));
}
export function initialWorkflowSnapshot(version:WorkflowVersion):WorkflowSnapshot{
 const {machine,reverse}=machineFor(version),actor=createActor(machine);try{actor.start();return result(version,reverse,actor);}finally{actor.stop();}
}
export function transitionWorkflow(version:WorkflowVersion,source:WorkflowSnapshot,event:Condition):WorkflowSnapshot{
 const {machine,aliases,reverse}=machineFor(version);validateSnapshot(version,source,aliases);
 if(source.recovery)throw Error('WORKFLOW_RECOVERY_ACTIVE');
 const actor=createActor(machine,{snapshot:copy(source.actor) as Parameters<typeof createActor>[1] extends {snapshot?:infer S}?S:never});
 try{
  actor.start();const before=result(version,reverse,actor);
  if(before.nodeId!==source.nodeId||JSON.stringify(before.counters)!==JSON.stringify(source.counters)||!aliases.has(source.nodeId))throw Error('WORKFLOW_SNAPSHOT_INVALID');
  const edge=version.graph.edges.find(e=>e.from===source.nodeId&&e.on===event);if(!edge)throw Error('WORKFLOW_EVENT_NOT_ALLOWED');
  actor.send({type:event});return result(version,reverse,actor);
 }finally{actor.stop();}
}
/** Privileged repository commands, separate from graph/model events. */
export function controlWorkflowRecovery(version:WorkflowVersion,source:WorkflowSnapshot,operation:'enter'|'resume'):WorkflowSnapshot{
 const {machine,aliases,reverse}=machineFor(version);validateSnapshot(version,source,aliases);
 if(!['enter','resume'].includes(operation)||version.graph.nodes.find(n=>n.id===source.nodeId)?.kind!=='work'||(operation==='enter'?source.recovery===true:source.recovery!==true))throw Error('WORKFLOW_RECOVERY_STATE_INVALID');
 const actor=createActor(machine,{snapshot:copy(source.actor) as never});try{actor.start();actor.send({type:operation==='enter'?'__enter_recovery':'__resume_recovery'});return result(version,reverse,actor);}finally{actor.stop();}
}

/** Main repository only: return a rejected packet to pinned work, retaining every retry counter. */
export function controlWorkflowHandoff(version:WorkflowVersion,source:WorkflowSnapshot,target:string):WorkflowSnapshot{
 const {aliases}=machineFor(version);validateSnapshot(version,source,aliases);
 const node=version.graph.nodes.find(n=>n.id===target);
 if(source.recovery||!node||!(node.kind==='work'||node.kind==='pause'&&node.reason==='owner'))throw Error('WORKFLOW_HANDOFF_CONTROL_INVALID');
 const actor={...(source.actor as Record<string,unknown>),value:aliases.get(target),status:node.kind==='pause'?'done':'active'};
 return verifyWorkflowSnapshot(version,{...source,nodeId:target,actor});
}
