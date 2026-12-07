import {mkdtempSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import type {AgentEvent,ProviderAdapter} from '@agent-studio/provider-sdk';
import {ExecutionService} from '@agent-studio/agent-core';
import type {RunInput} from '@agent-studio/agent-core';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {FakeProvider} from '@agent-studio/provider-fake';
import type {FakeOptions} from '@agent-studio/provider-fake';
export const profile={id:'fixture-profile-a',providerId:'fake'};
export function temporary(prefix='agent-studio-phase1-'):string{return realpathSync(mkdtempSync(join(tmpdir(),prefix)));}
export function input(overrides:Partial<RunInput>={}):RunInput{
  return {executionId:randomUUID(),taskId:randomUUID(),projectId:'fixture-project',agentId:'stable-fixture-agent',
    bindingId:'fixture-binding-a',accountId:'fixture-account-a',providerId:'fake',profile,input:'Synthetic task',
    trust:'trusted-fixture',externalSandboxVerified:false,...overrides};
}
export async function setup(options:FakeOptions={},replacement?:ProviderAdapter){
  const directory=temporary(),adapter=replacement??new FakeProvider(options),registry=new ProviderRegistry();
  registry.register({id:'fake',state:'enabled',policy:'verified',reason:'Synthetic fixture only',adapter});
  await adapter.authenticate(profile);
  const journal=new SQLiteExecutionJournal(directory),service=new ExecutionService(registry,journal);
  return {directory,adapter,registry,journal,service};
}
export async function collect(events:AsyncIterable<AgentEvent>):Promise<AgentEvent[]>{
  const result:AgentEvent[]=[];for await(const event of events)result.push(event);return result;
}
