import {RecoveryCoordinator} from '@agent-studio/checkpoint-engine';
import type {ReadbackDriver} from '@agent-studio/checkpoint-engine';
import {hash} from '@agent-studio/memory-engine';
import type {TokenCounter,CountResult,TokenBudget} from '@agent-studio/memory-engine';
import {memoryFixture,readback} from './phase3-helpers.ts';
export const budget:TokenBudget={providerId:'fake',modelId:'synthetic-model',counterRef:'synthetic-config-v1',windowTokens:100000,maxOutputTokens:2048,overheadTokens:100};
export async function readbackFixture(){
  const f=await memoryFixture('cancelled',{executionControls:[{modelId:budget.modelId,configurationRef:budget.counterRef,maxOutputTokens:budget.maxOutputTokens,tools:['none','allowed']}]});f.engine.save(f.s,f.snapshot);
  const counts={token:0,readback:0,stop:0},prompts:string[]=[];
  const hooks:{count:TokenCounter['count'];run:ReadbackDriver['run'];stop:ReadbackDriver['stop']}={
    async count(request):Promise<CountResult>{return {providerId:request.budget.providerId,modelId:request.budget.modelId,counterRef:request.budget.counterRef,inputHash:hash(request.text),inputTokens:Buffer.byteLength(request.text)};},
    async run(request){prompts.push(request.prompt);return readback(f.version);},async stop(){return true;}
  };
  const counter:TokenCounter={count:async request=>{counts.token++;return hooks.count(request);}};
  const driver:ReadbackDriver={providerId:'fake',modelId:budget.modelId,configurationRef:budget.counterRef,run:async request=>{counts.readback++;return hooks.run(request);},stop:async()=>{counts.stop++;return hooks.stop();}};
  const coordinator=new RecoveryCoordinator({journal:f.journal,engine:f.engine,manager:f.manager,counter,driver});
  return {...f,coordinator,hooks,counts,counter,driver,prompts};
}
