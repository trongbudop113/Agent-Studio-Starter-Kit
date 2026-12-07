import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {CodexAdapter,CodexError,StdioAppServer,initialize} from '@agent-studio/provider-codex';
import type {CodexFactory,RpcConnection} from '@agent-studio/provider-codex';
import type {ExecutionRequest,AgentEvent} from '@agent-studio/provider-sdk';
import {temporary,input,collect} from './helpers.ts';
const profile={id:'fixture-codex',providerId:'codex'};
function transport(mode='complete',limits:Partial<{maxLineBytes:number;maxNotifications:number;maxQueueBytes:number}>={}):StdioAppServer{
  const root=temporary('agent-studio-codex-fixture-');
  return new StdioAppServer({executable:process.execPath,args:[fileURLToPath(new URL('./fixtures/codex-server.mjs',import.meta.url)),mode],
    cwd:root,env:{PATH:'/usr/bin:/bin',HOME:root},shutdownGraceMs:10,...limits});
}
function adapter(mode='complete',extra:Partial<ConstructorParameters<typeof CodexAdapter>[0]>={}):CodexAdapter{
  const factory:CodexFactory={protocol:{streaming:true,cancel:true,nativeResume:true},async open(reference){
    if(reference.providerId!=='codex'||!['fixture-codex','fixture-codex-b'].includes(reference.id))throw new CodexError('INVALID_PROFILE');
    return {connection:transport(mode),workspace:'/fixture-workspace',permissionProfile:'fixture-policy'};
  }};
  return new CodexAdapter({factory,notificationTimeoutMs:100,...extra});
}
function request():ExecutionRequest{const source=input();return {...source,profile,signal:new AbortController().signal};}

