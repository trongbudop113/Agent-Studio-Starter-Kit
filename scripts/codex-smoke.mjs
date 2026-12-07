// Opt-in integration smoke; default is a fresh signed-out profile and no model call.
import {CodexAdapter,ManagedCodexFactory,CodexError} from '@agent-studio/provider-codex';
import {execFileSync} from 'node:child_process';
import {closeSync,constants as C,fstatSync,lstatSync,mkdirSync,mkdtempSync,openSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
const args=process.argv.slice(2),model=args.includes('--run-model');
if(args.includes('--lifecycle')&&!model)throw new Error('--lifecycle requires explicit --run-model');
const value=name=>{const index=args.indexOf(name);return index<0?undefined:args[index+1];};
const destination=resolve(value('--evidence')??'phase1/results/codex-live/smoke.json');
const evidenceRoot=realpathSync(fileURLToPath(new URL('../phase1/results',import.meta.url)));
if(!destination.startsWith(evidenceRoot+'/'))throw new Error('INVALID_EVIDENCE_PATH');
for(let path=destination;path!==evidenceRoot;path=dirname(path)){
  try{if(lstatSync(path).isSymbolicLink())throw new Error('INVALID_EVIDENCE_PATH');}catch(error){if(error.code!=='ENOENT')throw error;}
}
mkdirSync(dirname(destination),{recursive:true});
const root=realpathSync(mkdtempSync('/private/tmp/agent-studio-codex-smoke-')),workspace=join(root,'workspace');
mkdirSync(workspace,{mode:0o700});writeFileSync(join(workspace,'README.md'),'Disposable synthetic Codex adapter smoke fixture.\n');
let home=join(root,'empty-home');mkdirSync(home,{mode:0o700});
const controlPath=value('--test-profile-control'),label=value('--test-profile');
if(model){
  if(!controlPath||!['test-a','test-b','test-c'].includes(label))throw new Error('Explicit authorized test-profile reference is required');
  const fd=openSync(controlPath,C.O_RDONLY|C.O_NOFOLLOW);
  try{
    const stat=fstatSync(fd);if(stat.uid!==process.getuid()||(stat.mode&0o077)!==0)throw new Error('INVALID_TEST_CONTROL');
    const control=JSON.parse(readFileSync(fd,'utf8')); // path references only, never an auth store
    const base=realpathSync(control.runtimeRoot);
    if(!base.startsWith('/private/tmp/agent-studio-real-poc-')||realpathSync(control.profiles[label])!==join(base,label))throw new Error('INVALID_TEST_PROFILE');
    home=control.profiles[label];
  }finally{closeSync(fd);}
}else if(controlPath||label)throw new Error('No existing profile is accessed without explicit --run-model');
const evidence={recordedAt:new Date().toISOString(),mode:model?'authorized-test-account':'fresh-signed-out-profile',
  modelRequested:model,accountIdentifiersPersisted:false,phase1DefaultRegistryEnabled:false};
let status='BLOCKED';
try{
  const binary=execFileSync('/usr/bin/which',['codex'],{encoding:'utf8'}).trim();
  const factory=await ManagedCodexFactory.create({executable:binary,expectedVersion:'0.171.0-alpha.13.2',
    profiles:[{id:'authorized-codex-test',homeDirectory:home,workspaceDirectory:workspace}]});
  evidence.verification=factory.verification;
  const adapter=new CodexAdapter({factory}),profile={id:'authorized-codex-test',providerId:'codex'};
  evidence.account=await adapter.status(profile);evidence.capabilities=adapter.capabilities();
  if(!model){status=evidence.account.authenticated?'BLOCKED':'PASS';}
  else if(!evidence.account.authenticated){evidence.blocker='TEST_PROFILE_SIGNED_OUT_NO_FALLBACK';}
  else{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000),executionId=randomUUID();
    let text='',completed=false;const types=[];
    try{
      for await(const event of adapter.execute({executionId,taskId:randomUUID(),agentId:'phase1-smoke-agent',projectId:'phase1-smoke-project',
        bindingId:'phase1-smoke-binding',profile,input:'Synthetic integration test: reply exactly STUDIO_CODEX_OK. Do not use any tools, run commands, read or change files.',signal:controller.signal})){
        types.push(event.type);if(event.type==='message')text+=event.text;
        if(text.length>4096)throw new Error('OUTPUT_LIMIT');
        if(event.type==='completed')completed=true;
      }
    }finally{clearTimeout(timer);}
    evidence.execution={eventTypes:types,completed,expectedMarkerMatched:text.trim()==='STUDIO_CODEX_OK',failure:adapter.failureReason(executionId)??null};
    status=completed&&text.trim()==='STUDIO_CODEX_OK'&&!types.includes('tool_request')?'PASS':'BLOCKED';
    if(status==='PASS'&&args.includes('--lifecycle')){
      const session=adapter.sessionReference(executionId);
      if(!session)throw new Error('SESSION_REFERENCE_UNAVAILABLE');
      const lifecycleRun=async(resume,cancel)=>{
        const id=randomUUID(),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
        const request={executionId:id,taskId:randomUUID(),agentId:'phase1-smoke-agent',projectId:'phase1-smoke-project',bindingId:'phase1-smoke-binding',profile,
          input:cancel?'Synthetic cancellation test: write a long list of ordinary color names. Do not use tools.':'Repeat only the exact marker from the previous turn. Do not use any tools.',signal:controller.signal};
        const events=[];let output='',terminalCode=null,cancelRequested=false;
        try{
          const stream=resume?adapter.resumeNative(session,request):adapter.execute(request);
          for await(const event of stream){
            events.push(event.type);
            if(event.type==='message'){
              output+=event.text;if(output.length>4096)throw new Error('OUTPUT_LIMIT');
              if(cancel&&!cancelRequested){cancelRequested=(await adapter.cancel(id)).found;}
            }
            if(event.type==='error')terminalCode=event.code;
          }
        }finally{clearTimeout(timer);}
        return {eventTypes:events,expectedMarkerMatched:!cancel&&output.trim()==='STUDIO_CODEX_OK',
          cancelRequested,terminalCode,failure:adapter.failureReason(id)??null};
      };
      evidence.nativeResume=await lifecycleRun(true,false);
      if(evidence.nativeResume.expectedMarkerMatched&&evidence.nativeResume.eventTypes.at(-1)==='completed'&&
        !evidence.nativeResume.eventTypes.some(type=>type==='tool_request'||type==='tool_result')){
        evidence.cancel=await lifecycleRun(false,true);
        if(!evidence.cancel.cancelRequested||evidence.cancel.terminalCode!=='CANCELLED'||
          evidence.cancel.eventTypes.some(type=>type==='tool_request'||type==='tool_result'))status='BLOCKED';
      }else status='BLOCKED';
    }
  }
}catch(error){status='BLOCKED';evidence.failure=error instanceof CodexError?error.kind:'SMOKE_PRECONDITION_OR_TRANSPORT_FAILURE';}
evidence.status=status;
writeFileSync(destination,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence,null,2));
process.exitCode=status==='PASS'?0:2;
