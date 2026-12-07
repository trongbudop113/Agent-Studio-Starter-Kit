// Parent deliberately has synthetic API/env values. Managed CLI must receive none.
import {ManagedCliHost} from '@agent-studio/provider-headless';
import {ClaudeCodeAdapter} from '@agent-studio/provider-claude-code';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
const [executable,homeDirectory,workspaceDirectory]=process.argv.slice(2);
const host=await ManagedCliHost.create({dialect:'claude-code',executable,sha256:createHash('sha256').update(readFileSync(executable)).digest('hex'),expectedVersion:'fixture 1.0',policyRef:'fixture-policy',profiles:[{id:'fixture-managed',homeDirectory,workspaceDirectory}]});
const adapter=new ClaudeCodeAdapter({host,policy:'verified'});let completed=false;
for await(const event of adapter.execute({executionId:randomUUID(),taskId:'fixture-task',agentId:'fixture-agent',projectId:'fixture-project',bindingId:'fixture-binding',profile:{id:'fixture-managed',providerId:'claude-code'},input:'Synthetic managed host prompt',signal:new AbortController().signal}))if(event.type==='completed')completed=true;
console.log(JSON.stringify({completed}));process.exitCode=completed?0:1;
