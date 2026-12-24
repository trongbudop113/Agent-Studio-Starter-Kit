import {createConfigurationBridge} from '@agent-studio/studio/team-configuration-ui';
import {createSourceImportBridge} from '@agent-studio/studio/source-import-ui';
import {createSourceBridge} from '@agent-studio/studio/source-ui';
import {createTeamBridge} from '@agent-studio/studio/team-ui';
import {createReportsBridge} from '@agent-studio/studio/reports-ui';
import {createProgressBridge} from '@agent-studio/studio/agent-progress';
import {createOfficeBridge} from '@agent-studio/studio/office-ui';
import {createSoloBridge} from '@agent-studio/studio/solo-ui';
import {createCompletionBridge} from '@agent-studio/studio/completion-ui';
import {createRuleLifecycleBridge} from '@agent-studio/studio/rule-lifecycle-ui';
import {createRulesBridge} from '@agent-studio/studio/rules-ui';
import {createAccountsBridge} from '@agent-studio/studio/accounts-ui';
import {createRegistryBridge} from '@agent-studio/studio/registry-ui';
import {createWorktreeBridge} from '@agent-studio/studio/worktree-registration';
import {createReviewBridge} from '@agent-studio/studio/review-control';
import {createOperatorBridge} from '@agent-studio/studio/operator';
import {createTaskCreationBridge} from '@agent-studio/studio/task-creation';
import {contextBridge,ipcRenderer} from 'electron';
import {createStudioBridge} from '@agent-studio/studio';
import {createProjectRegistrationBridge} from '@agent-studio/studio/project-registration';
const projectId=process.argv.find(value=>value.startsWith('--studio-project-id='))?.slice('--studio-project-id='.length);
const bridge=createStudioBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request)));
const registration=createProjectRegistrationBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request)));
contextBridge.exposeInMainWorld('agentStudio',Object.freeze({...createConfigurationBridge(projectId,(channel,r)=>ipcRenderer.invoke(channel,JSON.stringify(r))),...(process.argv.includes('--studio-source-import-enabled=1')?createSourceImportBridge((channel,r)=>ipcRenderer.invoke(channel,JSON.stringify(r))):{}),...(process.argv.includes('--studio-sources-enabled=1')?createSourceBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))):{}),...createTeamBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createReportsBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...(process.argv.includes('--studio-solo-enabled=1')?{...createSoloBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createProgressBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createOfficeBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request)))}:{}),...createCompletionBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createRuleLifecycleBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createRulesBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createAccountsBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createRegistryBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...bridge,...registration,...createWorktreeBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createOperatorBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createTaskCreationBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request))),...createReviewBridge(projectId,(channel,request)=>ipcRenderer.invoke(channel,JSON.stringify(request)))}));

if(process.argv.includes('--studio-live=1')){
 const send=(action,data={})=>ipcRenderer.invoke('studio:personal',JSON.stringify({action,...data}));
 contextBridge.exposeInMainWorld('personal',Object.freeze({
  read:()=>send('read'),login:()=>send('login'),status:()=>send('status'),
  bind:agent=>send('bind',{agent}),unbind:agent=>send('unbind',{agent}),
  flutter:(analyst,developer,tester,brief,rule,id)=>send('flutter',{analyst,developer,tester,brief,rule,id}),
  submit:(agent,brief,rule,id)=>send('submit',{agent,brief,rule,id}),
  cancel:id=>send('cancel',{id}),review:(id,accept)=>send('review',{id,accept})
 }));
}
