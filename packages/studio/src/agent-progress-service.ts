import type {SQLiteExecutionJournal} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {normalizeProgress,operationRequest,progressRequest,soloActions} from './agent-progress.js';
import type {SoloAction,OperationRequest} from './agent-progress.js';
/** Main-owned port. No renderer controls, requests, permissions or supervisor receipts. */
export interface SoloOperationHost {
 usesJournal(journal:SQLiteExecutionJournal):boolean;
 available(runId:string,action:SoloAction):boolean;
 prepare(request:Readonly<OperationRequest>):Readonly<{detail:string;commit:(guard:()=>boolean,admissionGuard?:()=>boolean)=>Promise<void>}>;
}
export class StudioAgentProgressService {
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly projectHost:StudioProjectHost,private readonly host?:SoloOperationHost){if(host&&!host.usesJournal(journal))throw Error('SOLO_OPERATION_HOST_MISMATCH');}
 private authority(){return JSON.stringify(this.projectHost.authorize(this.projectId));}
 read(raw:unknown){const request=progressRequest(raw),authority=this.authority();if(!this.journal.skills)throw Error('PROGRESS_UNAVAILABLE');const skills=this.journal.skills.agentSummary(this.projectId,request.agentId),evaluation=this.journal.evaluations?.history(this.projectId,request.agentId)??{scope:'project',attempts:[],tracks:[]};
 const operations=(this.journal.solo?.listAgentRuns(this.projectId,request.agentId)??[]).map(run=>({runId:run.runId,revision:run.revision,actions:soloActions.map(action=>({action,available:this.host?.available(run.runId,action)===true}))}));
 const data=normalizeProgress({projectId:this.projectId,agentId:request.agentId,scope:'project',skills,evaluation,operations},this.projectId,request.agentId);if(authority!==this.authority())throw Error('PROGRESS_AUTHORITY_CHANGED');return {requestId:request.requestId,ok:true,data};}
 prepare(raw:unknown){const request=operationRequest(raw),authority=this.authority(),run=this.journal.workflows.getProjectRun(this.projectId,request.runId);if(!run||run.revision!==request.revision||!this.journal.solo?.get(run.runId))throw Error('SOLO_OPERATION_STALE');if(!this.host||!this.host.available(run.runId,request.action))return undefined;
 const before=JSON.stringify(run),plan=this.host.prepare(Object.freeze({...request}));if(typeof plan.detail!=='string'||plan.detail.length>16384||typeof plan.commit!=='function')throw Error('SOLO_OPERATION_PLAN');let consumed=false;
 const guard=()=>{if(authority!==this.authority()||JSON.stringify(this.journal.workflows.getProjectRun(this.projectId,run.runId))!==before||!this.host!.available(run.runId,request.action))throw Error('SOLO_OPERATION_STALE');return true;};guard();
 return Object.freeze({detail:'Agent: '+this.journal.solo.get(run.runId)!.agentId+'\nRun: '+run.runId+'\nAction: '+request.action+'\n'+plan.detail,commit:async()=>{if(consumed)throw Error('SOLO_OPERATION_CONSUMED');consumed=true;guard();await plan.commit(guard,()=>{if(authority!==this.authority())throw Error('SOLO_OPERATION_STALE');return true;});}});
 }
}
