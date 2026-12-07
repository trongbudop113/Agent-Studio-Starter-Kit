import {decodeReconcileRequest,operatorFailure} from '@agent-studio/studio/operator';
import {DOCUMENT_URL} from './policy.mjs';
/** Main owns confirmation and lifetime. Renderer cannot supply approval/supervisor receipts. */
export function createOperatorHandler(window,{service,dialogs,now=()=>performance.now()}){
 const contents=window.webContents;let generation=0,busy=false,active;
 const invalidate=()=>{generation++;active?.abort('document');};
 for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])contents.on(name,invalidate);window.on('closed',invalidate);
 const valid=e=>!window.isDestroyed()&&!contents.isDestroyed()&&e?.sender===contents&&e.senderFrame===contents.mainFrame&&e.senderFrame?.url===DOCUMENT_URL;
 return async(event,wire)=>{
  let request;try{if(!valid(event))throw Error();request=decodeReconcileRequest(wire);}catch{return operatorFailure(null,'INVALID_REQUEST');}
  const fail=code=>operatorFailure(request.requestId,code);if(busy)return fail('BUSY');if(!service)return fail('UNAVAILABLE');
  const epoch=generation,start=now(),frame=event.senderFrame,controller=new AbortController();busy=true;active=controller;
  const fresh=()=>epoch===generation&&now()-start<=120000&&!controller.signal.aborted&&valid(event)&&frame===contents.mainFrame;
  try{
   const existing=service.lookup(request);if(existing)return Object.freeze({requestId:request.requestId,ok:true,data:existing});
   const prepared=service.prepare(request);
   const response=await dialogs.showMessageBox(window,{type:'warning',title:'Đối soát reservation',message:'Thu hồi reservation chưa launch?',detail:prepared.detail,buttons:['Hủy','Đối soát'],defaultId:0,cancelId:0,noLink:true,normalizeAccessKeys:false});
   if(!fresh())return fail('STALE');if(response.response!==1)return fail('CANCELLED');
   const data=await prepared.commit(controller.signal,fresh);
   // A committed result stays committed even if cancellation/navigation follows.
   return Object.freeze({requestId:request.requestId,ok:true,data});
  }catch(error){const message=error instanceof Error?error.message:'';if(message==='OPERATOR_CONFLICT')return fail('CONFLICT');if(message==='OPERATOR_UNAVAILABLE'||message==='PROJECT_NOT_REGISTERED')return fail('UNAVAILABLE');if(message==='OPERATOR_BUSY')return fail('BUSY');if(['OPERATOR_STALE','WORKFLOW_RECONCILIATION_PLAN_CHANGED','WORKFLOW_RECONCILIATION_GUARD_REJECTED','WORKFLOW_RECONCILIATION_CANCELLED','WORKFLOW_RECONCILIATION_DEADLINE'].includes(message))return fail('STALE');return fail('OPERATOR_FAILED');}
  finally{if(active===controller)active=undefined;busy=false;}
 };
}
