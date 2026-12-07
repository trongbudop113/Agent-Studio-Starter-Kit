import type {SQLiteExecutionJournal} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {normalizeRulesRequest,normalizeRulesEnvelope,rulesFlags} from './rules-ui.js';
import type {RulesRequest,RulesResponse} from './rules-ui.js';
export class StudioRulesService {
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly host:StudioProjectHost){}
 read(raw:RulesRequest):RulesResponse{const r=normalizeRulesRequest(raw),authority=JSON.stringify(this.host.authorize(this.projectId));let view;
  if(r.kind==='catalog')view=this.journal.rulesView.catalog(this.projectId,r.after);
  else if(r.kind==='history')view=this.journal.rulesView.history(this.projectId,r.ruleId,r.before);
  else if(r.kind==='rule')view=this.journal.rulesView.detail(this.projectId,r.ruleId,r.version);
  else if(r.kind==='parent-preview')view=this.journal.rulesView.parent(this.projectId,r.runId);
  else view=this.journal.rulesView.execution(this.projectId,r.runId,r.executionId);
  const data=normalizeRulesEnvelope({projectId:this.projectId,...rulesFlags,view},this.projectId,r);if(JSON.stringify(this.host.authorize(this.projectId))!==authority)throw Error('RULE_VIEW_STALE');return Object.freeze({requestId:r.requestId,ok:true,kind:r.kind,data});
 }
}
