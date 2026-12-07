import {decodeLifecycleWrite,decodeLifecycleRead,lifecycleFailure} from '@agent-studio/studio/rule-lifecycle-ui';
import {DOCUMENT_URL} from './policy.mjs';
/** Main owns confirmation and lifetime. Renderer cannot supply owner authority or approval references. */
export function createRuleLifecycleMutationHandler(window,{service,dialogs,now=()=>performance.now()}){
 const contents=window.webContents;let generation=0,busy=false,active;
 const invalidate=()=>{generation++;active?.abort('document');};
 for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])contents.on(name,invalidate);window.on('closed',invalidate);
 const valid=e=>!window.isDestroyed()&&!contents.isDestroyed()&&e?.sender===contents&&e.senderFrame===contents.mainFrame&&e.senderFrame?.url===DOCUMENT_URL;
 return async(event,wire)=>{
  let request;try{if(!valid(event))throw Error();request=decodeLifecycleWrite(wire);}catch{return lifecycleFailure(null,'INVALID_REQUEST');}
  const fail=code=>lifecycleFailure(request.requestId,code);if(busy)return fail('BUSY');if(!service)return fail('UNAVAILABLE');
  const epoch=generation,start=now(),frame=event.senderFrame,controller=new AbortController();busy=true;active=controller;
  const fresh=()=>epoch===generation&&now()-start<=120000&&!controller.signal.aborted&&valid(event)&&frame===contents.mainFrame;
  try{
   const existing=service.lookup(request);if(existing)return Object.freeze({requestId:request.requestId,ok:true,data:existing});
   const prepared=service.prepare(request);
   const response=await dialogs.showMessageBox(window,{type:'warning',title:'Thay đổi Rules',message:'Xác nhận quyết định rule theo scope và nội dung bên dưới?',detail:prepared.detail,buttons:['Hủy','Ghi quyết định'],defaultId:0,cancelId:0,noLink:true,normalizeAccessKeys:false});
   if(!fresh())return fail('STALE');if(response.response!==1)return fail('CANCELLED');
   const data=prepared.commit(controller.signal,fresh);
   // A committed result stays committed even if cancellation/navigation follows.
   return Object.freeze({requestId:request.requestId,ok:true,data});
  }catch(error){const m=error instanceof Error?error.message:'';if(m==='RULE_UI_CONFLICT')return fail('CONFLICT');if(['RULE_UI_UNAVAILABLE','PROJECT_NOT_REGISTERED','MANAGED_BINDINGS_REQUIRED'].includes(m))return fail('UNAVAILABLE');if(['RULE_UI_STALE','RULE_REVISION_CONFLICT','RULE_DRAFT_DECIDED'].includes(m))return fail('STALE');return fail('RULE_FAILED');}
  finally{if(active===controller)active=undefined;busy=false;}
 };
}

export function createRuleLifecycleReadHandler(window,{service}){const c=window.webContents;return async(e,wire)=>{let r;try{if(window.isDestroyed()||c.isDestroyed()||e?.sender!==c||e.senderFrame!==c.mainFrame||e.senderFrame?.url!==DOCUMENT_URL)throw Error();r=decodeLifecycleRead(wire);}catch{return lifecycleFailure(null,'INVALID_REQUEST');}if(!service)return lifecycleFailure(r.requestId,'UNAVAILABLE');try{return service.read(r);}catch{return lifecycleFailure(r.requestId,'RULE_FAILED');}};}
