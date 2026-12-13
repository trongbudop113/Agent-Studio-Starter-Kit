import type {DatabaseSync} from 'node:sqlite';
import {validId} from '@agent-studio/provider-sdk';
import {isAbsolute,normalize,sep} from 'node:path';
export interface DirectoryIdentity {readonly path:string;readonly device:string;readonly inode:string}
export interface ProjectRegistration {readonly id:string;readonly name:string;readonly directory:DirectoryIdentity;readonly approvedRoot:DirectoryIdentity}
export interface WorktreeRegistration {readonly id:string;readonly projectId:string;readonly name:string;readonly directory:DirectoryIdentity}
function exact(v:unknown,keys:readonly string[]):asserts v is Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||Object.keys(v).some(k=>!keys.includes(k)))throw Error('PROJECT_SCHEMA_INVALID');}
export function projectName(v:unknown):v is string{return typeof v==='string'&&v.length>=1&&v.length<=128&&v.trim()===v&&!/[\x00-\x1f\x7f]/.test(v);}
export function directoryIdentity(v:unknown):DirectoryIdentity{exact(v,['path','device','inode']);const {path,device,inode}=v;if(typeof path!=='string'||path.length>4096||!isAbsolute(path)||normalize(path)!==path||path===sep||/[\x00-\x1f\x7f]/.test(path)||!['device','inode'].every(k=>typeof v[k]==='string'&&/^(0|[1-9][0-9]{0,29})$/.test(v[k] as string)))throw Error('PROJECT_DIRECTORY_INVALID');return Object.freeze({path,device:device as string,inode:inode as string});}
export function projectRegistration(v:unknown):ProjectRegistration{exact(v,['id','name','directory','approvedRoot']);if(!validId(v['id'])||!projectName(v['name']))throw Error('PROJECT_SCHEMA_INVALID');const directory=directoryIdentity(v['directory']),approvedRoot=directoryIdentity(v['approvedRoot']);if(directory.path!==approvedRoot.path&&!directory.path.startsWith(approvedRoot.path+sep))throw Error('PROJECT_SCOPE_DENIED');return Object.freeze({id:v['id'],name:v['name'],directory,approvedRoot});}
export function worktreeRegistration(v:unknown):WorktreeRegistration{exact(v,['id','projectId','name','directory']);if(!validId(v['id'])||!validId(v['projectId'])||!projectName(v['name']))throw Error('PROJECT_SCHEMA_INVALID');return Object.freeze({id:v['id'],projectId:v['projectId'],name:v['name'],directory:directoryIdentity(v['directory'])});}
const overlap=(a:string,b:string)=>a===b||a.startsWith(b+sep)||b.startsWith(a+sep);
/** Metadata repository only; trusted host must verify filesystem identity/current permissions. */
export class ProjectRepository {
 constructor(private readonly db:DatabaseSync,private readonly transaction:<T>(fn:()=>T)=>T){}
 get(id:string):ProjectRegistration|undefined{if(!validId(id))throw Error('PROJECT_ID_INVALID');const row=this.db.prepare('SELECT id,path,body_json FROM studio_projects WHERE id=?').get(id);if(!row)return undefined;const p=projectRegistration(JSON.parse(String(row['body_json'])));if(p.id!==row['id']||p.directory.path!==row['path'])throw Error('PROJECT_CORRUPT');return p;}
 list():readonly ProjectRegistration[]{const rows=this.db.prepare('SELECT id FROM studio_projects ORDER BY id LIMIT 257').all();if(rows.length>256)throw Error('PROJECT_LIMIT');return Object.freeze(rows.map(r=>this.get(String(r['id']))!));}
 worktrees(projectId:string):readonly WorktreeRegistration[]{if(!validId(projectId))throw Error('PROJECT_ID_INVALID');const rows=this.db.prepare('SELECT id,path,body_json FROM studio_worktrees WHERE project_id=? ORDER BY id LIMIT 101').all(projectId);if(rows.length>100)throw Error('PROJECT_WORKTREE_LIMIT');return Object.freeze(rows.map(row=>{const w=worktreeRegistration(JSON.parse(String(row['body_json'])));if(w.projectId!==projectId||w.id!==row['id']||w.directory.path!==row['path'])throw Error('PROJECT_CORRUPT');return w;}));}
 register(project:ProjectRegistration,worktrees:readonly WorktreeRegistration[]=[],expectedWorktrees?:readonly WorktreeRegistration[]):ProjectRegistration{
  const p=projectRegistration(project);if(!Array.isArray(worktrees)||worktrees.length>100)throw Error('PROJECT_WORKTREE_LIMIT');const ws=worktrees.map(worktreeRegistration);if(new Set(ws.map(w=>w.id)).size!==ws.length||new Set(ws.map(w=>w.directory.path)).size!==ws.length)throw Error('PROJECT_DUPLICATE');
  for(const w of ws)if(w.projectId!==p.id||w.directory.path!==p.directory.path&&!w.directory.path.startsWith(p.directory.path+sep))throw Error('PROJECT_SCOPE_DENIED');
  if(expectedWorktrees!==undefined&&(!Array.isArray(expectedWorktrees)||expectedWorktrees.length>100))throw Error('PROJECT_WORKTREE_LIMIT');const expected=expectedWorktrees?.map(worktreeRegistration);
  return this.transaction(()=>{
   const existing=this.get(p.id);if(existing&&JSON.stringify(existing)!==JSON.stringify(p))throw Error('PROJECT_REGISTRATION_CONFLICT');
   for(const row of this.db.prepare('SELECT id,path FROM studio_projects WHERE id<>?').all(p.id))if(overlap(String(row['path']),p.directory.path))throw Error('PROJECT_PATH_CONFLICT');
   const before=this.worktrees(p.id);if(expected&&JSON.stringify(before)!==JSON.stringify(expected))throw Error('PROJECT_IDENTITY_CHANGED');if(new Set([...before,...ws].map(w=>w.id)).size>100)throw Error('PROJECT_WORKTREE_LIMIT');
   if(!existing)this.db.prepare('INSERT INTO studio_projects(id,path,body_json) VALUES(?,?,?)').run(p.id,p.directory.path,JSON.stringify(p));
   for(const w of ws){const row=this.db.prepare('SELECT body_json FROM studio_worktrees WHERE id=? OR path=?').get(w.id,w.directory.path);if(row){if(JSON.stringify(worktreeRegistration(JSON.parse(String(row['body_json']))))!==JSON.stringify(w))throw Error('PROJECT_REGISTRATION_CONFLICT');continue;}this.db.prepare('INSERT INTO studio_worktrees(id,project_id,path,body_json) VALUES(?,?,?,?)').run(w.id,w.projectId,w.directory.path,JSON.stringify(w));}
   return this.get(p.id)!;
  });
 }
}
