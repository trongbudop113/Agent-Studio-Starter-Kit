import {soloUiFixture} from '../tests/solo-ui-helpers.ts';import {writeFileSync} from 'node:fs';
const f=await soloUiFixture();const choices=f.service.catalog();f.journal.close();writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,projectId:f.run.projectId,root:f.root,path:f.path,choices,request:f.request}));
