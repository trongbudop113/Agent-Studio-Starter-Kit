import {decodeConfiguration} from '@agent-studio/studio/team-configuration-ui';
import {DOCUMENT_URL} from './policy.mjs';
import {watchDocument} from './document-lifetime.mjs';
export function createConfigurationHandlers(window,{service,dialogs,now=()=>performance.now()}){
 const c=window.webContents;let generation=0,busy=false,active;
 watchDocument(window,()=>{generation++;active?.abort();});
 const valid=e=>!window.isDestroyed()&&!c.isDestroyed()&&e?.sender===c&&e.senderFrame===c.mainFrame&&e.senderFrame?.url===DOCUMENT_URL;
 const fail=(r,code)=>({requestId:r?.requestId??null,ok:false,code});
 const code=e=>/STALE|CHANGED|NOT_REGISTERED|SCOPE_DENIED|IDENTITY/.test(e?.message)?'STALE':/CONFLICT/.test(e?.message)?'CONFLICT':'FAILED';
 return {read:async(e,wire)=>{let r;try{if(!valid(e))throw Error();r=decodeConfiguration(wire);if(r.kind==='save')throw Error();}catch{return fail(null,'INVALID_REQUEST');}if(!service)return fail(r,'UNAVAILABLE');try{return service.read(r);}catch(e){return fail(r,code(e));}},
 write:async(e,wire)=>{let r;try{if(!valid(e))throw Error();r=decodeConfiguration(wire);if(r.kind!=='save')throw Error();}catch{return fail(null,'INVALID_REQUEST');}if(!service)return fail(r,'UNAVAILABLE');if(busy)return fail(r,'BUSY');
  const epoch=generation,frame=e.senderFrame,start=now(),controller=new AbortController();busy=true;active=controller;
  const fresh=()=>valid(e)&&frame===c.mainFrame&&generation===epoch&&!controller.signal.aborted&&now()-start<=120000;
  const timer=setTimeout(()=>controller.abort(),120000);
  try{const old=service.lookup(r);if(old)return {requestId:r.requestId,ok:true,data:old};const plan=service.prepare(r);const answer=await dialogs.showMessageBox(window,{type:'question',title:'Agent team configuration',message:'Xác nhận lưu cấu hình đội / Save team configuration?',detail:plan.detail,buttons:['Hủy / Cancel','Lưu / Save'],defaultId:0,cancelId:0,noLink:true});if(!fresh())return fail(r,'STALE');if(answer.response!==1)return fail(r,'CANCELLED');return {requestId:r.requestId,ok:true,data:plan.commit(controller.signal,fresh)};}catch(e){return fail(r,code(e));}finally{clearTimeout(timer);if(active===controller)active=undefined;busy=false;}
 }};
}
