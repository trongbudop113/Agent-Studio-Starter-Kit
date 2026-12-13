import type {SQLiteExecutionJournal,AgentReportRecord} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {reportsRequest,normalizeReportsData} from './reports-ui.js';
import type {ReportIndex,ReportDetail,ReportSummary,ReportsResponse} from './reports-ui.js';
type View={hash:string;record:AgentReportRecord;currentEvidence:string};
const entry=(v:View):ReportIndex=>{const r=v.record,s=r.source;return {hash:v.hash,executionId:s.executionId,runId:s.runId,taskId:s.taskId,agentId:s.agentId,agentName:s.agentName,roleId:s.roleId,roleName:s.roleName,kind:s.kind,version:r.request.version,asOf:r.observedAt,currentEvidence:v.currentEvidence,executionState:s.executionState};};
/** Host owns journal composition, project scope and current report verification. Renderer gets read projections only. */
export class StudioReportsService {
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly host:StudioProjectHost){}
 read(raw:unknown):ReportsResponse{const request=reportsRequest(raw),before=JSON.stringify(this.host.authorize(this.projectId));if(!this.journal.reports)return {requestId:request.requestId,ok:false,code:'UNAVAILABLE'};
  const reports=this.journal.reports;let data:unknown;
  if(request.kind==='run'||request.kind==='agent'){
   if(request.kind==='run'&&!this.journal.workflows.getProjectRun(this.projectId,request.runId))throw Error('REPORTS_SCOPE');
   const page=request.kind==='run'?reports.list(this.projectId,request.runId,request.after):reports.listAgent(this.projectId,request.agentId,request.after);
   data={projectId:this.projectId,items:page.items.map(v=>({cursor:v.cursor,report:entry(v)})),limited:page.limited,nextAfter:page.nextAfter};
  }else if(request.kind==='detail'){
   if(!this.journal.workflows.getProjectRun(this.projectId,request.runId))throw Error('REPORTS_SCOPE');const view=reports.get(this.projectId,request.executionId,request.version),r=view.record,s=r.source;
   if(s.runId!==request.runId||request.agentId!==null&&s.agentId!==request.agentId||view.hash!==request.hash)throw Error('REPORTS_SCOPE');
   data={projectId:this.projectId,report:entry(view),scope:r.request.scope,objective:s.objective,summary:r.request.roleOutput.summary,completed:r.request.completed,pending:r.request.pending,decisions:r.request.decisions,assumptions:r.request.assumptions,risks:r.request.risks,nextActions:r.request.nextActions,blockers:[...r.blockers],handoffNextActions:[...r.handoffNextActions],skills:s.skills,
    roleDetails:Object.entries(r.request.roleOutput.details).map(([label,value])=>({label,refs:Array.isArray(value)?value:[value]})),evidenceRefs:r.request.roleOutput.evidenceRefs,criteria:r.criteria,
    tests:r.request.tests.map(t=>({...t,verifiedStatus:r.verifiedTests.find(v=>v.testId===t.id)?.status??'NOT_RUN',verifierRef:r.verifiedTests.find(v=>v.testId===t.id)?.verifierRef??null})),
    pins:[['step',s.stepHash],['workflow',s.workflowHash],['context',s.contextHash],['input',s.inputHash],['requirements',s.requirementsHash],['decisions',s.decisionsHash],['rules',s.ruleHash],['skills',s.skillPinHash]].map(pair=>({name:pair[0]!,hash:pair[1]!})),
    artifacts:[...r.artifacts],cleanupConfirmed:r.observation.cleanupConfirmed,pendingEffects:r.observation.pendingEffects,checkpointRefs:r.observation.checkpointRefs,checkpointsLimited:r.observation.checkpointsLimited,claimAuthority:'agent-narrative',verificationAuthority:r.verificationAuthority,offerHash:r.offerHash,policyHash:r.policyHash} satisfies ReportDetail;
  }else{
   if(!this.journal.workflows.getProjectRun(this.projectId,request.runId))throw Error('REPORTS_SCOPE');const summary=reports.summary(this.projectId,request.runId);
   // Compact summary uses the same actual immutable identity as full detail. Never infer worker from run owner.
   const items=summary.items.map(i=>{let report:ReportIndex|null=null;if(i.report){const v=reports.get(this.projectId,i.executionId,i.report.version);if(v.hash!==i.report.hash||v.currentEvidence!==i.report.currentEvidence)throw Error('REPORTS_CHANGED');report=entry(v);}return {executionId:i.executionId,executionState:i.executionState,report,quality:i.report?{reportedTests:i.report.reportedTests,verifiedPassedTests:i.report.verifiedPassedTests,hasPending:i.report.hasPending,hasRisks:i.report.hasRisks,hasBlockers:i.report.hasBlockers,offerHash:i.report.offerHash}:null};});
   const review=summary.ownerReviewRecord;data={...summary,items,ownerApprovalIsSigned:false,nativeEnabled:false,mergeEnabled:false,releaseStatus:'BLOCKED',ownerReviewRecord:review?{decision:review.decision,proposalHash:review.proposalHash,artifactHash:review.artifactHash,commitHash:review.commitHash}:null} satisfies ReportSummary;
   if(JSON.stringify(reports.summary(this.projectId,request.runId))!==JSON.stringify(summary))throw Error('REPORTS_CHANGED');
  }
  const normalized=normalizeReportsData(data,this.projectId,request);if(before!==JSON.stringify(this.host.authorize(this.projectId)))throw Error('REPORTS_AUTHORITY_CHANGED');return {requestId:request.requestId,ok:true,data:normalized};
 }
}
