import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync,chmodSync,readFileSync,utimesSync} from 'node:fs';
import {join} from 'node:path';
import {ManagedCodexFactory,CodexAdapter,CodexError} from '@agent-studio/provider-codex';
import type {CodexFactory,CodexConnection,RpcConnection} from '@agent-studio/provider-codex';
import {temporary} from './helpers.ts';

const reference={id:'qa-codex-profile',providerId:'codex'};
function cliFixture(){
  const root=temporary('agent-studio-qa-codex-binary-');
  const executable=join(root,'fake-official-shape-cli'),homeDirectory=join(root,'profile'),workspaceDirectory=join(root,'workspace');
  mkdirSync(homeDirectory,{mode:0o700});mkdirSync(workspaceDirectory,{mode:0o700});
  // Fake executable for factory validation only. Never the installed official CLI.
  const content=`#!/bin/sh
# PIN_MARKER=A
if [ "$1" = "--version" ]; then /usr/bin/printf 'codex-cli qa-fixture\n'; exit 0; fi
schema=no
out=
while [ "$#" -gt 0 ]; do
  if [ "$1" = "generate-json-schema" ]; then schema=yes; fi
  if [ "$1" = "--out" ]; then shift; out="$1"; fi
  shift
done
if [ "$schema" = yes ]; then
  /bin/mkdir -p "$out"
  /usr/bin/printf '%s' '{"methods":["initialize","account/read","account/login/start","account/login/cancel","thread/start","thread/resume","turn/start","turn/interrupt"]}' > "$out/methods.json"
  exit 0
fi
exec /bin/cat
`;
  writeFileSync(executable,content,{mode:0o700});
  const stamp=new Date('2026-01-01T00:00:00Z');utimesSync(executable,stamp,stamp);
  return {root,executable,stamp,profile:{id:reference.id,homeDirectory,workspaceDirectory}};
}

test('QA-C01 binary content pin rejects same-inode same-size tamper with restored mtime',async()=>{
  const fixture=cliFixture();
  const factory=await ManagedCodexFactory.create({executable:fixture.executable,expectedVersion:'qa-fixture',profiles:[fixture.profile]});
  const changed=readFileSync(fixture.executable,'utf8').replace('PIN_MARKER=A','PIN_MARKER=B');
  writeFileSync(fixture.executable,changed);utimesSync(fixture.executable,fixture.stamp,fixture.stamp);
  let opened:CodexConnection|undefined;
  try{
    await assert.rejects(async()=>{opened=await factory.open(reference);},error=>error instanceof CodexError&&error.kind==='INVALID_LAUNCH');
  }finally{if(opened)await opened.connection.close();}
});

test('QA-C02 trusted parent workspace cannot be writable by other users',async()=>{
  const fixture=cliFixture();chmodSync(fixture.profile.workspaceDirectory,0o777);
  await assert.rejects(ManagedCodexFactory.create({executable:fixture.executable,expectedVersion:'qa-fixture',profiles:[fixture.profile]}),
    error=>error instanceof CodexError&&error.kind==='INVALID_PROFILE');
});

test('QA-C05 executable permission changes after verification are rejected before launching',async()=>{
  const fixture=cliFixture();
  const factory=await ManagedCodexFactory.create({executable:fixture.executable,expectedVersion:'qa-fixture',profiles:[fixture.profile]});
  chmodSync(fixture.executable,0o777);let opened:CodexConnection|undefined;
  try{
    await assert.rejects(async()=>{opened=await factory.open(reference);},error=>error instanceof CodexError&&error.kind==='INVALID_LAUNCH');
  }finally{if(opened)await opened.connection.close();}
});

test('QA-C03 native authentication is serialized for the same provider profile',async()=>{
  let release!:()=>void;const held=new Promise<void>(resolve=>release=resolve);let opens=0;
  const factory:CodexFactory={protocol:{streaming:true,cancel:true,nativeResume:true},async open(){
    opens++;
    const connection:RpcConnection={
      async request(method){
        if(method==='account/read'){await held;return {account:{type:'chatgpt',email:'qa-fixture@example.invalid'}};}
        return {};
      },notify(){},async next(){throw Error('UNUSED');},async close(){return true;}
    };
    return {connection,workspace:'/qa-fixture',permissionProfile:'qa-policy'};
  }};
  const adapter=new CodexAdapter({factory});
  const first=adapter.authenticate(reference);
  await new Promise(resolve=>setTimeout(resolve,0));
  const second=adapter.authenticate(reference).then(()=>({succeeded:true}),error=>({succeeded:false,error}));
  await new Promise(resolve=>setTimeout(resolve,0));release();
  await first;const result=await second;
  assert.equal(result.succeeded,false,'Concurrent native authenticate succeeded on the same profile');
  if(!result.succeeded&&'error' in result)assert.ok(result.error instanceof CodexError);
  assert.equal(opens,1);
});

test('QA-C04 caller profile mutation cannot release a concurrent peer profile admission',async()=>{
  let releaseA!:()=>void,releaseB!:()=>void;
  const heldA=new Promise<void>(resolve=>releaseA=resolve),heldB=new Promise<void>(resolve=>releaseB=resolve);
  const firstReference={id:'qa-profile-a',providerId:'codex'},secondReference={id:'qa-profile-b',providerId:'codex'};
  const factory:CodexFactory={protocol:{streaming:true,cancel:true,nativeResume:true},async open(ref){
    const captured=ref.id;
    const connection:RpcConnection={async request(method){
      if(method==='account/read'){await (captured==='qa-profile-a'?heldA:heldB);return {account:{type:'chatgpt',email:'fixture@example.invalid'}};}
      return {};
    },notify(){},async next(){throw Error('UNUSED');},async close(){return true;}};
    return {connection,workspace:'/qa-fixture',permissionProfile:'qa-policy'};
  }};
  const adapter=new CodexAdapter({factory});
  const first=adapter.status(firstReference),peer=adapter.status(secondReference);
  firstReference.id=secondReference.id;releaseA();await first;
  const duplicate=adapter.status(secondReference).then(()=>({succeeded:true}),error=>({succeeded:false,error}));
  await new Promise(resolve=>setTimeout(resolve,0));releaseB();await peer;
  const result=await duplicate;
  assert.equal(result.succeeded,false,'Mutated profile cleanup released the live peer admission');
  if(!result.succeeded&&'error' in result)assert.ok(result.error instanceof CodexError);
});

test('QA-C06 managed factories coordinate profile admission across instances and release after close',async()=>{
  const fixture=cliFixture();
  const options={executable:fixture.executable,expectedVersion:'qa-fixture',profiles:[fixture.profile]};
  const firstFactory=await ManagedCodexFactory.create(options),secondFactory=await ManagedCodexFactory.create(options);
  const first=await firstFactory.open(reference);
  try{
    await assert.rejects(secondFactory.open(reference),error=>error instanceof CodexError&&error.kind==='EXECUTION_ALREADY_ACTIVE');
  }finally{assert.equal(await first.connection.close(),true);}
  const second=await secondFactory.open(reference);assert.equal(await second.connection.close(),true);
});
