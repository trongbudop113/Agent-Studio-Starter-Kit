import {randomUUID} from 'node:crypto';
import {defaultWorkflow} from '@agent-studio/workflow-engine';
import type {FakeOptions} from '@agent-studio/provider-fake';
import {studio} from './phase2-helpers.ts';
import type {WorkflowRun,WorkflowRunEvent} from '@agent-studio/database';
export async function workflowFixture(options:FakeOptions={}){
 const f=await studio({ruleEnforcement:true,...options}),analyst=f.registry.createRole({name:'Analysis fixture'}),tester=f.registry.createRole({name:'QA fixture'}),roles={analyst:analyst.id,developer:f.role.id,tester:tester.id};
 const graph=defaultWorkflow(roles),version=f.journal.workflows.publish({id:'workflow-fixture',projectId:'fixture-project',version:1,approvalRef:'fixture-owner',graph},0),run=f.journal.workflows.createRun({runId:randomUUID(),projectId:version.projectId,taskId:randomUUID(),agentId:f.agent.id,workflowId:version.id,version:version.version,workflowHash:version.hash});
 const advance=(before:WorkflowRun,event:WorkflowRunEvent extends infer E?E extends WorkflowRunEvent?Omit<E,'eventId'>:never:never)=>f.journal.workflows.advance(before.runId,before.revision,{eventId:randomUUID(),...event} as WorkflowRunEvent);
 const approved=(before:WorkflowRun)=>{const p=advance(before,{type:'propose-approval',artifactHash:'a'.repeat(64),...(before.state.nodeId==='approval'?{commitHash:'b'.repeat(40)}:{})});return advance(p,{type:'approved',proposalHash:p.approval!.proposalHash,artifactHash:p.approval!.artifactHash,...(p.approval!.commitHash?{commitHash:p.approval!.commitHash}:{}),approvalRef:'fixture-owner'});};
 const development=()=>approved(advance(advance(run,{type:'next'}),{type:'completed'}));
 return {...f,roles,graph,version,run,advance,approved,development};
}
