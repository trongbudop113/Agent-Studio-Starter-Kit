import {fileURLToPath} from 'node:url';
import {CodexError,StdioAppServer} from '@agent-studio/provider-codex';
import type {CodexFactory,RpcConnection} from '@agent-studio/provider-codex';
import {createCodexRuntime} from '@agent-studio/runtime';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import type {RunInput} from '@agent-studio/agent-core';
import {input,temporary} from './helpers.ts';
export function codexInput(overrides:Partial<RunInput>={}):RunInput{
  return input({providerId:'codex',profile:{id:'fixture-codex-a',providerId:'codex'},...overrides});
}
export function codexRuntime(modes:Readonly<Record<string,string>>={'fixture-codex-a':'complete'},directory=temporary('agent-studio-codex-runtime-'),options:{requireBindings?:boolean}={}){
  const calls:{profileId:string;method:string}[]=[],connections:StdioAppServer[]=[];
  const counts={opened:0,closed:0};
  const factory:CodexFactory={protocol:{streaming:true,cancel:true,nativeResume:true},async open(profile){
    const mode=modes[profile.id];if(profile.providerId!=='codex'||!mode)throw new CodexError('INVALID_PROFILE');
    const root=temporary('agent-studio-codex-runtime-child-');
    const client=new StdioAppServer({executable:process.execPath,args:[fileURLToPath(new URL('./fixtures/codex-server.mjs',import.meta.url)),mode],
      cwd:root,env:{PATH:'/usr/bin:/bin',HOME:root},shutdownGraceMs:10});
    counts.opened++;connections.push(client);let closed=false;
    const connection:RpcConnection={request:async(method,params,options)=>{
      calls.push({profileId:profile.id,method});return client.request(method,params,options);
    },notify:(...args)=>client.notify(...args),next:(...args)=>client.next(...args),close:async()=>{
      const result=await client.close();if(result&&!closed){closed=true;counts.closed++;}return result;
    }};
    return {connection,workspace:'/fixture-workspace',permissionProfile:'fixture-policy'};
  }};
  const journal=new SQLiteExecutionJournal(directory,options),runtime=createCodexRuntime({journal,adapter:{factory,notificationTimeoutMs:1000},
    policy:{status:'verified',reason:'Synthetic fixture process only; no real provider enabled'}});
  const drained=async()=>{
    const deadline=performance.now()+2500;
    while(counts.closed<counts.opened){
      if(performance.now()>deadline)throw new Error('FIXTURE_PROCESS_CLEANUP_TIMEOUT');
      await new Promise(resolve=>setTimeout(resolve,5));
    }
  };
  return {...runtime,journal,directory,calls,counts,factory,drained,async cleanup(){
    try{await drained();}finally{await Promise.all(connections.map(c=>c.close()));journal.close();}
  }};
}
