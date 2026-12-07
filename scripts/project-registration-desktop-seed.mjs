import {projectFixture} from '../tests/projects-helpers.ts';
import {writeFileSync} from 'node:fs';
const f=await projectFixture();await f.manager.shutdown();f.journal.close();
writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,projectId:f.run.projectId,root:f.root,path:f.path}));
