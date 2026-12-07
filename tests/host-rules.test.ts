import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync,symlinkSync,linkSync,mkdirSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
import {compileHostInstructions} from '@agent-studio/rule-engine';
import {RuleHostGateway} from '@agent-studio/provider-headless';
import {gatewayFixture,effectiveHostRules,denyHostPolicy,hostAction} from './host-rule-helpers.ts';
import {temporary} from './helpers.ts';
const signal=()=>new AbortController().signal;

test('host instruction mapping is deterministic frozen data, pin-verified and never writes provider files',()=>{
 const rules=effectiveHostRules(['write']),first=compileHostInstructions(rules,rules.hash),again=compileHostInstructions(rules,rules.hash);assert.equal(first.content,again.content);assert.equal(first.instructions[0]?.key,'language');assert.ok(Object.isFrozen(first.instructions[0]));assert.throws(()=>compileHostInstructions(rules,'0'.repeat(64)),/PIN_MISMATCH/);
 const f=gatewayFixture();assert.equal(Reflect.set(f.gateway,'envelope',first),false);for(const name of ['AGENTS.md','CLAUDE.md','GEMINI.md'])assert.equal(existsSync(join(f.workspace,name)),false);
});

test('permissions require rules and host floor; read is separate host baseline and natural language cannot grant effects',async()=>{
 const floor={...denyHostPolicy,write:'allow' as const,commands:'allow' as const,network:'allow' as const};
 for(const f of [gatewayFixture([], {policy:floor}),gatewayFixture(['write','commands','network'])]){
  for(const action of [{...hostAction('write'),kind:'write',path:'new.txt',text:'fixture'},{...hostAction('command'),kind:'command',commandId:'fixture-check'},{...hostAction('network'),kind:'network',url:'https://fixture.example/path'},{...hostAction('read'),kind:'read',path:'new.txt'}])await assert.rejects(f.gateway.dispatch(action as never,signal()),/PERMISSION_DENIED/);
  assert.equal(f.counts.command+f.counts.network,0);assert.equal(existsSync(join(f.workspace,'new.txt')),false);
 }
});

test('workspace read and exclusive write validate private paths and reject overwrite or protected instruction/auth files',async()=>{
 const f=gatewayFixture(['write'],{policy:{...denyHostPolicy,write:'allow',read:'allow'}});writeFileSync(join(f.workspace,'source.txt'),'fixture',{mode:0o600});
 assert.equal((await f.gateway.dispatch({...hostAction('read'),kind:'read',path:'source.txt'},signal())).kind,'read');await f.gateway.dispatch({...hostAction('write'),kind:'write',path:'new.txt',text:'new'},signal());assert.equal(readFileSync(join(f.workspace,'new.txt'),'utf8'),'new');
 await assert.rejects(f.gateway.dispatch({...hostAction('overwrite'),kind:'write',path:'new.txt',text:'replace'},signal()),/FILE_DENIED/);assert.equal(readFileSync(join(f.workspace,'new.txt'),'utf8'),'new');
 for(const path of ['../outside','/outside','dir//file','dir/../outside','AGENTS.md','CLAUDE.md','nested/GEMINI.md','auth.json','.env','.aws/data','config.json'])for(const kind of ['read','write'] as const)await assert.rejects(f.gateway.dispatch({...hostAction('blocked-'+kind),kind,path,...(kind==='write'?{text:'x'}:{})} as never,signal()),/FILE_DENIED/);
});

test('symlink/hardlink/nonprivate file and ancestor aliases cannot access peer data',async()=>{
 const f=gatewayFixture(['write'],{policy:{...denyHostPolicy,write:'allow',read:'allow'}}),peer=join(temporary(),'peer.txt');writeFileSync(peer,'SYNTHETIC_PRIVATE',{mode:0o600});symlinkSync(peer,join(f.workspace,'alias'));linkSync(peer,join(f.workspace,'linked'));mkdirSync(join(f.workspace,'nested'),{mode:0o700});symlinkSync(temporary(),join(f.workspace,'alias-dir'));
 for(const path of ['alias','linked','alias-dir/file'])await assert.rejects(f.gateway.dispatch({...hostAction(path.replaceAll('/','-')),kind:'read',path},signal()),/FILE_DENIED/);
 writeFileSync(join(f.workspace,'shared.txt'),'public',{mode:0o600});chmodSync(join(f.workspace,'shared.txt'),0o644);await assert.rejects(f.gateway.dispatch({...hostAction('shared'),kind:'read',path:'shared.txt'},signal()),/FILE_DENIED/);
});

test('exact command IDs and canonical HTTPS origins reject args/env/redirect-like targets before handlers',async()=>{
 const f=gatewayFixture(['commands','network'],{policy:{...denyHostPolicy,commands:'allow',network:'allow'}});
 await f.gateway.dispatch({...hostAction('command'),kind:'command',commandId:'fixture-check'},signal());await f.gateway.dispatch({...hostAction('network'),kind:'network',url:'https://fixture.example/path'},signal());assert.deepEqual(f.counts,{command:1,network:1});
 for(const action of [{...hostAction('extra'),kind:'command',commandId:'fixture-check',args:['bad']},{...hostAction('id'),kind:'command',commandId:'other'},{...hostAction('origin'),kind:'network',url:'https://other.example/'},{...hostAction('userinfo'),kind:'network',url:'https://user@fixture.example/'},{...hostAction('port'),kind:'network',url:'https://fixture.example:443/'},{...hostAction('http'),kind:'network',url:'http://fixture.example/'},{...hostAction('fragment'),kind:'network',url:'https://fixture.example/#x'}])await assert.rejects(f.gateway.dispatch(action as never,signal()));assert.deepEqual(f.counts,{command:1,network:1});
 await assert.rejects(f.gateway.dispatch({...hostAction('merge'),kind:'merge'},signal()),/MERGE_APPROVAL_UNAVAILABLE/);
});

