import {fileURLToPath} from 'node:url';
import {readFileSync,realpathSync} from 'node:fs';
import {StdioJsonProcess} from '@agent-studio/provider-headless';
import {requireExecutionControls,normalizeCapabilities} from '@agent-studio/provider-sdk';
import type {ProviderAdapter,AgentEvent,ExecutionRequest} from '@agent-studio/provider-sdk';
import {hash} from '@agent-studio/memory-engine';
import {temporary} from './helpers.ts';
export function processProvider(providerId:string,mode:'hang'|'complete'|'quota'){
 const active=new Map<string,StdioJsonProcess>(),counts={opened:0,closed:0},cwd=temporary('portable-process-');
 const caps=normalizeCapabilities({streaming:true,cancel:true,authModes:['fake'],sandbox:false,executionControls:[{modelId:'fixture-model',configurationRef:'completion-v1',maxOutputTokens:2048,tools:['none','allowed']}]});
 const adapter:ProviderAdapter={providerId,capabilities:()=>caps,async authenticate(){return {authenticated:true,identityVerified:true};},async status(){return {authenticated:true,identityVerified:true,status:'ready'};},
 async cancel(id){const p=active.get(id);if(p)await p.close();return {found:!!p};},async waitForIdle(_profile,timeoutMs){const end=Date.now()+timeoutMs;while(active.size&&Date.now()<end)await new Promise(r=>setTimeout(r,5));return active.size===0;},
 async *execute(request:ExecutionRequest){
  if(request.profile.providerId!==providerId)throw Error('PROFILE_MISMATCH');if(request.controls)requireExecutionControls(caps,request.controls);
  const executable=realpathSync(process.execPath),child=new StdioJsonProcess({executable,sha256:hash(readFileSync(executable)),args:[fileURLToPath(new URL('./fixtures/portable-provider.mjs',import.meta.url))],cwd,env:{PATH:'/usr/bin:/bin'},input:JSON.stringify({executionId:request.executionId,input:request.input,controls:request.controls,mode})});
  counts.opened++;active.set(request.executionId,child);
  try{for(;;){const event=await child.next(request.signal);if(!event)break;yield event as unknown as AgentEvent;}}finally{if(await child.close())counts.closed++;active.delete(request.executionId);}
 }};return {adapter,counts};
}
