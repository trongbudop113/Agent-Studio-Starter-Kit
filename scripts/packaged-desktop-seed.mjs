import {rulesFixture} from '../tests/rules-ui-helpers.ts';import {writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path';
const sandbox=process.argv[3],f=await rulesFixture();for(const n of ['home','tmp','empty-cwd'])mkdirSync(join(sandbox,n),{mode:0o700});
await f.manager.shutdown();f.journal.close();writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,root:f.root,path:f.path,projectId:f.run.projectId,runId:f.current.runId,executionId:f.step.executionId,home:join(sandbox,'home'),tmp:join(sandbox,'tmp'),emptyCwd:join(sandbox,'empty-cwd')}),{mode:0o600});
