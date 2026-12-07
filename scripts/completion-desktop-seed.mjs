import {rulesFixture} from '../tests/rules-ui-helpers.ts';import {writeFileSync} from 'node:fs';
const f=await rulesFixture(),designer=f.journal.registry.createRole({name:'Designer'}),version=f.journal.workflows.version(f.run.workflowId,f.run.version);
await f.manager.shutdown();f.journal.close();writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,root:f.root,path:f.path,projectId:f.run.projectId,runId:f.current.runId,executionId:f.step.executionId,ownerAgentId:f.run.agentId,designerRoleId:designer.id,version}));
