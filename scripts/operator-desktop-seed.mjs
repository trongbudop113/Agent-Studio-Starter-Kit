import {operatorFixture} from '../tests/operator-helpers.ts';
import {writeFileSync} from 'node:fs';
const f=await operatorFixture();await f.manager.shutdown();f.journal.close();
writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,projectId:f.current.projectId,runId:f.current.runId,root:f.root,path:f.path,step:f.step,scope:f.scope}));
