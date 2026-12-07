// Synthetic journal preparation in host Node; never invokes native providers.
import {workflowFixture} from '../tests/workflow-persistence-helpers.ts';
import {writeFileSync} from 'node:fs';
const f=await workflowFixture();
const second=f.journal.workflows.createRun({runId:'desktop-second',projectId:f.run.projectId,taskId:'desktop-task',agentId:f.agent.id,workflowId:f.version.id,version:1,workflowHash:f.version.hash});
f.advance(second,{type:'next'});
await f.manager.shutdown();f.journal.close();
writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,projectId:f.run.projectId,runId:f.run.runId}));
