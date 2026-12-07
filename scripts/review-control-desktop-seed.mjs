import {reviewFixture} from '../tests/review-control-helpers.ts';
import {interruptedWorkflowFixture} from '../tests/workflow-completion-helpers.ts';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {temporary} from '../tests/helpers.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const f=await reviewFixture(),r=await interruptedWorkflowFixture(),root=temporary('review-recovery-root-'),path=join(root,'project');mkdirSync(path,{mode:0o700});new StudioProjectHost(r.journal,[root]).register(r.current.projectId,{name:'Recovery preview',path,worktrees:[]});
await f.manager.shutdown();await r.manager.shutdown();f.journal.close();r.journal.close();
writeFileSync(process.argv[2],JSON.stringify({review:{directory:f.directory,projectId:f.current.projectId,runId:f.current.runId,root:f.root,path:f.path,request:f.request},recovery:{directory:r.directory,projectId:r.current.projectId,runId:r.current.runId,root,path,scope:r.scope}}));
