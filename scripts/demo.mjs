import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {FakeProvider} from '@agent-studio/provider-fake';
import {ExecutionService} from '@agent-studio/agent-core';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {mkdtempSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
const scenario=process.argv[2]??'complete';
if(!['complete','quota','cancel'].includes(scenario))throw new Error('Expected demo scenario: complete, quota or cancel');
const registry=new ProviderRegistry(),fake=new FakeProvider(scenario==='quota'?{scenario:'quota',retryAfterSeconds:120}:
  scenario==='cancel'?{delayMs:100}:{});
registry.register({id:'fake',state:'enabled',policy:'verified',reason:'Local synthetic demonstration',adapter:fake});
registry.register({id:'codex',state:'disabled',policy:'unverified',reason:'Opt-in adapter implemented; managed trusted configuration required'});
registry.register({id:'claude-code',state:'disabled',policy:'unverified',reason:'Candidate adapter added; real account/policy/host verification pending'});
registry.register({id:'gemini',state:'disabled',policy:'unverified',reason:'Candidate adapter added; real account/policy/host verification pending'});
const profile={id:'fixture-profile',providerId:'fake'};await fake.authenticate(profile);
const journal=new SQLiteExecutionJournal(realpathSync(mkdtempSync(join(tmpdir(),'agent-studio-demo-'))));
try{
  const service=new ExecutionService(registry,journal),executionId=randomUUID();
  const request={executionId,taskId:randomUUID(),projectId:'fixture-project',agentId:'stable-fixture-agent',
    bindingId:'fixture-binding',accountId:'fixture-account',providerId:'fake',profile,input:'Synthetic demonstration',
    trust:'trusted-fixture',externalSandboxVerified:false};
  for await(const event of service.execute(request)){
    console.log(JSON.stringify({type:event.type,sequence:event.sequence}));
    if(scenario==='cancel'&&event.type==='started')service.cancel(executionId);
  }
  const record=journal.get(executionId);
  console.log(JSON.stringify({state:record.state,retryAfterSeconds:record.retryAfterSeconds,agentId:record.agentId,
    providerId:record.providerId,providers:registry.list()},null,2));
}finally{journal.close();}
