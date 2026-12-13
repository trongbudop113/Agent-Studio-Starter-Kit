/** Explicit main-owned workflow composition. Never installed by default or selected by renderer. */
import {randomUUID} from 'node:crypto';
import type {SQLiteExecutionJournal,WorkflowStep,WorkflowHandoff,SoloTransfer,WorkflowRecoveryPlan,WorkflowRecoveryReceipt} from '@agent-studio/database';
import type {WorkflowCoordinator} from '@agent-studio/runtime';
import type {SoloOperationHost} from './agent-progress-service.js';
export interface SoloExecutionConfiguration {
 readonly request:string;readonly controls:WorkflowStep['controls'];readonly policy:WorkflowStep['policy'];readonly evidence:WorkflowHandoff['evidence'];
 readonly recovery?:Readonly<{plan:WorkflowRecoveryPlan;receipt:WorkflowRecoveryReceipt}>;
 readonly transfer?:SoloTransfer;
}
export function createSoloWorkflowHost(journal:SQLiteExecutionJournal,coordinator:WorkflowCoordinator,configuration:(runId:string)=>SoloExecutionConfiguration|undefined){
 if(!journal.solo||!coordinator.usesJournal(journal))throw Error('SOLO_OPERATION_HOST_MISMATCH');
 const jobs=new Map<string,Promise<void>>(),controllers=new Map<string,AbortController>(),transferred=new Set<string>(),failures=new Map<string,string>();let closing=false;
 const inspect=(runId:string)=>{const run=journal.workflows.get(runId),assignment=journal.solo!.get(runId);if(!assignment)throw Error('SOLO_OPERATION_NOT_SOLO');return {run,assignment,detail:journal.workflows.inspectTask(run.projectId,runId)!};};
 const host:SoloOperationHost={usesJournal:value=>value===journal,available(runId,action){if(closing)return false;const c=configuration(runId);if(!c)return false;const {run,detail}=inspect(runId),step=detail.steps.at(-1);if(action==='execute')return !run.state.recovery&&!jobs.has(runId)&&(run.state.nodeId==='solo-start'&&detail.stepTotal===0||run.state.nodeId==='solo-work'&&step?.finished===true&&step.executionState==='interrupted');if(action==='cancel')return !!step&&step.executionState==='running';if(action==='recover')return !!c.recovery&&!!step&&step.executionState==='interrupted'&&c.recovery.plan.sourceExecutionId===step.executionId;return !!c.transfer&&c.transfer.sourceRunId===runId&&run.state.nodeId==='solo-output-complete'&&!transferred.has(runId);},
 prepare(request){const original=configuration(request.runId);if(!original)throw Error('SOLO_OPERATION_UNAVAILABLE');const config=JSON.parse(JSON.stringify(original)) as SoloExecutionConfiguration;return {detail:'Workflow/core/journal; không tự đổi Agent hoặc merge.',async commit(guard,admissionGuard=guard){guard();if(JSON.stringify(configuration(request.runId))!==JSON.stringify(config)||!host.available(request.runId,request.action))throw Error('SOLO_OPERATION_STALE');const {run,assignment,detail}=inspect(request.runId);if(run.revision!==request.revision)throw Error('SOLO_OPERATION_STALE');
 if(request.action==='cancel'){const step=detail.steps.at(-1)!;if(!coordinator.cancel(step.executionId))throw Error('SOLO_CANCEL_NOT_CONFIRMED');return;}
 if(request.action==='recover'){coordinator.applyRecovery(config.recovery!.plan,config.recovery!.receipt);return;}
 if(request.action==='handoff'){journal.solo!.handoff(config.transfer!);transferred.add(run.runId);return;}
 const active=run.state.nodeId==='solo-start'?journal.workflows.advance(run.runId,run.revision,{eventId:randomUUID(),type:'next'}):run,step=journal.workflows.planStep(run.runId,active.revision,{executionId:randomUUID(),agentId:assignment.agentId,request:config.request,controls:config.controls,policy:config.policy});
 const controller=new AbortController();controllers.set(run.runId,controller);const stream=coordinator.execute(step,config.request,controller.signal,admissionGuard)[Symbol.asyncIterator]();
 let admittedResolve:()=>void=()=>{},admittedReject:(error:unknown)=>void=()=>{};const admitted=new Promise<void>((resolve,reject)=>{admittedResolve=resolve;admittedReject=reject;});
 // Track preparation before invoking the asynchronous generator, so shutdown drains it too.
 const job=Promise.resolve().then(async()=>{let acknowledged=false;try{if(closing)throw Error('SOLO_HOST_CLOSING');const first=await stream.next();if(first.done||closing)throw Error('SOLO_EXECUTION_NO_EVENT');acknowledged=true;admittedResolve();while(!(await stream.next()).done){}const execution=journal.get(step.executionId);if(!execution)throw Error('SOLO_EXECUTION_MISSING');coordinator.finish(run.runId,active.revision,{executionId:step.executionId,sequence:execution.lastSequence,decision:'completed',evidence:config.evidence});}catch(error){failures.set(run.runId,'SOLO_EXECUTION_NEEDS_RECONCILIATION');if(!acknowledged)admittedReject(error);}finally{controller.abort();try{await stream.return?.(undefined);}catch{}jobs.delete(run.runId);controllers.delete(run.runId);}});jobs.set(run.runId,job);await admitted;
 }};}};
 return Object.freeze({...host,failure:(runId:string)=>failures.get(runId),async idle(){await Promise.all([...jobs.values()]);},async shutdown(){closing=true;for(const controller of controllers.values())controller.abort();for(const runId of jobs.keys()){const step=inspect(runId).detail.steps.at(-1);if(step)coordinator.cancel(step.executionId);}await Promise.all([...jobs.values()]);}});
}
