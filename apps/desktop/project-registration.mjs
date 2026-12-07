import {decodeProjectRegistrationRequest,registrationFailure} from '@agent-studio/studio/project-registration';
import {normalizeStudioProjectView} from '@agent-studio/studio';
import {DOCUMENT_URL} from './policy.mjs';
/** Main-only dialogs are supplied by Electron, never by IPC or environment configuration. */
export function createProjectRegistrationHandler(window,{projectId,host,dialogs,now=()=>performance.now()}){
 const contents=window.webContents;let generation=0,busy=false;
 const invalidate=()=>{generation++;};
 for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])contents.on(name,invalidate);
 window.on('closed',invalidate);
 const sourceValid=event=>!window.isDestroyed()&&!contents.isDestroyed()&&event?.sender===contents&&event.senderFrame===contents.mainFrame&&event.senderFrame?.url===DOCUMENT_URL;
 return async(event,wire)=>{
  let request;try{if(!sourceValid(event))throw Error();request=decodeProjectRegistrationRequest(wire);}catch{return registrationFailure(null,'INVALID_REQUEST');}
  const fail=code=>registrationFailure(request.requestId,code);
  if(busy)return fail('BUSY');
  try{if(!host||!host.canRegister(projectId)||host.view(projectId).registration!=='unregistered')return fail('UNAVAILABLE');}catch{return fail('REGISTRATION_FAILED');}
  const epoch=generation,start=now(),frame=event.senderFrame;busy=true;
  const fresh=()=>epoch===generation&&now()-start<=120000&&sourceValid(event)&&frame===contents.mainFrame&&host.view(projectId).registration==='unregistered';
  try{
   const choice=await dialogs.showOpenDialog(window,{title:'Chọn thư mục project đã được cấp quyền',buttonLabel:'Chọn project',properties:['openDirectory','dontAddToRecent'],securityScopedBookmarks:false});
   if(!fresh())return fail('STALE');
   if(choice.canceled)return fail('CANCELLED');
   if(!Array.isArray(choice.filePaths)||choice.filePaths.length!==1)throw Error();
   const prepared=host.prepareRegistration(projectId,{name:request.name,path:choice.filePaths[0],worktrees:[]});
   const confirmation=await dialogs.showMessageBox(window,{type:'question',title:'Đăng ký project',message:'Lưu đăng ký thư mục project?',detail:'Tên: '+prepared.name+'\nThư mục: '+prepared.path+'\n\nChỉ lưu metadata cho project hiện tại. Không cấp quyền chạy agent, xác minh Git hoặc merge.',buttons:['Hủy','Đăng ký'],defaultId:0,cancelId:0,noLink:true,normalizeAccessKeys:false});
   if(!fresh())return fail('STALE');
   if(confirmation.response!==1)return fail('CANCELLED');
   // No await between the final source check, identity revalidation and atomic insert.
   prepared.commit();
   const data=normalizeStudioProjectView(host.view(projectId),projectId);
   if(data.registration!=='registered')return fail('REGISTRATION_FAILED');
   return Object.freeze({requestId:request.requestId,ok:true,data});
  }catch{return fail('REGISTRATION_FAILED');}finally{busy=false;}
 };
}
