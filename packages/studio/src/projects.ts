import {createHash} from 'node:crypto';
import {lstatSync,realpathSync} from 'node:fs';
import {isAbsolute,normalize,dirname,sep} from 'node:path';
import {homedir} from 'node:os';
import type {SQLiteExecutionJournal,DirectoryIdentity,ProjectRegistration,WorktreeRegistration} from '@agent-studio/database';
import {validId} from '@agent-studio/provider-sdk';
import type {StudioProjectView} from './index.js';
const sensitive=new Set(['.codex','.claude','.gemini','.ssh','.aws','.gnupg','.config','.git']);
const within=(path:string,root:string)=>path===root||path.startsWith(root+sep);
function textPath(path:unknown):asserts path is string{if(typeof path!=='string'||!isAbsolute(path)||normalize(path)!==path||path.length>4096||path===sep||/[\x00-\x1f\x7f]/.test(path)||path.split(sep).some(p=>sensitive.has(p))||path===homedir()||['/Users','/private','/private/tmp','/tmp','/etc','/var','/usr','/System','/Library','/Applications','/Volumes'].includes(path))throw Error('PROJECT_PATH_DENIED');}
function inspect(path:string,root:string):DirectoryIdentity{
 textPath(path);if(!within(path,root))throw Error('PROJECT_SCOPE_DENIED');const owner=process.getuid?.();if(owner===undefined)throw Error('PROJECT_PERMISSION_UNAVAILABLE');
 for(let cursor=path;;cursor=dirname(cursor)){const stat=lstatSync(cursor,{bigint:true});if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('PROJECT_PATH_DENIED');if(within(cursor,root)&&(stat.uid!==BigInt(owner)||(stat.mode&0o022n)!==0n))throw Error('PROJECT_PERMISSION_DENIED');if(dirname(cursor)===cursor)break;}
 if(realpathSync(path)!==path)throw Error('PROJECT_PATH_DENIED');const stat=lstatSync(path,{bigint:true});return Object.freeze({path,device:String(stat.dev),inode:String(stat.ino)});
}
const same=(a:DirectoryIdentity,b:DirectoryIdentity)=>a.path===b.path&&a.device===b.device&&a.inode===b.inode;
const unavailable=(projectId:string):StudioProjectView=>Object.freeze({projectId,registration:'unavailable',name:null,worktrees:Object.freeze([])});
function exact(v:unknown,keys:string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k))||Object.keys(v).length!==keys.length)throw Error('PROJECT_SCHEMA_INVALID');}
/** Main-only trusted filesystem metadata service. Never reads repository/auth file contents. */
export class StudioProjectHost {
 readonly #journal:SQLiteExecutionJournal;readonly #roots:ReadonlyMap<string,DirectoryIdentity>;
 constructor(journal:SQLiteExecutionJournal,approvedRoots:readonly string[]){if(!Array.isArray(approvedRoots)||approvedRoots.length>32||new Set(approvedRoots).size!==approvedRoots.length)throw Error('PROJECT_ROOTS_INVALID');this.#journal=journal;this.#roots=new Map(approvedRoots.map(path=>{textPath(path);return [path,inspect(path,path)];}));}
 #root(path:string):DirectoryIdentity{const match=[...this.#roots.values()].filter(r=>within(path,r.path)).sort((a,b)=>b.path.length-a.path.length)[0];if(!match||!same(match,inspect(match.path,match.path)))throw Error('PROJECT_ROOT_REVOKED');return match;}
 #validate(project:ProjectRegistration):readonly WorktreeRegistration[]{const root=this.#roots.get(project.approvedRoot.path);if(!root||!same(root,project.approvedRoot)||!same(root,inspect(root.path,root.path))||!same(project.directory,inspect(project.directory.path,root.path)))throw Error('PROJECT_ROOT_REVOKED');const trees=this.#journal.projects.worktrees(project.id);for(const tree of trees)if(tree.projectId!==project.id||!within(tree.directory.path,project.directory.path)||!same(tree.directory,inspect(tree.directory.path,root.path)))throw Error('PROJECT_WORKTREE_UNAVAILABLE');return trees;}
 assertHostToolPath(path:string):void{if(!isAbsolute(path)||normalize(path)!==path||[...this.#roots.keys()].some(root=>within(path,root)||within(root,path)))throw Error('PROJECT_HOST_TOOL_SCOPE');}
 canRegister(projectId:string):boolean{try{if(!validId(projectId)||this.#journal.projects.get(projectId))return false;return [...this.#roots.values()].some(root=>{try{return same(root,inspect(root.path,root.path));}catch{return false;}});}catch{return false;}}
 prepareRegistration(projectId:string,source:unknown,expectedWorktrees?:readonly WorktreeRegistration[]):Readonly<{name:string;path:string;commit:()=>ProjectRegistration}>{
  if(!validId(projectId))throw Error('PROJECT_ID_INVALID');exact(source,['name','path','worktrees']);const input={...source};if(typeof input['name']!=='string'||input['name'].length<1||input['name'].length>128||input['name'].trim()!==input['name']||/[\x00-\x1f\x7f]/.test(input['name']))throw Error('PROJECT_SCHEMA_INVALID');if(!Array.isArray(input['worktrees'])||input['worktrees'].length>100)throw Error('PROJECT_SCHEMA_INVALID');textPath(input['path']);const root=this.#root(input['path']),directory=inspect(input['path'],root.path),project={id:projectId,name:input['name'] as string,directory,approvedRoot:root};
  const worktrees=input['worktrees'].map(raw=>{exact(raw,['id','name','path']);const w={...raw};textPath(w['path']);if(!within(w['path'],directory.path))throw Error('PROJECT_SCOPE_DENIED');return {id:w['id'] as string,name:w['name'] as string,projectId,directory:inspect(w['path'],root.path)};});
  const existing=this.#journal.projects.get(projectId);if(existing)this.#validate(existing);
  let consumed=false;
  return Object.freeze({name:project.name,path:directory.path,commit:()=>{
   if(consumed)throw Error('PROJECT_REGISTRATION_CONSUMED');consumed=true;
   const currentRoot=this.#root(directory.path);if(!same(root,currentRoot)||!same(directory,inspect(directory.path,root.path)))throw Error('PROJECT_IDENTITY_CHANGED');
   for(const tree of worktrees)if(!same(tree.directory,inspect(tree.directory.path,root.path)))throw Error('PROJECT_IDENTITY_CHANGED');
   const current=this.#journal.projects.get(projectId);if(current)this.#validate(current);
   return this.#journal.projects.register(project,worktrees,expectedWorktrees);
  }});
 }
 register(projectId:string,source:unknown):ProjectRegistration{return this.prepareRegistration(projectId,source).commit();}
 #worktreeId(projectId:string,requestId:string):string{if(!validId(projectId)||!validId(requestId))throw Error('PROJECT_ID_INVALID');return 'desktop-wt-'+createHash('sha256').update(JSON.stringify([projectId,requestId])).digest('hex');}
 lookupWorktree(projectId:string,requestId:string,name:string):string|undefined{this.authorize(projectId);const id=this.#worktreeId(projectId,requestId),tree=this.#journal.projects.worktrees(projectId).find(w=>w.id===id);if(tree&&tree.name!==name)throw Error('WORKTREE_REQUEST_CONFLICT');return tree?.id;}
 prepareWorktree(projectId:string,requestId:string,name:string,path:string){
  const project=this.authorize(projectId),id=this.#worktreeId(projectId,requestId),expected=this.#journal.projects.worktrees(projectId),before=JSON.stringify(expected);textPath(path);
  if(!path.startsWith(project.directory.path+sep))throw Error('PROJECT_SCOPE_DENIED');
  const prepared=this.prepareRegistration(projectId,{name:project.name,path:project.directory.path,worktrees:[{id,name,path}]},expected);let consumed=false;
  return Object.freeze({name,path,worktreeId:id,commit:()=>{if(consumed)throw Error('PROJECT_REGISTRATION_CONSUMED');consumed=true;
   if(JSON.stringify(this.authorize(projectId))!==JSON.stringify(project)||JSON.stringify(this.#journal.projects.worktrees(projectId))!==before)throw Error('PROJECT_IDENTITY_CHANGED');
   prepared.commit();return id;
  }});
 }
 authorize(projectId:string):ProjectRegistration{if(!validId(projectId))throw Error('PROJECT_ID_INVALID');const project=this.#journal.projects.get(projectId);if(!project)throw Error('PROJECT_NOT_REGISTERED');this.#validate(project);return project;}
 authorizeWorktree(projectId:string,worktreeId:string):WorktreeRegistration{if(!validId(worktreeId))throw Error('PROJECT_WORKTREE_INVALID');const project=this.authorize(projectId),tree=this.#validate(project).find(w=>w.id===worktreeId);if(!tree)throw Error('PROJECT_WORKTREE_NOT_REGISTERED');return tree;}
 view(projectId:string):StudioProjectView{if(!validId(projectId))throw Error('PROJECT_ID_INVALID');try{const project=this.#journal.projects.get(projectId);if(!project)return Object.freeze({projectId,registration:'unregistered',name:null,worktrees:Object.freeze([])});const worktrees=this.#validate(project);return Object.freeze({projectId,registration:'registered',name:project.name,worktrees:Object.freeze(worktrees.map(w=>Object.freeze({id:w.id,name:w.name})))});}catch{return unavailable(projectId);}}
}
