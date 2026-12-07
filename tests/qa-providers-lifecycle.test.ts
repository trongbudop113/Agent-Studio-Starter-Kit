import test from 'node:test';
import assert from 'node:assert/strict';
import {ClaudeCodeAdapter} from '@agent-studio/provider-claude-code';
import {GeminiAdapter} from '@agent-studio/provider-gemini';
import {StdioJsonProcess} from '@agent-studio/provider-headless';
import type {Dialect,JsonObject,JsonProcess} from '@agent-studio/provider-headless';
import {readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {studio,managedInput} from './phase2-helpers.ts';
import {input,collect,temporary} from './helpers.ts';

function candidate(dialect:Dialect,events:JsonObject[],cleanup=true){
  let index=0;
  const process:JsonProcess={async next(){return events[index++];},async success(){return true;},async close(){return cleanup;}};
  const options={host:{async open(){return process;}},policy:'verified' as const,timeoutMs:100};
  const adapter=dialect==='claude-code'?new ClaudeCodeAdapter(options):new GeminiAdapter(options);
  const source=input();return {adapter,request:{...source,profile:{id:'qa-synthetic-profile',providerId:dialect},signal:new AbortController().signal}};
}
function claudeInit():JsonObject{return {type:'system',subtype:'init',session_id:'qa-session'};}
function claudeResult():JsonObject{return {type:'result',subtype:'success',is_error:false,session_id:'qa-session'};}

test('QA-PL01 wrong-session Claude API retry cannot classify a false account quota pause',async()=>{
  const f=candidate('claude-code',[claudeInit(),{type:'system',subtype:'api_retry',session_id:'wrong-session',error:'rate_limit',error_status:429}]);
  const last=(await collect(f.adapter.execute(f.request))).at(-1);
  assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'PROVIDER_ERROR');
});

test('QA-PL02 Claude unknown inner stream discriminator cannot expose text-delta private payload',async()=>{
  const f=candidate('claude-code',[claudeInit(),{type:'stream_event',session_id:'qa-session',event:{type:'unknown-thinking-event',delta:{type:'text_delta',text:'SYNTHETIC_PRIVATE_STREAM'}}},claudeResult()]);
  const events=await collect(f.adapter.execute(f.request));
  assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE_STREAM'),false);
  assert.equal(events.at(-1)?.type,'error');
});

test('QA-PL03 Gemini explicit conflicting session scope is rejected before emitting content',async()=>{
  const f=candidate('gemini',[{type:'init',session_id:'qa-session'},
    {type:'message',session_id:'wrong-session',role:'assistant',content:'SYNTHETIC_PRIVATE_SCOPE'},
    {type:'result',status:'success'}]);
  const events=await collect(f.adapter.execute(f.request));assert.equal(events.at(-1)?.type,'error');
  assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE_SCOPE'),false);
});

for(const dialect of ['claude-code','gemini'] as const)
test('QA-PL04 '+dialect+' trailing output after result cannot become successful completion',async()=>{
  const prefix=dialect==='claude-code'?[claudeInit(),claudeResult()]:[{type:'init',session_id:'qa-session'},{type:'result',status:'success'}];
  const f=candidate(dialect,[...prefix,{type:'message',role:'assistant',session_id:'qa-session',content:'SYNTHETIC_PRIVATE_TRAILING'}]);
  const events=await collect(f.adapter.execute(f.request));assert.equal(events.at(-1)?.type,'error');
  assert.equal(events.some(event=>event.type==='completed'),false);assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE_TRAILING'),false);
});

test('QA-PL05 unconfirmed headless cleanup never reports local provider idle',async()=>{
  const f=candidate('claude-code',[claudeInit(),claudeResult()],false);
  const events=await collect(f.adapter.execute(f.request));assert.equal(events.at(-1)?.type,'error');
  assert.equal(await f.adapter.waitForIdle(f.request.profile,20),false);
});

