import {gitReviewFixture} from '../tests/git-review-helpers.ts';
import {writeFileSync} from 'node:fs';
const f=await gitReviewFixture();await f.manager.shutdown();f.journal.close();
writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,root:f.root,path:f.path,projectId:f.current.projectId,runId:f.current.runId,baseCommit:f.baseCommit,targetCommit:f.targetCommit,proposalHash:f.current.approval.proposalHash,gitVersion:f.version,objects:[...f.objects].map(([id,b])=>[id,b.toString('base64')])}));
