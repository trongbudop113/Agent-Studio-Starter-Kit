import {projectFixture} from '../tests/projects-helpers.ts';
import {writeFileSync} from 'node:fs';
const f=await projectFixture();f.host.register(f.run.projectId,f.registration);await f.manager.shutdown();f.journal.close();
writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,projectId:f.run.projectId,runId:f.run.runId,root:f.root,path:f.path,tree:f.tree,registration:f.registration}));
