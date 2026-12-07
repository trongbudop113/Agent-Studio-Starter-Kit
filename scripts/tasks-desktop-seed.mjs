import {completionFixture} from '../tests/workflow-completion-helpers.ts';
import {temporary} from '../tests/helpers.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {StudioProjectHost} from '@agent-studio/studio/projects';
const f=await completionFixture();let run=f.advance(f.run,{type:'next'});run=(await f.work(run,f.agents.analyst)).run;run=f.approved(run);run=(await f.work(run,f.agents.developer)).run;run=(await f.work(run,f.agents.tester)).run;run=f.advance(run,{type:'propose-approval',artifactHash:'d'.repeat(64),commitHash:'e'.repeat(40)});
const root=temporary('agent-studio-task-roots-'),path=join(root,'project'),tree=join(path,'worktrees','task');mkdirSync(tree,{recursive:true,mode:0o700});const registration={name:'Task review fixture',path,worktrees:[{id:'task-tree',name:'Task directory',path:tree}]};new StudioProjectHost(f.journal,[root]).register(run.projectId,registration);await f.manager.shutdown();f.journal.close();
writeFileSync(process.argv[2],JSON.stringify({directory:f.directory,root,path,tree,registration,projectId:run.projectId,runId:run.runId,taskId:run.taskId,revision:run.revision,proposal:run.approval}));
