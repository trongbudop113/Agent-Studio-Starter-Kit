import {constants as C,openSync,closeSync,fstatSync,lstatSync,realpathSync,mkdirSync,readdirSync,readFileSync,writeFileSync,fsyncSync} from 'node:fs';
import {dirname,isAbsolute,relative} from 'node:path';
import {hash,scope,strictKeys} from '@agent-studio/memory-engine';
import type {MemoryScope} from '@agent-studio/memory-engine';
import type {CheckpointManifest} from './index.js';
const limit=8388608;
export interface PortableBackup {
  readonly schemaVersion:1;readonly sourceDigest:string;readonly manifest:CheckpointManifest;readonly artifacts:Readonly<Record<string,string>>;
}
export function backupArtifactAllowed(name:string):boolean{
  return /^[a-z][a-z0-9.-]{0,79}$/.test(name)&&!name.includes('..')&&!/(auth|credential|secret|token|cookie|session|config|password|private|\.env)/i.test(name);
}
function dir(path:string):void{
  if(!isAbsolute(path))throw new Error('BACKUP_PATH_DENIED');
  for(let at=path;;at=dirname(at)){
    const s=lstatSync(at);if(!s.isDirectory()||s.isSymbolicLink())throw new Error('BACKUP_PATH_DENIED');if(dirname(at)===at)break;
  }
  const s=lstatSync(path);if(realpathSync(path)!==path||s.uid!==process.getuid?.()||(s.mode&0o077))throw new Error('BACKUP_PATH_DENIED');
}
function sync(path:string):void{const fd=openSync(path,C.O_RDONLY|C.O_NOFOLLOW);try{fsyncSync(fd);}finally{closeSync(fd);}}
export function separate(root:string,path:string):void{
  const r=relative(root,path);if(r===''||r!=='..'&&!r.startsWith('../')&&!isAbsolute(r))throw new Error('BACKUP_INSIDE_SOURCE_STORE');
}
export function writeBackup(path:string,bundle:PortableBackup):string{
  dir(dirname(path));if(!isAbsolute(path))throw new Error('BACKUP_PATH_DENIED');
  const text=JSON.stringify(bundle);if(Buffer.byteLength(text)>limit)throw new Error('BACKUP_SIZE_LIMIT');
  const fd=openSync(path,C.O_WRONLY|C.O_CREAT|C.O_EXCL|C.O_NOFOLLOW,0o600);
  try{writeFileSync(fd,text);fsyncSync(fd);}finally{closeSync(fd);}sync(dirname(path));return hash(text);
}
export function readBackup(path:string,expectedDigest:string,expectedScope:MemoryScope,validate:(m:CheckpointManifest)=>CheckpointManifest):PortableBackup{
  dir(dirname(path));scope(expectedScope);if(!isAbsolute(path)||!/^[a-f0-9]{64}$/.test(expectedDigest))throw new Error('INVALID_BACKUP_REFERENCE');
  const fd=openSync(path,C.O_RDONLY|C.O_NOFOLLOW);let bytes:Buffer;
  try{
    const s=fstatSync(fd);if(!s.isFile()||s.nlink!==1||s.uid!==process.getuid?.()||(s.mode&0o077)||s.size>limit)throw new Error('BACKUP_FILE_DENIED');bytes=readFileSync(fd);
  }finally{closeSync(fd);}
  if(hash(bytes)!==expectedDigest)throw new Error('BACKUP_CHECKSUM_MISMATCH');
  const bundle=JSON.parse(bytes.toString('utf8')) as PortableBackup;
  strictKeys(bundle,['schemaVersion','sourceDigest','manifest','artifacts']);
  if(bundle.schemaVersion!==1||!/^[a-f0-9]{64}$/.test(bundle.sourceDigest)||hash(JSON.stringify(bundle.manifest))!==bundle.sourceDigest)throw new Error('BACKUP_MANIFEST_MISMATCH');
  const manifest=validate(bundle.manifest);
  if(hash(JSON.stringify(manifest))!==bundle.sourceDigest)throw new Error('BACKUP_NONCANONICAL_MANIFEST');
  const actual=scope(manifest.context),expected=scope(expectedScope);
  if(JSON.stringify(actual)!==JSON.stringify(expected))throw new Error('BACKUP_SCOPE_MISMATCH');
  if(!bundle.artifacts||typeof bundle.artifacts!=='object'||Array.isArray(bundle.artifacts)||Object.keys(bundle.artifacts).length>100)throw new Error('INVALID_BACKUP_ARTIFACTS');
  const artifacts:Record<string,string>={};let size=0;
  for(const [name,content] of Object.entries(bundle.artifacts)){
    if(!backupArtifactAllowed(name)||typeof content!=='string'||(size+=Buffer.byteLength(content))>2097152||manifest.artifactHashes[name]!==hash(content))throw new Error('INVALID_BACKUP_ARTIFACTS');artifacts[name]=content;
  }
  if(!Object.hasOwn(artifacts,'requirements.txt')||!Object.hasOwn(artifacts,'worktree.diff')||hash(artifacts['requirements.txt']!)!==hash(manifest.context.content.requirements))throw new Error('BACKUP_REQUIRED_ARTIFACT_MISSING');
  return Object.freeze({schemaVersion:1,sourceDigest:bundle.sourceDigest,manifest,artifacts:Object.freeze(artifacts)});
}
/** Restore inspection copy only. Never registers an executable checkpoint/claim. */
export function restoreBackup(path:string,destination:string,expectedDigest:string,expectedScope:MemoryScope,validate:(m:CheckpointManifest)=>CheckpointManifest):Readonly<{path:string;digest:string;readOnly:true}>{
  const bundle=readBackup(path,expectedDigest,expectedScope,validate);
  dir(dirname(destination));
  if(!isAbsolute(destination)||realpathSync(dirname(destination))!==dirname(destination))throw new Error('BACKUP_PATH_DENIED');
  try{mkdirSync(destination,{mode:0o700});}catch{throw new Error('BACKUP_DESTINATION_NOT_NEW');}
  dir(destination);if(readdirSync(destination).length)throw new Error('BACKUP_DESTINATION_NOT_EMPTY');
  const restored=destination+'/snapshot.json',digest=writeBackup(restored,bundle);
  // Canonicalization must preserve exact known schema/digest; revalidate persisted bytes.
  readBackup(restored,digest,expectedScope,validate);sync(destination);sync(dirname(destination));
  return Object.freeze({path:restored,digest,readOnly:true});
}
