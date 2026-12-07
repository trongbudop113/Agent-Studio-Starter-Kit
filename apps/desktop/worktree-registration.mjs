import {decodeWorktreeRequest,worktreeFailure} from '@agent-studio/studio/worktree-registration';
import {normalizeStudioProjectView} from '@agent-studio/studio';
import {DOCUMENT_URL} from './policy.mjs';
export function createWorktreeHandler(window,{projectId,host,dialogs,now=()=>performance.now()}){
 const contents=window.webContents;let generation=0,busy=false;
 const invalidate=()=>generation++;for(const name of ['did-start-navigation','did-navigate-in-page','render-process-gone','destroyed'])contents.on(name,invalidate);window.on('closed',invalidate);
 const valid=e=>!window.isDestroyed()&&!contents.isDestroyed()&&e?.sender===contents&&e.senderFrame===contents.mainFrame&&e.senderFrame?.url===DOCUMENT_URL;
 return async(event,wire)=>{let request;try{if(!valid(event))throw Error();request=decodeWorktreeRequest(wire);}catch{return worktreeFailure(null,'INVALID_REQUEST');}
 const fail=code=>worktreeFailure(request.requestId,code);if(busy)return fail('BUSY');if(!host)return fail('UNAVAILABLE');const epoch=generation,start=now(),frame=event.senderFrame;busy=true;
 const fresh=()=>epoch===generation&&now()-start<=120000&&valid(event)&&frame===contents.mainFrame;
 const result=id=>Object.freeze({requestId:request.requestId,ok:true,data:Object.freeze({project:normalizeStudioProjectView(host.view(projectId),projectId),worktreeId:id})});
 try{
  if(host.view(projectId).registration!=='registered')return fail('UNAVAILABLE');const existing=host.lookupWorktree(projectId,request.requestId,request.name);if(existing)return result(existing);if(host.view(projectId).worktrees.length>=100)return fail('UNAVAILABLE');
  const choice=await dialogs.showOpenDialog(window,{title:'Chọn thư mục worktree hiện có',buttonLabel:'Chọn thư mục',properties:['openDirectory','dontAddToRecent'],securityScopedBookmarks:false});if(!fresh())return fail('STALE');if(choice.canceled)return fail('CANCELLED');if(!Array.isArray(choice.filePaths)||choice.filePaths.length!==1)throw Error();
  const prepared=host.prepareWorktree(projectId,request.requestId,request.name,choice.filePaths[0]);
  const confirmation=await dialogs.showMessageBox(window,{type:'question',title:'Đăng ký thư mục worktree',message:'Lưu thư mục worktree hiện có?',detail:'Mã yêu cầu: '+request.requestId+'\nTên: '+prepared.name+'\nThư mục: '+prepared.path+'\n\nChỉ lưu metadata trong project hiện tại. Không tạo/xác minh Git worktree, không chạy agent, không merge.',buttons:['Hủy','Đăng ký'],defaultId:0,cancelId:0,noLink:true,normalizeAccessKeys:false});if(!fresh())return fail('STALE');if(confirmation.response!==1)return fail('CANCELLED');
  return result(prepared.commit());
 }catch(error){return fail(error?.message==='WORKTREE_REQUEST_CONFLICT'?'CONFLICT':error?.message==='PROJECT_IDENTITY_CHANGED'?'STALE':'REGISTRATION_FAILED');}finally{busy=false;}
 };
}
