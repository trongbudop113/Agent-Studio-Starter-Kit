import {compareGitText} from './git-diff.js';
import {blockedGitDiff} from './git-diff-contract.js';
import type {StudioGitDiff} from './git-diff-contract.js';
import {GitPack} from './git-pack.js';
/** Trusted host composition. No repository config, refs, hooks or Git executable involved. */
import {openSync,closeSync,fstatSync,readFileSync,constants,lstatSync,realpathSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {dirname,resolve,sep,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {collectGitSnapshot,GitSnapshotReview} from './git.js';
import {blockedGitReview,normalizeGitReview} from './git-contract.js';
import type {GitReviewBinding,StudioGitReview,StudioGitReviewReader} from './git-contract.js';
import type {StudioProjectHost} from './projects.js';
const sha=(bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex');
const overlap=(a:string,b:string)=>a===b||a.startsWith(b+sep)||b.startsWith(a+sep);
const packageBinary=fileURLToPath(new URL('./native/git-object-reader',import.meta.url));
export class GitDescriptorReview implements StudioGitReviewReader {
 readonly #projectId:string;readonly #runId:string|null;readonly #base:string;readonly #host:StudioProjectHost;readonly #binary:string;readonly #hash:string;readonly #worktreeId:string|undefined;#hasInvoked=false;
 constructor(host:StudioProjectHost,options:{projectId:string;baseCommit:string;helperPath:string;helperSha256:string;runId?:string;worktreeId?:string}){
  const x={...options};if(Object.keys(x).some(k=>!['projectId','baseCommit','helperPath','helperSha256','runId','worktreeId'].includes(k))||typeof x.projectId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(x.projectId)||typeof x.baseCommit!=='string'||!/^[a-f0-9]{40}$/.test(x.baseCommit)||typeof x.helperSha256!=='string'||!/^[a-f0-9]{64}$/.test(x.helperSha256)||!isAbsolute(x.helperPath)||resolve(x.helperPath)!==x.helperPath||x.worktreeId!==undefined&&(typeof x.worktreeId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(x.worktreeId))||x.runId!==undefined&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(x.runId))throw Error('GIT_READER_CONFIG_INVALID');
  this.#host=host;this.#projectId=x.projectId;this.#runId=x.runId??null;this.#base=x.baseCommit;this.#binary=x.helperPath;this.#hash=x.helperSha256;this.#worktreeId=x.worktreeId;
 }
 #binaryFd(approvedRootPath:string):number{
  if(process.platform!=='darwin'||overlap(approvedRootPath,this.#binary))throw Error('GIT_READER_HOST_INVALID');
  // Host installation is trusted application code and must be outside the repository authority.
  for(let path=dirname(this.#binary);;path=dirname(path)){const s=lstatSync(path);if(!s.isDirectory()||s.isSymbolicLink()||(s.mode&0o022)!==0&&path!=='/private/tmp'||s.uid!==0&&s.uid!==process.getuid?.())throw Error('GIT_READER_HOST_INVALID');if(dirname(path)===path)break;}
  if(realpathSync(this.#binary)!==this.#binary)throw Error('GIT_READER_HOST_INVALID');
  const fd=openSync(this.#binary,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);try{const s=fstatSync(fd);if(!s.isFile()||s.nlink!==1||s.size>1048576||(s.mode&0o022)!==0||!(s.mode&0o100)||s.uid!==process.getuid?.()||sha(readFileSync(fd))!==this.#hash)throw Error('GIT_READER_BINARY_CHANGED');return fd;}catch(error){closeSync(fd);throw error;}
 }
 review(binding:GitReviewBinding):StudioGitReview{
  binding={...binding};blockedGitReview(binding,'invalid-snapshot');if(binding.projectId!==this.#projectId||this.#runId!==null&&binding.runId!==this.#runId)return blockedGitReview(binding,'invalid-snapshot');if(!binding.commitHash||!binding.proposalHash)return blockedGitReview(binding,'no-merge-proposal');try{return this.#perform(binding,review=>review);}catch{return blockedGitReview(binding,'objects-unavailable');}
 }
 diff(binding:GitReviewBinding,path:string):StudioGitDiff{
  binding={...binding};if(!binding.commitHash||!binding.proposalHash)return blockedGitDiff(binding,path,'no-merge-proposal');try{return this.#perform(binding,(review,load)=>compareGitText(binding,path,review,load));}catch{return blockedGitDiff(binding,path,'unavailable');}
 }
 #perform<T>(binding:GitReviewBinding,finish:(review:StudioGitReview,load:(id:string)=>Uint8Array)=>T):T{
  if(binding.projectId!==this.#projectId||this.#runId!==null&&binding.runId!==this.#runId||!binding.commitHash||!binding.proposalHash)throw Error('GIT_READER_SCOPE_INVALID');
  let fd:number|undefined;
  try{
   const project=this.#host.authorize(binding.projectId);fd=this.#binaryFd(project.approvedRoot.path);const selected=this.#worktreeId?this.#host.authorizeWorktree(binding.projectId,this.#worktreeId):undefined;const binaryStat=fstatSync(fd),started=performance.now();let total=0,calls=0;
   let packs:GitPack[]|undefined;
   const assertCurrent=()=>{
    const fresh=this.#host.authorize(binding.projectId);if(JSON.stringify(fresh)!==JSON.stringify(project)||selected&&JSON.stringify(this.#host.authorizeWorktree(binding.projectId,selected.id))!==JSON.stringify(selected))throw Error('GIT_READER_SCOPE_CHANGED');
    const afterFd=this.#binaryFd(project.approvedRoot.path);try{const after=fstatSync(afterFd);if(after.dev!==binaryStat.dev||after.ino!==binaryStat.ino||after.size!==binaryStat.size||after.mtimeMs!==binaryStat.mtimeMs||after.ctimeMs!==binaryStat.ctimeMs)throw Error('GIT_READER_BINARY_CHANGED');}finally{closeSync(afterFd);}
   };
   const invoke=(request:string,maximum:number,missingAllowed=false):Buffer|undefined=>{
    const args=Object.freeze([project.approvedRoot.path,project.approvedRoot.device,project.approvedRoot.inode,project.directory.path,project.directory.device,project.directory.inode,request,...(selected?[selected.directory.path,selected.directory.device,selected.directory.inode]:[])]);
    const call=()=>{
     const remaining=2000-(performance.now()-started);if(++calls>84||remaining<1)throw Error('GIT_READER_LIMIT');
     const initial=!this.#hasInvoked;this.#hasInvoked=true;
     const result=spawnSync(this.#binary,args,{env:{PATH:'/usr/bin:/bin'},stdio:['ignore','pipe','pipe'],encoding:'buffer',killSignal:'SIGTERM',timeout:Math.max(1,Math.floor(Math.min(remaining,500))),maxBuffer:maximum,windowsHide:true});
     return {result,initial};
    };
    let {result,initial}=call();
    // Only the reader instance's first physical invocation may be retried once.
    // spawnSync has returned after process closure; unknown/partial output never qualifies.
    if(initial&&(result.error as NodeJS.ErrnoException|undefined)?.code==='ETIMEDOUT'&&result.status===null&&result.signal==='SIGTERM'&&Buffer.isBuffer(result.stdout)&&result.stdout.length===0&&Buffer.isBuffer(result.stderr)&&result.stderr.length===0){
     if(performance.now()-started>=2000)throw Error('GIT_READER_LIMIT');assertCurrent();result=call().result;
    }
    if(!Buffer.isBuffer(result.stdout)||!Buffer.isBuffer(result.stderr))throw Error('GIT_OBJECT_UNAVAILABLE');
    if(missingAllowed&&result.status===3&&!result.error&&!result.signal&&result.stdout.length===0&&result.stderr.length===0)return undefined;
    if(result.status!==0||result.signal||result.error||result.stderr.length!==0)throw Error('GIT_OBJECT_UNAVAILABLE');total+=result.stdout.length;if(total>16*1024*1024||performance.now()-started>2000)throw Error('GIT_READER_LIMIT');return result.stdout;
   };
   const load=(id:string):Uint8Array=>{
    const loose=invoke(id,262144,true);if(loose){if(loose.length===0)throw Error('GIT_OBJECT_UNAVAILABLE');return loose;}
    if(!packs){const names=invoke('pack-list',328,true)?.toString('utf8')??'';if(!/^(?:[a-f0-9]{40}\n){0,8}$/.test(names))throw Error('GIT_PACK_LIST_INVALID');const hashes=names.length===0?[]:names.trimEnd().split('\n');if(hashes.some((hash,i)=>i>0&&hash<=hashes[i-1]!))throw Error('GIT_PACK_LIST_INVALID');packs=[];let inflated=0;for(const hash of hashes){const index=invoke('index:'+hash,1024*1024)!,pack=invoke('pack:'+hash,8*1024*1024)!;const decoded=new GitPack(hash,index,pack);inflated+=decoded.inflatedBytes;if(inflated>16*1024*1024||performance.now()-started>2000)throw Error('GIT_READER_LIMIT');packs.push(decoded);}}
    for(const pack of packs){const bytes=pack.read(id);if(packs.reduce((n,p)=>n+p.decodeWork,0)>16*1024*1024||performance.now()-started>2000)throw Error('GIT_READER_LIMIT');if(bytes)return bytes;}throw Error('GIT_OBJECT_UNAVAILABLE');
   };
   const objects=collectGitSnapshot(this.#base,binding.commitHash,load);
   const snapshot=new GitSnapshotReview({projectId:binding.projectId,runId:binding.runId,baseCommit:this.#base},objects).review(binding);
   const review=snapshot.status==='snapshot'?normalizeGitReview({...snapshot,source:'repository'},binding):snapshot;
   const result=finish(review,load);
   if(performance.now()-started>2000)throw Error('GIT_READER_LIMIT');
   assertCurrent();if(performance.now()-started>2000)throw Error('GIT_READER_LIMIT');
   return result;
  }finally{if(fd!==undefined)closeSync(fd);}
 }
}
/** Explicit main-only base enables a compiled trusted helper; absence retains historical blocked UI. */
export function configureGitDescriptorReview(host:StudioProjectHost,projectId:string,baseCommit:string|undefined,worktreeId?:string):StudioGitReviewReader|undefined{
 if(baseCommit===undefined)return undefined;
 const project=host.authorize(projectId);if(overlap(project.approvedRoot.path,packageBinary))throw Error('GIT_READER_HOST_INVALID');const manifestFd=openSync(packageBinary+'.manifest.json',constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);let manifest:{binarySha256:string;platform:string;arch:string};try{const stat=fstatSync(manifestFd);if(!stat.isFile()||stat.nlink!==1||stat.size>4096||stat.uid!==process.getuid?.()||(stat.mode&0o022)!==0)throw Error('GIT_READER_MANIFEST_INVALID');manifest=JSON.parse(readFileSync(manifestFd,'utf8')) as typeof manifest;}finally{closeSync(manifestFd);}if(manifest.platform!==process.platform||manifest.arch!==process.arch)throw Error('GIT_READER_PLATFORM_UNQUALIFIED');return new GitDescriptorReview(host,{projectId,baseCommit,helperPath:packageBinary,helperSha256:manifest.binarySha256,...(worktreeId!==undefined?{worktreeId}:{})});
}
