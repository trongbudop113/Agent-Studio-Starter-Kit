import type {SQLiteExecutionJournal,TaskCreationRecord} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {normalizeTaskCreateRequest,normalizeStudioTaskDefinition} from './task-creation.js';
import type {TaskCreateRequest,StudioTaskDefinition} from './task-creation.js';
/** Main-only metadata writes. No account resolution, worker launch, or approval grants. */
export class StudioTaskService {
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly host:StudioProjectHost){}
 #view(record:TaskCreationRecord):StudioTaskDefinition{const p=record.plan,r=p.request;return normalizeStudioTaskDefinition({projectId:p.projectId,runId:p.run.runId,taskId:p.run.taskId,agentId:r.agentId,workflowId:r.workflowId,version:r.version,workflowHash:r.workflowHash,title:r.title,requirements:r.requirements,acceptanceCriteria:r.acceptanceCriteria,contextHash:record.contextHash,requirementsHash:record.requirementsHash},this.projectId);}
 lookup(source:TaskCreateRequest):StudioTaskDefinition|undefined{this.host.authorize(this.projectId);const record=this.journal.workflows.lookupTask(this.projectId,source);return record?this.#view(record):undefined;}
 prepare(source:TaskCreateRequest){
  const request=normalizeTaskCreateRequest(source),authority=JSON.stringify(this.host.authorize(this.projectId)),plan=this.journal.workflows.prepareTask(this.projectId,request);let consumed=false;
  const detail='Tên: '+request.title+'\nAgent: '+plan.agent.name+' ('+plan.agent.id+')\nRole: '+plan.agent.roleName+'\nWorkflow: '+request.workflowId+' v'+request.version+'\nWorkflow hash: '+request.workflowHash+'\n\nYêu cầu:\n'+request.requirements+'\n\nAcceptance criteria:\n'+request.acceptanceCriteria.map((c,i)=>(i+1)+'. '+c).join('\n')+'\n\nPlan SHA256: '+plan.planHash+'\nChỉ tạo task và context; không chạy agent hoặc cấp phê duyệt/merge.';
  return Object.freeze({detail,commit:()=>{if(consumed)throw Error('TASK_PLAN_CONSUMED');consumed=true;if(authority!==JSON.stringify(this.host.authorize(this.projectId)))throw Error('TASK_AUTHORITY_CHANGED');return this.#view(this.journal.workflows.commitTask(plan));}});
 }
}