test('stdio correlates concurrent replies by request ID despite reordering',async()=>{
  const client=transport('out-of-order');try{
    const values=await Promise.all([client.request('initialize',{}),client.request('initialize',{})]);assert.equal(values.length,2);
  }finally{assert.equal(await client.close(),true);}
});
for(const mode of ['invalid-json','oversized','rpc-error','exit'] as const)test('transport failure '+mode+' is bounded and does not expose raw diagnostics',async()=>{
  const client=transport(mode,{maxLineBytes:1024});try{
    await assert.rejects(client.request('initialize',{}, {timeoutMs:200}),error=>error instanceof CodexError&&!error.message.includes('SYNTHETIC_PRIVATE'));
  }finally{await client.close();}
});
test('request deadlines and aborts remove pending requests and shutdown escalates uncooperative child',{timeout:2000},async()=>{
  const client=transport('ignore-term');try{
    await initialize(client);
    await assert.rejects(client.request('account/read',{}, {timeoutMs:20}),/REQUEST_TIMEOUT/);
    const controller=new AbortController(),pending=client.request('account/read',{}, {signal:controller.signal,timeoutMs:500});
    controller.abort('SYNTHETIC_PRIVATE_REASON');await assert.rejects(pending,/REQUEST_CANCELLED/);
  }finally{assert.equal(await client.close(),true);assert.equal(await client.close(),true);}
});
test('shutdown kills inherited process group even when parent exits and descendant ignores TERM',{timeout:2000},async()=>{
  const client=transport('descendant');await initialize(client);assert.equal(await client.close(),true);
});
test('server approval requests receive denial rather than executing or approving commands',async()=>{
  const client=transport('server-request');try{
    await initialize(client);const response=await client.next({timeoutMs:500});
    assert.equal((response.params['item'] as {status:string}).status,'declined');
  }finally{await client.close();}
});
test('bounded notification queue disconnects instead of buffering indefinitely',async()=>{
  const client=transport('queue-flood',{maxNotifications:2});try{
    try{await initialize(client);}catch{/* queue may fill before initialized write */}
    await new Promise(resolve=>setTimeout(resolve,20));
    await assert.rejects(client.next(),/BUFFER_LIMIT|PROCESS_CLOSED/);
  }finally{await client.close();}
});
test('low-level transport refuses external-token login and unknown client methods',async()=>{
  const client=transport();try{
    await assert.rejects(client.request('account/login/start',{type:'chatgptAuthTokens',accessToken:'SYNTHETIC_ONLY'}),/UNSUPPORTED_PROTOCOL/);
    await assert.rejects(client.request('command/exec',{command:['arbitrary']}),/UNSUPPORTED_PROTOCOL/);
  }finally{await client.close();}
});
test('Codex adapter emits SDK events, maps native session, status metadata stays anonymous',async()=>{
  const codex=adapter(),run=request();assert.equal(codex.capabilities().sandbox,null);
  assert.deepEqual(await codex.status(profile),{authenticated:true,identityVerified:true,status:'ready'});
  const events=await collect(codex.execute(run));assert.deepEqual(events.map(e=>e.type),['started','message','completed']);
  assert.deepEqual(events.map(e=>e.sequence),[1,2,3]);assert.equal(codex.sessionReference(run.executionId),'fixture-thread');
  assert.equal(JSON.stringify(events).includes('fixture@example.invalid'),false);
  const resumed=await collect(codex.resumeNative('fixture-thread',request()));assert.equal(resumed.at(-1)?.type,'completed');
});
test('signed-out execution pauses auth without starting a browser automatically',async()=>{
  let opened=false;const codex=adapter('signed-out',{openOfficialLogin:async()=>{opened=true;}});
  const events=await collect(codex.execute(request())),last=events.at(-1);
  assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'AUTH_REQUIRED');assert.equal(opened,false);
});
test('official browser auth verifies completion and metadata without returning OAuth URL or identities',async()=>{
  let origin='';const codex=adapter('login',{openOfficialLogin:async url=>{origin=new URL(url).origin;},loginTimeoutMs:200});
  const result=await codex.authenticate(profile);assert.deepEqual(result,{authenticated:true,identityVerified:true});assert.equal(origin,'https://auth.openai.com');
  assert.equal(JSON.stringify(result).includes('fixture@'),false);
});
test('login requires explicit trusted opener; wrong origin and API-key mode are rejected',async()=>{
  await assert.rejects(adapter('signed-out').authenticate(profile),/OFFICIAL_LOGIN_REQUIRED/);
  await assert.rejects(adapter('bad-login-url',{openOfficialLogin:async()=>{throw new Error('MUST_NOT_OPEN');}}).authenticate(profile),/LOGIN_URL_REJECTED/);
  assert.equal((await adapter('api').status(profile)).status,'unknown');
  await assert.rejects(adapter('api',{openOfficialLogin:async()=>{}}).authenticate(profile),/UNSUPPORTED_PROTOCOL/);
});
test('browser opener hangs/errors are bounded and never expose callback diagnostics',{timeout:2000},async()=>{
  await assert.rejects(adapter('login',{openOfficialLogin:async()=>{throw new Error('SYNTHETIC_PRIVATE_CALLBACK');}}).authenticate(profile),/LOGIN_FAILED/);
  await assert.rejects(adapter('login',{loginTimeoutMs:25,openOfficialLogin:()=>new Promise(()=>{})}).authenticate(profile),/REQUEST_TIMEOUT/);
});
test('effective permission profile and never approval are checked before starting a turn',async()=>{
  const events=await collect(adapter('bad-policy').execute(request()));assert.deepEqual(events.map(e=>e.type),['started','error']);
});
test('notifications from wrong or absent turn/thread scope cannot contaminate execution',async()=>{
  const events=await collect(adapter('wrong-scope').execute(request()));assert.equal(events.filter(e=>e.type==='message').length,1);
  assert.equal(JSON.stringify(events).includes('WRONG'),false);assert.equal(JSON.stringify(events).includes('MISSING_SCOPE'),false);
});
test('quota and provider failures use structured error data, retain retry-after and discard raw error messages',async()=>{
  for(const mode of ['quota','failed']){
    const events=await collect(adapter(mode).execute(request())),last=events.at(-1);assert.equal(last?.type,'error');
    if(last?.type==='error'){assert.equal(last.code,mode==='quota'?'RATE_LIMIT':'PROVIDER_ERROR');if(mode==='quota')assert.equal(last.retryAfterSeconds,3600);}
    assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE'),false);
  }
});
test('tool metadata is surfaced without forwarding commands, raw arguments or output',async()=>{
  const events=await collect(adapter('tool').execute(request()));assert.equal(events.filter(e=>e.type==='tool_request').length,1);
  assert.equal(events.filter(e=>e.type==='tool_result').length,1);assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE'),false);
});
test('cancel is execution-scoped and profile admission prevents concurrent writes to same workspace',async()=>{
  const codex=adapter('cancel'),run=request(),iterator=codex.execute(run)[Symbol.asyncIterator]();await iterator.next();
  const duplicate=request();await assert.rejects(collect(codex.execute(duplicate)),/EXECUTION_ALREADY_ACTIVE/);
  const next=await iterator.next();assert.equal(next.value?.type,'message');
  assert.equal((await codex.cancel(run.executionId)).found,true);assert.equal((await codex.cancel('missing')).found,false);
  const rest:AgentEvent[]=[];for await(const event of {[Symbol.asyncIterator]:()=>iterator})rest.push(event);
  const last=rest.at(-1);assert.equal(last?.type,'error');if(last?.type==='error')assert.equal(last.code,'CANCELLED');
  assert.equal((await codex.cancel(run.executionId)).found,false);
});
