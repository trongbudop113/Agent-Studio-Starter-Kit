import {decodeTaskCreateRequest,taskCreationFailure} from '@agent-studio/studio/task-creation';
import {DOCUMENT_URL} from './policy.mjs';
export function createTaskCreationHandler(window,{service,dialogs,now=()=>performance.now()}){
 const contents=window.webContents;let generation=0,busy=false;
 for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])contents.on(name,()=>generation++);
 window.on('closed',()=>generation++);
 const valid=e=>!window.isDestroyed()&&!contents.isDestroyed()&&e?.sender===contents&&e.senderFrame===contents.mainFrame&&e.senderFrame?.url===DOCUMENT_URL;
 return async(event,wire)=>{
  let request;try{if(!valid(event))throw Error();request=decodeTaskCreateRequest(wire);}catch{return taskCreationFailure(null,'INVALID_REQUEST');}
  const fail=code=>taskCreationFailure(request.requestId,code);if(busy)return fail('BUSY');if(!service)return fail('UNAVAILABLE');
  const epoch=generation,start=now(),frame=event.senderFrame;busy=true;
  try{
   const existing=service.lookup(request);if(existing)return Object.freeze({requestId:request.requestId,ok:true,data:existing});
   const prepared=service.prepare(request);
   const answer=await dialogs.showMessageBox(window,{type:'question',title:'Tạo task',message:'Lưu task mới và context yêu cầu?',detail:prepared.detail,buttons:['Hủy','Tạo task'],defaultId:0,cancelId:0,noLink:true,normalizeAccessKeys:false});
   if(epoch!==generation||now()-start>120000||!valid(event)||frame!==contents.mainFrame)return fail('STALE');
   if(answer.response!==1)return fail('CANCELLED');
   // Current directory authority and SQL plan pins revalidate synchronously here.
   return Object.freeze({requestId:request.requestId,ok:true,data:prepared.commit()});
  }catch(error){return fail(error instanceof Error&&error.message==='TASK_REQUEST_ID_CONFLICT'?'CONFLICT':'CREATE_FAILED');}finally{busy=false;}
 };
}
