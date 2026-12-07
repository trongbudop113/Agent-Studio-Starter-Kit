import {StudioProjectHost} from '@agent-studio/studio/projects';
export function configureStudioProject(journal,projectId,{approvedRoots,registration}={}){
 const parse=(text,limit)=>{if(typeof text!=='string'||Buffer.byteLength(text)>limit)throw Error('DESKTOP_PROJECT_CONFIG_INVALID');return JSON.parse(text);};
 const host=new StudioProjectHost(journal,approvedRoots===undefined?[]:parse(approvedRoots,16384));
 if(registration!==undefined)host.register(projectId,parse(registration,32768));
 return host;
}
