import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {temporary} from './helpers.ts';
import {handoffFixture} from './workflow-handoff-helpers.ts';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {StudioOperatorService} from '@agent-studio/studio/operator-service';
import type {StudioOperatorHost} from '@agent-studio/studio/operator-service';
import type {StudioReconcileRequest} from '@agent-studio/studio/operator';
export async function operatorFixture(){const f=await handoffFixture(),current=f.advance(f.run,{type:'next'}),step=f.plan(current,f.agents.analyst),root=temporary('operator-root-'),path=join(root,'project');mkdirSync(path,{mode:0o700});const host=new StudioProjectHost(f.journal,[root]);host.register(current.projectId,{name:'Operator fixture',path,worktrees:[]});const plan=f.journal.workflows.planUnlaunchedReconciliation(step.executionId),request:StudioReconcileRequest={requestId:randomUUID(),runId:current.runId,executionId:step.executionId,revision:plan.revision,stepHash:plan.stepHash,planHash:plan.planHash};const driver:StudioOperatorHost={coordinator:f.coordinator,confirmStopped:async()=>({stopped:true,evidenceRef:'fixture-supervisor-stopped'})};return {...f,current,step,root,path,host,operatorPlan:plan,request,driver,operator:(value:StudioOperatorHost|undefined=driver)=>new StudioOperatorService(f.journal,current.projectId,host,value)};}
