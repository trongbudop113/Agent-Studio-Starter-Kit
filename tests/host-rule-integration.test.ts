import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {RuleHostGateway,StdioJsonProcess} from '@agent-studio/provider-headless';
import type {HostAction} from '@agent-studio/provider-headless';
import type {AgentEvent} from '@agent-studio/provider-sdk';
import {hash} from '@agent-studio/memory-engine';
import {studio,managedInput} from './phase2-helpers.ts';
import {temporary,collect} from './helpers.ts';
import {denyHostPolicy} from './host-rule-helpers.ts';

for(const allowed of [true,false])test('admitted rule pin -> mapped child input -> host gateway -> journal '+(allowed?'authorized effect':'denied effect'),async()=>{
 const f=await studio({ruleEnforcement:true}),workspace=temporary('host-action-integration-');let child:StdioJsonProcess|undefined,gateway:RuleHostGateway|undefined,closed=true;
 f.fake.execute=async function*(request){
  let seq=0;const event=(payload:Record<string,unknown>)=>({executionId:request.executionId,sequence:++seq,timestamp:new Date().toISOString(),...payload}) as AgentEvent;
  try{
   const stored=f.journal.rules.execution(request.executionId)!;gateway=new RuleHostGateway({execution:{executionId:request.executionId,projectId:request.projectId,taskId:request.taskId},rules:request.rules!,expectedHash:stored.hash,workspace,tools:request.controls?.tools??'allowed',policy:{...denyHostPolicy,write:'allow'},commandIds:[],origins:[]});
   const executable=realpathSync(process.execPath);child=new StdioJsonProcess({executable,sha256:hash(readFileSync(executable)),args:[fileURLToPath(new URL('./fixtures/host-rule-process.mjs',import.meta.url))],cwd:workspace,env:{PATH:'/usr/bin:/bin'},input:JSON.stringify({executionId:request.executionId,envelope:gateway.envelope})});closed=false;yield event({type:'started'});
   let done=false;for(;;){const frame=await child.next(request.signal);if(!frame)break;if(frame['type']==='action'){
    yield event({type:'tool_request',toolName:'host-write',arguments:{actionId:'write-once'}});await gateway.dispatch(frame['action'] as HostAction,request.signal);yield event({type:'tool_result',succeeded:true});
   }else if(frame['type']==='complete')done=true;else throw Error('INVALID_FIXTURE_FRAME');}
   if(!done||!await child.success())throw Error('INCOMPLETE_FIXTURE');closed=await child.close();if(!closed)throw Error('UNCONFIRMED');yield event({type:'completed'});
  }catch{yield event({type:'error',code:'PROVIDER_ERROR'});}finally{if(child&&!closed)closed=await child.close();}
 };
 f.fake.cancel=async()=>{if(child)closed=await child.close();return {found:!!child};};f.fake.waitForIdle=async(_profile,timeout)=>{const end=Date.now()+timeout;while((!closed||gateway&&!gateway.idle)&&Date.now()<end)await new Promise(r=>setTimeout(r,5));return closed&&(!gateway||gateway.idle);};
 try{
  f.journal.rules.publish({id:'language',version:1,scope:{type:'global'},kind:'instruction',key:'language',value:'Vietnamese',mandatory:false,approvalRef:'owner-fixture'},0);
  if(allowed)f.journal.rules.publish({id:'write-policy',version:1,scope:{type:'global'},kind:'permission',key:'write',value:'allow',mandatory:false,approvalRef:'owner-fixture'},0);
  const run=managedInput(f.agent.id),effective=f.journal.rules.preview({projectId:run.projectId,agentId:run.agentId,taskId:run.taskId,workflowId:'fixture-workflow'}),events=await collect(f.manager.execute({...run,rulePin:{workflowId:'fixture-workflow',effectiveHash:effective.hash}}));
  assert.equal(events.at(-1)?.type,allowed?'completed':'error');assert.equal(f.journal.get(run.executionId)?.state,allowed?'completed':'failed');assert.equal(existsSync(join(workspace,'result.txt')),allowed);if(allowed)assert.equal(readFileSync(join(workspace,'result.txt'),'utf8'),'FIXTURE_HOST_OUTPUT');
  assert.equal(f.journal.rules.execution(run.executionId)?.hash,effective.hash);assert.equal(JSON.stringify(f.journal.events(run.executionId)).includes('FIXTURE_HOST_OUTPUT'),false);assert.equal((await f.manager.shutdown()).canCloseJournal,true);
 }finally{if(child&&!closed)await child.close();f.journal.close();}
});
