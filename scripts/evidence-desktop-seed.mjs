import {completionFixture,interruptedWorkflowFixture,recoveryReceipt} from '../tests/workflow-completion-helpers.ts';
import {handoffFixture} from '../tests/workflow-handoff-helpers.ts';
import {collect,temporary} from '../tests/helpers.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {StudioProjectHost} from '@agent-studio/studio/projects';
async function close(f){await f.manager.shutdown();f.journal.close();}
const f=await completionFixture();let run=f.advance(f.run,{type:'next'});run=(await f.work(run,f.agents.analyst)).run;run=f.approved(run);run=(await f.work(run,f.agents.developer)).run;run=(await f.work(run,f.agents.tester)).run;
const root=temporary('evidence-roots-'),path=join(root,'project');mkdirSync(path,{mode:0o700});new StudioProjectHost(f.journal,[root]).register(run.projectId,{name:'Evidence fixture',path,worktrees:[]});const main={directory:f.directory,projectId:run.projectId,runId:run.runId,root,path};await close(f);
const q=await handoffFixture({scenario:'quota'}),qr=q.advance(q.run,{type:'next'}),qs=q.plan(qr,q.agents.analyst);await collect(q.coordinator.execute(qs,'Synthetic workflow step'));q.finish(qs,'completed');await close(q);
const r=await interruptedWorkflowFixture(),plan=r.journal.workflows.planRecovery(r.step.executionId,'enter');r.coordinator.applyRecovery(plan,recoveryReceipt(plan));await close(r);
writeFileSync(process.argv[2],JSON.stringify({main,quota:{directory:q.directory,projectId:q.run.projectId,runId:q.run.runId},recovery:{directory:r.directory,projectId:r.current.projectId,runId:r.current.runId}}));
