import {decodeStudioRequest} from '@agent-studio/studio';
export const DOCUMENT_URL='studio-app://ui/index.html';
export const ASSETS=Object.freeze({'/index.html':'text/html; charset=utf-8','/renderer.js':'text/javascript; charset=utf-8','/style.css':'text/css; charset=utf-8'});
export const CSP="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'none'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
export function assetPath(url,method='GET'){
 if(method!=='GET'||typeof url!=='string')return null;
 for(const path of Object.keys(ASSETS))if(url===`studio-app://ui${path}`)return path;
 return null;
}
export function createReadHandler(window,service){
 return (event,wire)=>{
  try{
   if(window.isDestroyed()||event.sender!==window.webContents||event.sender.isDestroyed()||event.senderFrame!==window.webContents.mainFrame||event.senderFrame.url!==DOCUMENT_URL)return {requestId:null,ok:false,code:'INVALID_REQUEST'};
   const request=decodeStudioRequest(wire);
   return service.handle(request);
  }catch{return {requestId:null,ok:false,code:'INVALID_REQUEST'};}
 };
}
export function fenceSession(session){
 session.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
 session.setPermissionCheckHandler(()=>false);
 session.webRequest.onBeforeRequest((details,callback)=>callback({cancel:assetPath(details.url,details.method)===null}));
 session.on('will-download',(event,item)=>{event.preventDefault();item.cancel();});
}
