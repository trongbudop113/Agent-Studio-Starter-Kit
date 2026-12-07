import {decodeRegistryWrite,decodeRegistryRead,registryFailure} from '@agent-studio/studio/registry-ui';
import {DOCUMENT_URL} from './policy.mjs';
/** Main owns confirmation and lifetime. Renderer cannot supply owner authority or approval references. */
export function createRegistryMutationHandler(window,{service,dialogs,now=()=>performance.now()}){
 const contents=window.webContents;let generation=0,busy=false,active;
 const invalidate=()=>{generation++;active?.abort('document');};
 for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])contents.on(name,invalidate);window.on('closed',invalidate);
 const valid=e=>!window.isDestroyed()&&!contents.isDestroyed()&&e?.sender===contents&&e.senderFrame===contents.mainFrame&&e.senderFrame?.url===DOCUMENT_URL;
 return async(event,wire)=>{
  let request;try{if(!valid(event))throw Error();request=decodeRegistryWrite(wire);}catch{return registryFailure(null,'INVALID_REQUEST');}
  const fail=code=>registryFailure(request.requestId,code);if(busy)return fail('BUSY');if(!service)return fail('UNAVAILABLE');
  const epoch=generation,start=now(),frame=event.senderFrame,controller=new AbortController();busy=true;active=controller;
  const fresh=()=>epoch===generation&&now()-start<=120000&&!controller.signal.aborted&&valid(event)&&frame===contents.mainFrame;
  try{
   const existing=service.lookup(request);if(existing)return Object.freeze({requestId:request.requestId,ok:true,data:existing});
   const prepared=service.prepare(request);
   const response=await dialogs.showMessageBox(window,{type:'warning',title:'Thay đổi Agent/Role',message:'Xác nhận thay đổi registry toàn ứng dụng?',detail:prepared.detail,buttons:['Hủy','Ghi quyết định'],defaultId:0,cancelId:0,noLink:true,normalizeAccessKeys:false});
   if(!fresh())return fail('STALE');if(response.response!==1)return fail('CANCELLED');
   const data=prepared.commit(controller.signal,fresh);
   // A committed result stays committed even if cancellation/navigation follows.
   return Object.freeze({requestId:request.requestId,ok:true,data});
  }catch(error){const m=error instanceof Error?error.message:'';if(m==='REGISTRY_UI_CONFLICT')return fail('CONFLICT');if(['REGISTRY_UI_UNAVAILABLE','PROJECT_NOT_REGISTERED','MANAGED_BINDINGS_REQUIRED'].includes(m))return fail('UNAVAILABLE');if(['REGISTRY_UI_BUSY','AGENT_BOUND','ROLE_IN_USE'].includes(m))return fail('BUSY');if(m==='REGISTRY_UI_LIMIT')return fail('LIMITS');if(['REGISTRY_UI_STALE','REGISTRY_REVISION_CONFLICT'].includes(m))return fail('STALE');return fail('REGISTRY_FAILED');}
  finally{if(active===controller)active=undefined;busy=false;}
 };
}

export function createRegistryReadHandler(window,{service}){const contents=window.webContents;return async(event,wire)=>{let request;try{if(window.isDestroyed()||contents.isDestroyed()||event?.sender!==contents||event.senderFrame!==contents.mainFrame||event.senderFrame?.url!==DOCUMENT_URL)throw Error();request=decodeRegistryRead(wire);}catch{return registryFailure(null,'INVALID_REQUEST');}if(!service)return registryFailure(request.requestId,'UNAVAILABLE');try{return service.read(request);}catch{return registryFailure(request.requestId,'REGISTRY_FAILED');}};}
