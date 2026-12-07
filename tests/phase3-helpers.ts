import type {FakeOptions} from '@agent-studio/provider-fake';
import {randomUUID} from 'node:crypto';
import {CheckpointEngine} from '@agent-studio/checkpoint-engine';
import {hash} from '@agent-studio/memory-engine';
import type {ContextContent,ContextVersion} from '@agent-studio/memory-engine';
import {studio,managedInput} from './phase2-helpers.ts';
import {temporary,collect} from './helpers.ts';
export const content:ContextContent={requirements:'Approved requirements verbatim\nDo not repeat completed side effects.',decisions:[{id:'ADR-fixture',content:'Preserve stable agent identity',approvalRef:'fixture-owner'}],ruleVersionHashes:[hash('fixture-rule')],workflowVersion:'fixture-workflow-v1',knowledge:['Synthetic project knowledge'],completedSteps:['step-one'],pendingActions:['step-two']};
export const expected=(version:ContextVersion)=>({contextHash:version.hash,gitHead:null,ruleVersionHashes:version.content.ruleVersionHashes,workflowVersion:version.content.workflowVersion});
export const readback=(version:ContextVersion)=>({contextHash:version.hash,requirementsHash:hash(version.content.requirements),approvedDecisionIds:version.content.decisions.map(d=>d.id),completedSteps:version.content.completedSteps,pendingActions:version.content.pendingActions});
export const receipt={approvalRef:'fixture-owner-approval',supervisorRef:'fixture-stopped-supervisor',sideEffectsRef:'fixture-side-effects-reconciled'};
export async function memoryFixture(state:'complete'|'cancelled'='complete',options:FakeOptions={}){
  const f=await studio(options),taskId=randomUUID(),s={projectId:'fixture-project',agentId:f.agent.id,taskId};
  const version=f.journal.memory.put(s,0,content),run=managedInput(f.agent.id,{taskId});
  if(state==='complete')await collect(f.manager.execute(run));else{
    const stream=f.manager.execute(run)[Symbol.asyncIterator]();await stream.next();f.manager.cancel(run.executionId);await collect({[Symbol.asyncIterator]:()=>stream});
  }
  const root=temporary('agent-studio-phase3-store-'),engine=new CheckpointEngine(f.journal,root);
  const snapshot={executionId:run.executionId,sequence:f.journal.get(run.executionId)!.lastSequence,gitHead:null,worktreeDiff:'Synthetic diff',artifacts:{'evidence.txt':'Synthetic test evidence'},testEvidence:['fixture-tests-pass'],modelSettings:{model:null}};
  return {...f,s,version,run,root,engine,snapshot};
}
