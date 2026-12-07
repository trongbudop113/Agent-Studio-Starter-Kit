import test from 'node:test';
import assert from 'node:assert/strict';
import {ProviderRegistry,ProviderUnavailableError,snapshotCapabilities,validateEvent,snapshotEvent} from '@agent-studio/provider-sdk';
import type {Capabilities,AgentEvent,ProviderAdapter} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
import {profile,input,collect} from './helpers.ts';

test('registry is injected, rejects duplicate/mismatched providers and never enables unverified policy',()=>{
  const r=new ProviderRegistry(),adapter=new FakeProvider();
  assert.throws(()=>r.register({id:'fake',state:'enabled',policy:'unverified',reason:'not verified',adapter}),/POLICY_UNVERIFIED/);
  r.register({id:'fake',state:'enabled',policy:'verified',reason:'fake only',adapter});
  assert.throws(()=>r.register({id:'fake',state:'disabled',policy:'unverified',reason:'duplicate'}),/DUPLICATE/);
  assert.throws(()=>r.register({id:'different',state:'enabled',policy:'verified',reason:'mismatch',adapter}),/MISMATCH/);
  assert.throws(()=>r.resolve('missing'),ProviderUnavailableError);
  assert.equal(r.list().length,1);assert.ok(Object.isFrozen(r.list()[0]));
});
test('Claude deferred and Codex unimplemented are explicitly disabled without fake capabilities',async()=>{
  const r=new ProviderRegistry();
  for(const id of ['claude-code','codex'])r.register({id,state:'disabled',policy:'unverified',reason:'Evidence or adapter unavailable'});
  for(const id of ['claude-code','codex'])await assert.rejects(r.require(id),/DISABLED_PROVIDER/);
  assert.equal(r.list().every(p=>p.state==='disabled'),true);
});
test('unknown capabilities remain unknown; unsupported and inconsistent optional methods fail closed',async()=>{
  const adapter=new FakeProvider(),r=new ProviderRegistry();r.register({id:'fake',state:'enabled',policy:'verified',reason:'fixture',adapter});
  await assert.rejects(r.require('fake',['nativeResume']),/UNSUPPORTED_CAPABILITY/);
  const caps=snapshotCapabilities(adapter,{...adapter.capabilities(),usage:null});assert.equal(caps.usage,null);
  assert.throws(()=>snapshotCapabilities(adapter,{...adapter.capabilities(),nativeResume:true}),/INVALID_CAPABILITIES/);
  assert.throws(()=>snapshotCapabilities(adapter,{...adapter.capabilities(),cancel:'yes'} as unknown as Capabilities),/INVALID_CAPABILITIES/);
  assert.ok(Object.isFrozen(caps.authModes));
});
test('fake official contract has independent profile status and never claims verified real identity',async()=>{
  const fake=new FakeProvider();assert.equal((await fake.status(profile)).status,'signed_out');
  assert.deepEqual(await fake.authenticate(profile),{authenticated:true,identityVerified:false});
  assert.equal((await fake.status(profile)).status,'ready');
  assert.equal((await fake.status({...profile,id:'fixture-profile-b'})).status,'signed_out');
  await assert.rejects(fake.authenticate({...profile,providerId:'claude-code'}),/INVALID_PROFILE/);
});
test('fake adapter streams ordered envelope and cleanup, selected run cancellation leaves peer alive',async()=>{
  const fake=new FakeProvider({delayMs:2});await fake.authenticate(profile);
  const a=input(),b=input(),signal=new AbortController().signal;
  const first=fake.execute({...a,signal})[Symbol.asyncIterator](),second=fake.execute({...b,signal})[Symbol.asyncIterator]();
  assert.equal((await first.next()).value?.type,'started');assert.equal((await second.next()).value?.type,'started');
  assert.equal((await fake.cancel(a.executionId)).found,true);
  const cancelled=await first.next();assert.equal(cancelled.value?.type,'error');
  if(cancelled.value?.type==='error')assert.equal(cancelled.value.code,'CANCELLED');
  await first.return?.(undefined);
  const rest:AgentEvent[]=[];for await(const event of {[Symbol.asyncIterator]:()=>second})rest.push(event);
  assert.equal(rest.at(-1)?.type,'completed');assert.equal((await fake.cancel(a.executionId)).found,false);
});
test('event boundary rejects sequence, identity, timestamp and retry-after abuse; strips unknown fields',()=>{
  const base={executionId:'fixture-execution',sequence:1,timestamp:new Date().toISOString(),type:'started'} as const;
  validateEvent(base,'fixture-execution',1);
  for(const event of [{...base,executionId:{private:'SYNTHETIC_PRIVATE'}},{...base,sequence:2},{...base,timestamp:'bad'},
    {...base,type:'error',code:'RATE_LIMIT',retryAfterSeconds:-1},{...base,type:'error',code:{toString:()=> 'RATE_LIMIT'}}])
    assert.throws(()=>validateEvent(event,'fixture-execution',1),/INVALID_EVENT/);
  assert.deepEqual(snapshotEvent({...base,private:'SYNTHETIC_PRIVATE'} as AgentEvent),base);
});
test('capability provider exceptions are replaced with fixed codes, not raw diagnostics',async()=>{
  const adapter=new FakeProvider();adapter.capabilities=()=>{throw new Error('SYNTHETIC_PRIVATE');};
  const r=new ProviderRegistry();r.register({id:'fake',state:'enabled',policy:'verified',reason:'fixture',adapter});
  await assert.rejects(r.require('fake'),error=>error instanceof ProviderUnavailableError&&error.message==='INVALID_CAPABILITIES');
});
test('fake adapter invalid signal cannot occupy its execution ID or leave an uncollectable run',async()=>{
  const fake=new FakeProvider();await fake.authenticate(profile);const request=input();
  await assert.rejects(collect(fake.execute({...request,signal:{} as AbortSignal})),/INVALID_FAKE_REQUEST/);
  assert.equal((await fake.cancel(request.executionId)).found,false);
  const events=await collect(fake.execute({...request,signal:new AbortController().signal}));
  assert.equal(events.at(-1)?.type,'completed');
});
