import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {RuleHostGateway} from '@agent-studio/provider-headless';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {AgentEvent} from '@agent-studio/provider-sdk';
import {studio,managedInput} from './phase2-helpers.ts';
import {temporary,collect} from './helpers.ts';
import {denyHostPolicy} from './host-rule-helpers.ts';
import {actionReceipt} from './action-ledger-helpers.ts';

for(const unknown of [false,true])test('managed core/journal durable '+(unknown?'unknown pauses admission and preserves quota':'completed action cannot replay in fresh execution'),async()=>{
 const f=await studio({ruleEnforcement:true}),workspace=temporary('action-core-'),taskId=randomUUID();let effects=0,launches=0;
 f.journal.rules.publish({id:'allow-command',version:1,scope:{type:'global'},kind:'permission',key:'commands',value:'allow',mandatory:false,approvalRef:'fixture-owner'},0);
 const rules=f.journal.rules.preview({projectId:'fixture-project',agentId:f.agent.id,taskId,workflowId:'fixture-workflow'}),rulePin={workflowId:rules.context.workflowId,effectiveHash:rules.hash};
 f.fake.execute=async function*(request){
  launches++;let seq=0;const event=(payload:Record<string,unknown>)=>({executionId:request.executionId,sequence:++seq,timestamp:new Date().toISOString(),...payload}) as AgentEvent;
  yield event({type:'started'});
  const gateway=new RuleHostGateway({execution:{executionId:request.executionId,projectId:request.projectId,taskId:request.taskId},rules:request.rules!,expectedHash:f.journal.rules.execution(request.executionId)!.hash,workspace,tools:'allowed',policy:{...denyHostPolicy,commands:'allow'},commandIds:['fixture-check'],origins:[],ledger:f.journal.actions,requireDurableLedger:true,command:async()=>{effects++;if(unknown)throw Error('SYNTHETIC_UNKNOWN');return {exitCode:0};}});
  try{yield event({type:'tool_request',toolName:'host-command',arguments:{actionId:'core-action'}});await gateway.dispatch({executionId:request.executionId,actionId:'core-action',kind:'command',commandId:'fixture-check'},request.signal);yield event({type:'tool_result',succeeded:true});yield event({type:'completed'});}
  catch{yield event(unknown?{type:'error',code:'RATE_LIMIT',retryAfterSeconds:60}:{type:'error',code:'PROVIDER_ERROR'});}
 };
 try{
  const run=managedInput(f.agent.id,{taskId,rulePin}),events=await collect(f.manager.execute(run));assert.equal(events.at(-1)?.type,unknown?'error':'completed');assert.equal(effects,1);
  const other=new SQLiteExecutionJournal(f.directory);try{assert.equal(other.actions.get(run.executionId,'core-action')?.outcome,unknown?'unknown':'completed');}finally{other.close();}
  if(unknown){
   await assert.rejects(collect(f.manager.execute(managedInput(f.agent.id,{taskId,rulePin}))),/TASK_PAUSED_QUOTA/);assert.equal(launches,1);
   const intent=f.journal.actions.get(run.executionId,'core-action')!;f.journal.actions.reconcile(actionReceipt(run.executionId,'core-action',intent.intentHash));assert.equal(f.journal.actions.pending(taskId),false);assert.equal(f.journal.get(run.executionId)?.state,'paused_quota');
   await assert.rejects(collect(f.manager.execute(managedInput(f.agent.id,{taskId,rulePin}))),/TASK_PAUSED_QUOTA/);assert.equal(launches,1);
  }else{const next=await collect(f.manager.execute(managedInput(f.agent.id,{taskId,rulePin})));assert.equal(next.at(-1)?.type,'error');assert.equal(effects,1);assert.equal(launches,2);}
  assert.equal((await f.manager.shutdown()).canCloseJournal,true);
 }finally{f.journal.close();}
});
