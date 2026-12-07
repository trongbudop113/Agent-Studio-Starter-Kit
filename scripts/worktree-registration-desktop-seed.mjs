import {projectFixture} from '../tests/projects-helpers.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const f=await projectFixture();f.host.register(f.run.projectId,f.registration);const target=join(f.path,'new-tree'),outside=join(f.root,'outside');mkdirSync(target,{mode:0o700});mkdirSync(outside,{mode:0o700});await f.manager.shutdown();f.journal.close();writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,root:f.root,path:f.path,target,outside,tree:f.tree,projectId:f.run.projectId,runId:f.run.runId}));
