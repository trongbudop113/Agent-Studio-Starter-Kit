import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {ClaudeCodeAdapter} from '@agent-studio/provider-claude-code';
import {GeminiAdapter} from '@agent-studio/provider-gemini';
import {StdioJsonProcess} from '@agent-studio/provider-headless';
import type {HeadlessHost,Dialect} from '@agent-studio/provider-headless';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';
import {temporary,collect,input} from './helpers.ts';
import {managedInput} from './phase2-helpers.ts';
const executable=realpathSync(process.execPath),sha256=createHash('sha256').update(readFileSync(executable)).digest('hex');
export function headless(dialect:Dialect,mode='complete',policy:'verified'|'unverified'='verified'){
  const counts={opened:0},root=temporary('agent-studio-headless-');
  const host:HeadlessHost={async open(_profile,prompt){
    counts.opened++;return new StdioJsonProcess({executable,sha256,args:[fileURLToPath(new URL('./fixtures/headless-server.mjs',import.meta.url)),dialect,mode],cwd:root,env:{PATH:'/usr/bin:/bin',HOME:root},input:prompt});
  },async status(){return {status:'ready',authenticated:true,identityVerified:true};}};
  const adapter=dialect==='claude-code'?new ClaudeCodeAdapter({host,policy,timeoutMs:1000}):new GeminiAdapter({host,policy,timeoutMs:1000});
  return {adapter,counts,host,profile:{id:'fixture-headless',providerId:dialect}};
}
for(const dialect of ['claude-code','gemini'] as const){
  test(dialect+' candidate streams actual JSONL child through managed core/journal with anonymous audit metadata',async()=>{
    const f=headless(dialect),journal=new SQLiteExecutionJournal(temporary(),{requireBindings:true});
    try{
      const providers=new ProviderRegistry();providers.register({id:dialect,state:'enabled',policy:'verified',reason:'Synthetic process fixture',adapter:f.adapter});
      const manager=new AccountManager(journal,providers),r=journal.registry,role=r.createRole({name:'Developer'}),agent=r.createAgent({name:'Fixture',roleId:role.id});
      let account=r.createAccount({name:'Fixture',providerId:dialect,profileId:f.profile.id});account=await manager.refreshAccount(account.id);await manager.bind(agent.id,account.id,null);
      const run=managedInput(agent.id),events=await collect(manager.execute(run));assert.deepEqual(events.map(e=>e.type),['started','message','completed']);
      assert.equal(journal.get(run.executionId)?.state,'completed');assert.equal(JSON.stringify(journal.events(run.executionId)).includes('FIXTURE_OUTPUT'),false);
      assert.equal((await manager.shutdown()).canCloseJournal,true);
    }finally{journal.close();}
  });
  for(const mode of ['invalid','oversized','abrupt','nonzero','tool','trailing'])test(dialect+' '+mode+' fails closed without raw diagnostics',async()=>{
    const f=headless(dialect,mode),source=input(),events=await collect(f.adapter.execute({...source,profile:f.profile,signal:new AbortController().signal}));
    assert.equal(events.at(-1)?.type,'error');assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE'),false);
    assert.equal(await f.adapter.waitForIdle(f.profile,1000),true);
  });
  test(dialect+' policy unverified never opens process; unknown native auth is not simulated',async()=>{
    const f=headless(dialect,'complete','unverified');const source=input();
    assert.equal((await f.adapter.status(f.profile)).identityVerified,false);
    assert.equal((await collect(f.adapter.execute({...source,profile:f.profile,signal:new AbortController().signal}))).at(-1)?.type,'error');assert.equal(f.counts.opened,0);
    await assert.rejects(f.adapter.authenticate(f.profile),/OFFICIAL_LOGIN_NOT_CONFIGURED/);
  });
  test(dialect+' cancel is scoped and returns local CANCELLED then closes the process',async()=>{
    const f=headless(dialect,'hang'),source=input(),stream=f.adapter.execute({...source,profile:f.profile,signal:new AbortController().signal});
    await stream.next();await stream.next();assert.equal((await f.adapter.cancel(source.executionId)).found,true);
    const rest=await collect(stream);assert.equal(rest.at(-1)?.type,'error');if(rest.at(-1)?.type==='error')assert.equal((rest.at(-1) as {code:string}).code,'CANCELLED');
    assert.equal(await f.adapter.waitForIdle(f.profile,1000),true);
  });
}
test('Claude rate limit pauses journal without native retry/fallback; auth and scope are explicit errors',async()=>{
  for(const [mode,code] of [['quota','RATE_LIMIT'],['auth','AUTH_REQUIRED'],['wrong-scope','PROVIDER_ERROR']] as const){
    const f=headless('claude-code',mode),source=input(),last=(await collect(f.adapter.execute({...source,profile:f.profile,signal:new AbortController().signal}))).at(-1);
    assert.equal(last?.type,'error');if(last?.type==='error'){assert.equal(last.code,code);if(code==='RATE_LIMIT')assert.equal(last.retryAfterSeconds,null);}
    assert.equal(f.counts.opened,1);
  }
});
test('Claude ignores subagent text and never exposes synthetic thinking/private text',async()=>{
  const f=headless('claude-code','subagent'),source=input(),events=await collect(f.adapter.execute({...source,profile:f.profile,signal:new AbortController().signal}));
  assert.equal(events.at(-1)?.type,'completed');assert.equal(events.filter(e=>e.type==='message').length,1);assert.equal(JSON.stringify(events).includes('SYNTHETIC_PRIVATE'),false);
});
