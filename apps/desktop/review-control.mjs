import {decodeReviewRequest,reviewFailure} from '@agent-studio/studio/review-control';
import {DOCUMENT_URL} from './policy.mjs';
/** Main owns confirmation and lifetime. Renderer cannot supply owner authority or approval references. */
export function createReviewHandler(window,{service,dialogs,now=()=>performance.now()}){
 const contents=window.webContents;let generation=0,busy=false,active;
 const invalidate=()=>{generation++;active?.abort('document');};
 for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])contents.on(name,invalidate);window.on('closed',invalidate);
 const valid=e=>!window.isDestroyed()&&!contents.isDestroyed()&&e?.sender===contents&&e.senderFrame===contents.mainFrame&&e.senderFrame?.url===DOCUMENT_URL;
 return async(event,wire)=>{
  let request;try{if(!valid(event))throw Error();request=decodeReviewRequest(wire);}catch{return reviewFailure(null,'INVALID_REQUEST');}
  const fail=code=>reviewFailure(request.requestId,code);if(busy)return fail('BUSY');if(!service)return fail('UNAVAILABLE');
  const epoch=generation,start=now(),frame=event.senderFrame,controller=new AbortController();busy=true;active=controller;
  const fresh=()=>epoch===generation&&now()-start<=120000&&!controller.signal.aborted&&valid(event)&&frame===contents.mainFrame;
  try{
   const existing=service.lookup(request);if(existing)return Object.freeze({requestId:request.requestId,ok:true,data:existing});
   const prepared=service.prepare(request);
   const response=await dialogs.showMessageBox(window,{type:'warning',title:'Quyết định phân tích',message:request.decision==='approved'?'Phê duyệt proposal phân tích này?':'Từ chối proposal phân tích này?',detail:prepared.detail,buttons:['Hủy','Ghi quyết định'],defaultId:0,cancelId:0,noLink:true,normalizeAccessKeys:false});
   if(!fresh())return fail('STALE');if(response.response!==1)return fail('CANCELLED');
   const data=prepared.commit(controller.signal,fresh);
   // A committed result stays committed even if cancellation/navigation follows.
   return Object.freeze({requestId:request.requestId,ok:true,data});
  }catch(error){const message=error instanceof Error?error.message:'';if(['WORKFLOW_ANALYSIS_CONFLICT','WORKFLOW_EVENT_ID_CONFLICT'].includes(message))return fail('CONFLICT');if(['REVIEW_UNAVAILABLE','PROJECT_NOT_REGISTERED'].includes(message))return fail('UNAVAILABLE');if(message==='REVIEW_BUSY')return fail('BUSY');if(['REVIEW_STALE','WORKFLOW_ANALYSIS_STALE','WORKFLOW_REVISION_CONFLICT','WORKFLOW_APPROVAL_MISMATCH'].includes(message))return fail('STALE');return fail('REVIEW_FAILED');}
  finally{if(active===controller)active=undefined;busy=false;}
 };
}
