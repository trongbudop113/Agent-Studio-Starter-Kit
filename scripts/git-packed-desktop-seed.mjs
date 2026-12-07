import {linkedPackedReviewFixture} from '../tests/git-packed-helpers.ts';
import {writeFileSync} from 'node:fs';
const f=await linkedPackedReviewFixture();await f.manager.shutdown();f.journal.close();
writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,root:f.root,path:f.path,projectId:f.current.projectId,runId:f.current.runId,baseCommit:f.baseCommit,targetCommit:f.targetCommit,proposalHash:f.current.approval.proposalHash,gitVersion:f.version,hash:f.hash,prefix:f.prefix,worktree:f.worktree,worktreeId:f.worktreeId}));