test('QA-PL08 JSONL transport confirms group exit when leader closes stdout before a descendant',async()=>{
  const root=temporary('agent-studio-qa-jsonl-group-'),executable=realpathSync(process.execPath);
  const path=join(root,'synthetic-leader.mjs');
  const childCode='process.on("SIGTERM",()=>{});process.send?.("ready");setInterval(()=>{},1000);';
  writeFileSync(path,`import {spawn} from 'node:child_process';
const child=spawn(process.execPath,['-e',${JSON.stringify(childCode)}],{stdio:['ignore','ignore','ignore','ipc']});
child.once('message',()=>{child.disconnect();child.unref();process.stdout.write(JSON.stringify({leader:process.pid})+'\\n',()=>process.exit(0));});`);
  const transport=new StdioJsonProcess({executable,sha256:createHash('sha256').update(readFileSync(executable)).digest('hex'),
    args:[path],cwd:root,env:{PATH:'/usr/bin:/bin',HOME:root}});
  let group:number|undefined;
  try{
    const signal=AbortSignal.timeout(2000),first=await transport.next(signal);
    group=first?.['leader'] as number;assert.ok(Number.isSafeInteger(group));
    assert.equal(await transport.next(signal),undefined); // Leader and stdio are closed; descendant remains.
    const confirmed=await transport.close();
    if(confirmed)assert.throws(()=>process.kill(-group!,0),error=>(error as NodeJS.ErrnoException).code==='ESRCH');
    // Conservative false is permitted if OS has not yet confirmed complete group reaping.
  }finally{
    await transport.close();if(group)try{process.kill(-group,'SIGKILL');}catch{/* already reaped */}
  }
});

test('QA-PL09 headless watchdog timeout is DEADLINE_EXCEEDED rather than caller cancellation',async()=>{
  let initialized=false;
  const process:JsonProcess={
    async next(signal){
      if(!initialized){initialized=true;return claudeInit();}
      if(signal.aborted)throw Error('SYNTHETIC_ABORTED');
      return new Promise<JsonObject|undefined>((_resolve,reject)=>{
        signal.addEventListener('abort',()=>reject(Error('SYNTHETIC_WATCHDOG_ABORT')),{once:true});
      });
    },async success(){return false;},async close(){return true;}
  };
  const adapter=new ClaudeCodeAdapter({policy:'verified',timeoutMs:20,host:{async open(){return process;}}});
  const source=input(),profile={id:'qa-watchdog-profile',providerId:'claude-code'};
  const events=await collect(adapter.execute({...source,profile,signal:new AbortController().signal}));
  const last=events.at(-1);assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'DEADLINE_EXCEEDED');
  assert.equal(JSON.stringify(events).includes('SYNTHETIC_WATCHDOG_ABORT'),false);
  assert.equal(await adapter.waitForIdle(profile,100),true);
});

const approval={approvalId:'qa-supervisor-approval',policyRef:'qa-policy-review'};
const stopped=async()=>({stopped:true,evidenceRef:'qa-worker-stopped'});

test('QA-PL06 recovered reservation is not enough to close journal while original sync callback remains pending',async()=>{
  const f=await studio();let release!:()=>void;let pending:Promise<unknown>|undefined;
  try{
    const original=f.fake.status.bind(f.fake),held=new Promise<void>(resolve=>release=resolve);
    f.fake.status=async profile=>{await held;return original(profile);};
    pending=f.manager.refreshAccount(f.account.id);const observed=pending.catch(error=>error);
    await Promise.resolve();const operation=f.registry.pendingAccountOperations()[0]!.operationId;
    await f.manager.recoverAccountOperation(f.account.id,operation,approval,stopped);
    assert.equal(f.registry.pendingAccountOperations().length,0);
    assert.equal((await f.manager.shutdown(20)).canCloseJournal,false);
    release();assert.ok(await observed instanceof Error);
    assert.equal((await f.manager.shutdown(20)).canCloseJournal,true);
  }finally{release?.();await pending?.catch(()=>{});f.journal.close();}
});

test('QA-PL07 shutdown cannot ignore an in-flight supervisor callback when another connection recovers its reservation',async()=>{
  const f=await studio(),other=new SQLiteExecutionJournal(f.directory);let release!:()=>void;let pending:Promise<unknown>|undefined;
  try{
    const operation=f.registry.beginAccountOperation(f.account.id,f.account.revision),held=new Promise<void>(resolve=>release=resolve);
    pending=f.manager.recoverAccountOperation(f.account.id,operation,approval,async()=>{await held;return {stopped:true,evidenceRef:'qa-late-proof'};});
    const observed=pending.catch(error=>error);
    other.registry.recoverAccountOperation(f.account.id,operation,f.account.revision,{...approval,supervisorRef:'qa-other-proof'});
    assert.equal(f.registry.pendingAccountOperations().length,0);
    assert.equal((await f.manager.shutdown(20)).canCloseJournal,false);
    release();assert.ok(await observed instanceof Error);
    assert.equal(f.registry.operationRecovery(operation)?.supervisorRef,'qa-other-proof');
    assert.equal((await f.manager.shutdown(20)).canCloseJournal,true);
  }finally{release?.();await pending?.catch(()=>{});other.close();f.journal.close();}
});
