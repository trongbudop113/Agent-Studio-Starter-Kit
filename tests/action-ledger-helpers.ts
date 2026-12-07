import {randomUUID,createHash} from 'node:crypto';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {RuleHostGateway} from '@agent-studio/provider-headless';
import type {RuleHostOptions} from '@agent-studio/provider-headless';
import {studio} from './phase2-helpers.ts';
import {input,temporary} from './helpers.ts';
import {denyHostPolicy} from './host-rule-helpers.ts';
export async function actionFixture(){
 const f=await studio({ruleEnforcement:true});
 for(const key of ['write','commands','network'] as const)f.journal.rules.publish({id:'permit-'+key,version:1,scope:{type:'global'},kind:'permission',key,value:'allow',mandatory:false,approvalRef:'fixture-owner'},0);
 const context=input({agentId:f.agent.id,bindingId:f.binding.id,accountId:f.account.id,profile:{id:f.account.profileId,providerId:'fake'}}),rules=f.journal.rules.preview({projectId:context.projectId,agentId:context.agentId,taskId:context.taskId,workflowId:'fixture-workflow'}),pin={workflowId:rules.context.workflowId,effectiveHash:rules.hash},caps=f.fake.capabilities();
 f.journal.close();let now=1000;const journal=new SQLiteExecutionJournal(f.directory,{clock:()=>now});
 const begin=(executionId:string=randomUUID())=>{const run={...context,executionId};const prepared=journal.prepareInput(run,run.input);const lease=journal.begin(run,caps,100,run.profile,createHash('sha256').update(prepared.input).digest('hex'),undefined,{trust:'trusted-fixture',externalSandboxVerified:false},pin,prepared.freshContext);return {run:{executionId:run.executionId,projectId:run.projectId,taskId:run.taskId},lease};};
 const current=begin(context.executionId),workspace=temporary('action-workspace-');
 const options:RuleHostOptions={execution:current.run,rules,expectedHash:rules.hash,workspace,tools:'allowed',policy:{...denyHostPolicy,read:'allow',write:'allow',commands:'allow',network:'allow'},commandIds:['fixture-check','fixture-other'],origins:['https://fixture.example'],ledger:journal.actions,requireDurableLedger:true,command:async()=>({exitCode:0}),network:async()=>({status:200})};
 const cancel=()=>journal.append(current.lease,{type:'error',code:'CANCELLED',executionId:context.executionId,sequence:1,timestamp:new Date().toISOString()},'cancelled',null);
 return {directory:f.directory,journal,context,rules,pin,caps,workspace,options,current,begin,cancel,expire(){now=1200;return journal.recoverInterrupted();},gateway:new RuleHostGateway(options)};
}
export const actionReceipt=(executionId:string,actionId:string,intentHash:string)=>({executionId,actionId,intentHash,resolution:'applied' as const,approvalRef:'fixture-owner',supervisorRef:'fixture-stopped',evidenceRef:'fixture-observed'});
