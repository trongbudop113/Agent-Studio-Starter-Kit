import type {SQLiteExecutionJournal,RegistryPlan} from '@agent-studio/database';
import type {StudioProjectHost} from './projects.js';
import {normalizeRegistryMutation,normalizeRegistryRead,normalizeRegistryCatalog,normalizeAgentDetail,normalizeRegistryReceipt} from './registry-ui.js';
import type {RegistryReadRequest,RegistryMutation} from './registry-ui.js';
export interface StudioRegistryHost {readonly authorize:(plan:RegistryPlan)=>boolean}
/** Global metadata permission is distinct from project path admission. */
export class StudioRegistryService {
 readonly #authorize:StudioRegistryHost['authorize']|undefined;
 constructor(private readonly journal:SQLiteExecutionJournal,private readonly projectId:string,private readonly host:StudioProjectHost,driver?:StudioRegistryHost){const authorize=driver?.authorize;if(driver&&typeof authorize!=='function')throw Error('REGISTRY_UI_INVALID');this.#authorize=authorize;}
 read(raw:RegistryReadRequest){const r=normalizeRegistryRead(raw);this.host.authorize(this.projectId);let data;
  if(r.kind==='catalog')data=normalizeRegistryCatalog({projectId:this.projectId,...this.journal.registryManagement.catalog(r.roleAfter,r.agentAfter),writeCapability:this.#authorize?'configured':'unavailable',nativeEnabled:false,mergeEnabled:false},this.projectId,r);
  else data=normalizeAgentDetail(this.journal.registryManagement.detail(this.projectId,r.agentId),this.projectId,r.agentId);
  this.host.authorize(this.projectId);return Object.freeze({requestId:r.requestId,ok:true as const,kind:r.kind,data});
 }
 lookup(raw:RegistryMutation){const request=normalizeRegistryMutation(raw);this.host.authorize(this.projectId);const receipt=this.journal.registryManagement.receipt(this.projectId,request);return receipt?normalizeRegistryReceipt(receipt,this.projectId,request):undefined;}
 prepare(raw:RegistryMutation){const request=normalizeRegistryMutation(raw),authorize=this.#authorize;if(!authorize)throw Error('REGISTRY_UI_UNAVAILABLE');const authority=JSON.stringify(this.host.authorize(this.projectId)),plan=this.journal.registryManagement.plan(this.projectId,request);let consumed=false;
  const detail='Phạm vi: REGISTRY TOÀN ỨNG DỤNG\nThao tác: '+request.entity+' / '+request.action+'\nTên: '+(request.name??plan.target?.name)+'\nID: '+(request.id??'(mới)')+' · Revision: '+request.revision+'\nRole: '+(request.roleId??'Không đổi/không áp dụng')+'\nPlan SHA256: '+plan.planHash+'\n\nCó thể ảnh hưởng các project dùng chung registry. Chỉ thay metadata; không đổi account/binding, context/rules hoặc workflow đã pin; không chạy agent, native hoặc merge. Xóa là lưu trữ mềm.';
  return Object.freeze({detail,commit:(signal:AbortSignal,guard:()=>boolean)=>{if(consumed)throw Error('REGISTRY_UI_CONSUMED');consumed=true;const check=()=>{if(signal.aborted||guard()!==true||JSON.stringify(this.host.authorize(this.projectId))!==authority)throw Error('REGISTRY_UI_STALE');return true;};check();const accepted:unknown=authorize(plan);if(accepted!==true){if(accepted instanceof Promise)void accepted.catch(()=>{});throw Error('REGISTRY_UI_UNAVAILABLE');}check();return normalizeRegistryReceipt(this.journal.registryManagement.commit(this.projectId,request,plan.planHash,check),this.projectId,request);}});
 }
}
