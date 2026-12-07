import {randomUUID} from 'node:crypto';
import {hash} from '@agent-studio/memory-engine';
import {WorkflowCoordinator} from '@agent-studio/runtime';
import type {WorkflowRun,WorkflowStep,HandoffEvidence} from '@agent-studio/database';
import type {FakeOptions} from '@agent-studio/provider-fake';
import {workflowFixture} from './workflow-persistence-helpers.ts';
import {content} from './phase3-helpers.ts';
export const workflowControls={modelId:'synthetic-model',configurationRef:'synthetic-config-v1',maxOutputTokens:100,tools:'allowed' as const};
export async function handoffFixture(options:FakeOptions={}){
 const f=await workflowFixture({workflowEnforcement:true,executionControls:[{...workflowControls,tools:['none','allowed']}],...options});
 for(const key of ['write','commands','network'] as const)f.journal.rules.publish({id:'wf-allow-'+key,version:1,scope:{type:'global'},kind:'permission',key,value:'allow',mandatory:false,approvalRef:'fixture-owner'},0);
 const agents={analyst:'',developer:f.agent.id,tester:''};
 for(const key of ['analyst','tester'] as const){const a=f.registry.createAgent({name:'Worker '+key,roleId:f.roles[key]}),account=f.registry.createAccount({name:'Fixture '+key,providerId:'fake',profileId:'profile-'+key});await f.manager.connectAccount(account.id);await f.manager.bind(a.id,account.id,null);agents[key]=a.id;}
 const scope={projectId:f.run.projectId,agentId:f.run.agentId,taskId:f.run.taskId},effective=f.journal.rules.preview({...scope,workflowId:f.run.workflowId}),version=f.journal.memory.put(scope,0,{...content,ruleVersionHashes:effective.ruleVersionHashes,workflowVersion:f.run.workflowId});
 f.journal.workflows.enableControlled(f.run.runId,0);const coordinator=new WorkflowCoordinator(f.journal,f.manager);
 const plan=(run:WorkflowRun,agentId:string,request='Synthetic workflow step')=>f.journal.workflows.planStep(run.runId,run.revision,{executionId:randomUUID(),agentId,request,controls:workflowControls,policy:{trust:'trusted-fixture',externalSandboxVerified:false}});
 const evidence:HandoffEvidence={requirementsHash:hash(content.requirements),changes:[{ref:'fixture-change',sha256:hash('fixture-change')}],tests:[{ref:'fixture-test',sha256:hash('fixture-test')}],blockers:[],nextActions:['fixture-next']};
 const finish=(step:WorkflowStep,decision:'completed'|'qa-failed'|'requirements-conflict'='completed')=>coordinator.finish(step.runId,step.revision,{executionId:step.executionId,sequence:f.journal.get(step.executionId)!.lastSequence,decision,evidence});
 return {...f,agents,scope,contextVersion:version,coordinator,plan,evidence,finish};
}