test('concurrent ID/payload replay and mutable caller configuration cannot repeat an effect; failure stays consumed',async()=>{
 let release!:()=>void;const held=new Promise<void>(r=>release=r),policy={...denyHostPolicy,commands:'allow' as const},ids=['fixture-check'];let calls=0;
 const f=gatewayFixture(['commands'],{policy,commandIds:ids,command:async()=>{calls++;await held;throw Error('SYNTHETIC_PRIVATE_DIAGNOSTIC');}}),request={...hostAction('one'),kind:'command' as const,commandId:'fixture-check'};
 const pending=f.gateway.dispatch(request,signal()).catch(e=>e);assert.equal(f.gateway.idle,false);policy.commands='deny' as never;ids.push('injected');request.commandId='injected';
 await assert.rejects(f.gateway.dispatch({...hostAction('one'),kind:'command',commandId:'fixture-check'},signal()),/ALREADY_CONSUMED/);await assert.rejects(f.gateway.dispatch({...hostAction('two'),kind:'command',commandId:'fixture-check'},signal()),/EFFECT_ALREADY_CONSUMED/);release();assert.equal((await pending as Error).message,'HOST_EFFECT_OUTCOME_UNKNOWN');assert.equal(calls,1);assert.equal(f.gateway.idle,true);await assert.rejects(f.gateway.dispatch({...hostAction('three'),kind:'command',commandId:'injected'},signal()),/PERMISSION_DENIED/);
});

test('preabort has no effect; abort after dispatch does not release pending work or expose raw reason',async()=>{
 let release!:()=>void;const held=new Promise<void>(r=>release=r);let calls=0;const f=gatewayFixture(['network'],{policy:{...denyHostPolicy,network:'allow'},network:async()=>{calls++;await held;return {status:200};}}),controller=new AbortController();
 await assert.rejects(f.gateway.dispatch({...hostAction('pre'),kind:'network',url:'https://fixture.example/pre'},AbortSignal.abort('SYNTHETIC_PRIVATE')),/CANCELLED/);assert.equal(calls,0);
 const pending=f.gateway.dispatch({...hostAction('during'),kind:'network',url:'https://fixture.example/during'},controller.signal).catch(e=>e);controller.abort('SYNTHETIC_PRIVATE');assert.equal(f.gateway.idle,false);release();assert.equal((await pending as Error).message,'HOST_EFFECT_OUTCOME_UNKNOWN');assert.equal(f.gateway.idle,true);assert.equal(calls,1);
});

test('execution/scope binding, action limits and unknown keys cannot grant host permissions',async()=>{
 const f=gatewayFixture([], {policy:{...denyHostPolicy,read:'allow'},maxActions:1});writeFileSync(join(f.workspace,'source.txt'),'fixture',{mode:0o600});await assert.rejects(f.gateway.dispatch({...hostAction('peer'),executionId:'peer',kind:'read',path:'source.txt'},signal()),/BINDING_INVALID/);await assert.rejects(f.gateway.dispatch({...hostAction('extra'),kind:'read',path:'source.txt',policy:{read:'allow'}} as never,signal()),/ACTION_INVALID/);
 await f.gateway.dispatch({...hostAction('first'),kind:'read',path:'source.txt'},signal());await assert.rejects(f.gateway.dispatch({...hostAction('second'),kind:'read',path:'source.txt'},signal()),/ACTION_LIMIT/);
 assert.throws(()=>new RuleHostGateway({...f.options,execution:{...f.options.execution,taskId:'peer-task'}}),/BINDING_INVALID/);
});


test('no-tools and omitted tool mode block even read or allowed actions without host effects',async()=>{
 for(const tools of ['none',undefined] as const){
  const f=gatewayFixture(['write','commands','network'],{policy:{...denyHostPolicy,read:'allow',write:'allow',commands:'allow',network:'allow'},...(tools===undefined?{}:{tools})});
  const {tools:ignored,...withoutTools}=f.options;void ignored;const gateway=tools===undefined?new RuleHostGateway(withoutTools):f.gateway;
  for(const action of [{...hostAction('r'),kind:'read',path:'source.txt'},{...hostAction('w'),kind:'write',path:'new.txt',text:'x'},{...hostAction('c'),kind:'command',commandId:'fixture-check'},{...hostAction('n'),kind:'network',url:'https://fixture.example/'}])await assert.rejects(gateway.dispatch(action as never,signal()),/TOOLS_DISABLED/);
  assert.equal(f.counts.command+f.counts.network,0);assert.equal(existsSync(join(f.workspace,'new.txt')),false);
 }
});
