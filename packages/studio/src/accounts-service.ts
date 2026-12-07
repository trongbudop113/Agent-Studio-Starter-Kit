import type {SQLiteExecutionJournal} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {normalizeAccountsRequest,normalizeAccountsCatalog,normalizeAccountDetail} from './accounts-ui.js';
import type {AccountsRequest,AccountsResponse} from './accounts-ui.js';
export class StudioAccountsService {
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly host:StudioProjectHost){}
 read(raw:AccountsRequest):AccountsResponse{const r=normalizeAccountsRequest(raw),authority=JSON.stringify(this.host.authorize(this.projectId)),flags={projectId:this.projectId,scope:'global',nativeEnabled:false,mergeEnabled:false,authActions:'unavailable'};let result:AccountsResponse;
  if(r.kind==='catalog')result=Object.freeze({requestId:r.requestId,ok:true,kind:'catalog',data:normalizeAccountsCatalog({...flags,...this.journal.accountsView.catalog(r.after)},this.projectId,r)});
  else result=Object.freeze({requestId:r.requestId,ok:true,kind:'account',data:normalizeAccountDetail({...flags,...this.journal.accountsView.detail(r.accountId)},this.projectId,r.accountId)});
  if(JSON.stringify(this.host.authorize(this.projectId))!==authority)throw Error('ACCOUNT_VIEW_STALE');return result;
 }
}
