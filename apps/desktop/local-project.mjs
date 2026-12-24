import {StudioProjectHost} from '@agent-studio/studio/projects';
import {homedir} from 'node:os';
import {sep} from 'node:path';

// Standalone only. Paths come from the native picker, never the renderer.
// Restore only a single exact registration. StudioProjectHost rechecks device/inode.
export function localProject(journal,id){
  const existing=journal.projects.get(id);
  const allowed=p=>p.startsWith(homedir()+sep)&&!p.split(sep).some(x=>x.startsWith('.'))&&
    !p.startsWith(homedir()+'/Library/')&&p!==homedir()+'/Library'&&p.split(sep).length>=5;
  let host=new StudioProjectHost(journal,[]);
  if(existing&&existing.directory.path===existing.approvedRoot.path&&allowed(existing.directory.path)){
    try{host=new StudioProjectHost(journal,[existing.directory.path]);}catch{/* revoked */}
  }
  return new Proxy(host,{get(_,key){
    if(key==='canRegister')return project=>project===id&&!journal.projects.get(id);
    if(key==='prepareRegistration')return (project,input)=>{
      if(project!==id||journal.projects.get(id)||!allowed(input.path)||input.worktrees.length)throw Error('LOCAL_SCOPE');
      const next=new StudioProjectHost(journal,[input.path]);
      const plan=next.prepareRegistration(id,input);
      return {...plan,commit(){
        if(journal.projects.get(id))throw Error('LOCAL_STALE');
        const registered=plan.commit();host=next;return registered;
      }};
    };
    const value=host[key];return typeof value==='function'?value.bind(host):value;
  }});
}
