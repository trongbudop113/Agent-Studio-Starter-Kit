import {validId} from '@agent-studio/provider-sdk';
/** Main-only pure snapshot engine: NO filesystem, process, config, ref, network or blob reads. */
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {safeGitPath,normalizeGitReview,blockedGitReview} from './git-contract.js';
import type {GitReviewBinding,StudioGitReview,StudioGitReviewReader,GitTreeChange} from './git-contract.js';
const oid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const MAX_OBJECT=262144,MAX_STORE=4194304,MAX_ENTRIES=1000,MAX_TREES=64;
const utf8=new TextDecoder('utf-8',{fatal:true});
export function decodeGitObject(bytes:Uint8Array,id:string,type:'commit'|'tree'|'blob'):Buffer{
 if(!oid(id)||bytes.byteLength>MAX_OBJECT)throw Error('GIT_OBJECT_INVALID');const inflated=inflateSync(bytes,{maxOutputLength:MAX_OBJECT,info:true}) as unknown as {buffer:Buffer;engine:{bytesWritten:number}};if(inflated.engine.bytesWritten!==bytes.byteLength)throw Error('GIT_OBJECT_INVALID');const value=inflated.buffer;if(createHash('sha1').update(value).digest('hex')!==id)throw Error('GIT_OBJECT_INVALID');const nul=value.indexOf(0),header=value.subarray(0,nul).toString('ascii'),body=value.subarray(nul+1);if(nul<0||header!==type+' '+body.length)throw Error('GIT_OBJECT_INVALID');return body;
}
/** Bounded acquisition of requested commit/tree OIDs only. Loader must enforce filesystem scope. */
export function collectGitSnapshot(baseCommit:string,targetCommit:string,load:(id:string)=>Uint8Array):ReadonlyMap<string,Uint8Array>{
 const objects=new Map<string,Uint8Array>();let total=0,visits=0,entries=0;
 const object=(id:string,type:'commit'|'tree')=>{if(!oid(id))throw Error('GIT_OBJECT_INVALID');let bytes=objects.get(id);if(!bytes){if(objects.size>=MAX_TREES+2)throw Error('GIT_SNAPSHOT_LIMIT');bytes=Buffer.from(load(id));total+=bytes.byteLength;if(total>MAX_STORE)throw Error('GIT_SNAPSHOT_LIMIT');objects.set(id,bytes);}return decodeGitObject(bytes,id,type);};
 const walk=(id:string,prefix:string,depth:number)=>{if(depth>16||++visits>MAX_TREES)throw Error('GIT_TREE_LIMIT');const body=object(id,'tree'),names=new Set<string>();let at=0;while(at<body.length){const space=body.indexOf(32,at),nul=body.indexOf(0,space+1);if(space<at||space-at>6||nul<space+2||nul+21>body.length)throw Error('GIT_TREE_INVALID');const mode=body.subarray(at,space).toString('ascii'),name=utf8.decode(body.subarray(space+1,nul)),path=prefix+name,child=body.subarray(nul+1,nul+21).toString('hex');if(!safeGitPath(path)||name.includes('/')||names.has(name)||++entries>MAX_ENTRIES*2)throw Error('GIT_TREE_INVALID');names.add(name);at=nul+21;if(mode==='40000')walk(child,path+'/',depth+1);else if(!['100644','100755','120000','160000'].includes(mode))throw Error('GIT_TREE_INVALID');}};
 for(const id of [baseCommit,targetCommit]){const commit=object(id,'commit');if(commit.indexOf(10)!==45||commit.subarray(0,5).toString('ascii')!=='tree '||commit.indexOf(Buffer.from('\n\n'))<0)throw Error('GIT_COMMIT_INVALID');const tree=commit.subarray(5,45).toString('ascii');walk(tree,'',0);}
 return objects;
}
export class GitSnapshotReview implements StudioGitReviewReader {
 readonly #base:string;readonly #projectId:string;readonly #runId:string;readonly #objects:ReadonlyMap<string,Buffer>;
 /** Caller-owned snapshot only; constructor takes a defensive copy. This engine has no filesystem loader. */
 constructor(binding:{projectId:string;runId:string;baseCommit:string},objects:ReadonlyMap<string,Uint8Array>){
  const clean={...binding};if(Object.keys(clean).length!==3||Object.keys(clean).some(k=>!['projectId','runId','baseCommit'].includes(k))||!validId(clean.projectId)||!validId(clean.runId)||!oid(clean.baseCommit)||objects.size>MAX_TREES+2)throw Error('GIT_SNAPSHOT_INVALID');this.#projectId=clean.projectId;this.#runId=clean.runId;this.#base=clean.baseCommit;let total=0,entries=0;const copy=new Map<string,Buffer>();for(const [id,bytes] of objects){if(++entries>MAX_TREES+2||!oid(id)||!(bytes instanceof Uint8Array)||bytes.byteLength>MAX_OBJECT)throw Error('GIT_SNAPSHOT_INVALID');total+=bytes.byteLength;if(total>MAX_STORE)throw Error('GIT_SNAPSHOT_LIMIT');copy.set(id,Buffer.from(bytes));}this.#objects=copy;
 }
 #object(id:string,type:'commit'|'tree'):Buffer{
  if(!oid(id))throw Error('GIT_OBJECT_INVALID');const bytes=this.#objects.get(id);if(!bytes)throw Error('GIT_OBJECT_UNAVAILABLE');return decodeGitObject(bytes,id,type);
 }
 #commit(id:string):string{const commit=this.#object(id,'commit'),newline=commit.indexOf(10);if(newline!==45||commit.subarray(0,5).toString('ascii')!=='tree ')throw Error('GIT_COMMIT_INVALID');const tree=commit.subarray(5,45).toString('ascii');if(!oid(tree)||commit.indexOf(Buffer.from('\n\n'))<0)throw Error('GIT_COMMIT_INVALID');return tree;}
 #tree(root:string):Map<string,NonNullable<GitTreeChange['before']>>{
  const files=new Map<string,NonNullable<GitTreeChange['before']>>();let trees=0,entries=0;const visited=new Set<string>();
  const walk=(id:string,prefix:string,depth:number)=>{if(depth>16||++trees>MAX_TREES||visited.has(id))throw Error('GIT_TREE_LIMIT');visited.add(id);const body=this.#object(id,'tree');let at=0;const names=new Set<string>();while(at<body.length){const space=body.indexOf(32,at),nul=body.indexOf(0,space+1);if(space<at||space-at>6||nul<space+2||nul+21>body.length)throw Error('GIT_TREE_INVALID');const mode=body.subarray(at,space).toString('ascii'),name=utf8.decode(body.subarray(space+1,nul)),path=prefix+name,child=body.subarray(nul+1,nul+21).toString('hex');if(!safeGitPath(path)||name.includes('/')||names.has(name)||++entries>MAX_ENTRIES)throw Error('GIT_TREE_INVALID');names.add(name);at=nul+21;if(mode==='40000')walk(child,path+'/',depth+1);else{if(!['100644','100755','120000','160000'].includes(mode))throw Error('GIT_TREE_INVALID');files.set(path,{mode:mode as NonNullable<GitTreeChange['before']>['mode'],oid:child});}}visited.delete(id);};
  walk(root,'',0);return files;
 }
 review(binding:GitReviewBinding):StudioGitReview{
  binding={...binding};blockedGitReview(binding,'invalid-snapshot');
  if(binding.projectId!==this.#projectId||binding.runId!==this.#runId)return blockedGitReview(binding,'invalid-snapshot');if(!binding.commitHash||!binding.proposalHash)return blockedGitReview(binding,'no-merge-proposal');
  try{const baseTree=this.#commit(this.#base),targetTree=this.#commit(binding.commitHash),before=this.#tree(baseTree),after=this.#tree(targetTree),changes:GitTreeChange[]=[];const paths=[...new Set([...before.keys(),...after.keys()])].sort();for(const path of paths){const a=before.get(path)??null,b=after.get(path)??null;if(a?.oid===b?.oid&&a?.mode===b?.mode)continue;changes.push({path,status:a===null?'added':b===null?'deleted':'modified',before:a,after:b});if(changes.length>100)throw Error('GIT_DIFF_LIMIT');}return normalizeGitReview({...binding,status:'snapshot',source:'memory',reason:null,baseCommit:this.#base,baseTree,targetTree,changes,blobContentsVerified:false,workingTreeVerified:false,artifactVerified:false,mergeEnabled:false},binding);}catch(error){return blockedGitReview(binding,error instanceof Error&&error.message==='GIT_OBJECT_UNAVAILABLE'?'objects-unavailable':'invalid-snapshot');}
 }
}
