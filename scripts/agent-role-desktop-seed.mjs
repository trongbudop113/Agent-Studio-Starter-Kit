import {agentRoleFixture} from '../tests/agent-role-helpers.ts';
import {content} from '../tests/phase3-helpers.ts';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const f=await agentRoleFixture(),scope={projectId:f.run.projectId,agentId:f.agent.id,taskId:randomUUID()};f.journal.memory.put(scope,0,{...content,ruleVersionHashes:[],knowledge:['SYNTHETIC_CONTEXT_TEXT_NOT_FOR_UI']});await f.manager.shutdown();f.journal.close();writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,root:f.root,path:f.path,projectId:f.run.projectId,runId:f.run.runId,agentId:f.agent.id,accountId:f.account.id,profileId:f.account.profileId}));
