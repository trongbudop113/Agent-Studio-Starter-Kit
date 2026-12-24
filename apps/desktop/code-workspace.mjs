import {constants,closeSync,openSync,fstatSync,readFileSync,lstatSync,realpathSync,mkdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {join,dirname,relative} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {assertSafeArtifactText} from '@agent-studio/provider-sdk/text-safety';

export const digest=v=>createHash('sha256').update(v).digest('hex');
const gitBin='/Applications/Xcode.app/Contents/Developer/usr/bin/git';
const env={PATH:'/usr/bin:/bin',HOME:'/var/empty',LC_ALL:'C',GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_OPTIONAL_LOCKS:'0',GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1'};
function git(root,args,input){
 const p=spawnSync(gitBin,['-c','core.fsmonitor=false','-c','core.hooksPath=/dev/null','-c','core.attributesFile=/dev/null','-c','core.autocrlf=false',...args],{cwd:root,input,env,encoding:'utf8',timeout:15000,maxBuffer:8*1024*1024});
 if(p.status!==0)throw Error('GIT');
 return p.stdout;
}
function safePath(path){
 return typeof path==='string'&&path.length<=300&&path.split('/').every(x=>/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(x))&&
 !/(?:^|\/)(?:build|dist|node_modules|vendor|coverage|Pods|generated|fixtures?|__pycache__)(?:\/|$)|secret|credential|password|token|private.key|google.services|firebase.options|production|\.env/i.test(path);
}
const source=p=>safePath(p)&&/^(lib|test)\/.+\.dart$/.test(p);
const isTest=p=>p.startsWith('test/');
export function liveText(root,name){
 const path=join(root,name);
 if(!safePath(name)||realpathSync(path)!==path)throw Error('PATH');
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const s=fstatSync(fd);
  if(!s.isFile()||s.nlink!==1||s.uid!==process.getuid()||s.size>524288||s.mode&0o022)throw Error('PATH');
  const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(readFileSync(fd));
  if(fstatSync(fd).ctimeMs!==s.ctimeMs||realpathSync(path)!==path)throw Error('STALE');
  assertSafeArtifactText(text);
  return text;
 }finally{closeSync(fd);}
}
function revision(root){
 if(realpathSync(root)!==root||!lstatSync(join(root,'.git')).isDirectory()||git(root,['rev-parse','--show-toplevel']).trim()!==root)throw Error('GIT');
 return {head:git(root,['rev-parse','--verify','HEAD']).trim(),branch:git(root,['symbolic-ref','--short','HEAD']).trim()};
}
export function planCode(root,chosen){
 const rev=revision(root);
 const tracked=new Set(git(root,['ls-files','--cached','-z']).split('\0').filter(Boolean));
 const files=chosen.map(file=>relative(root,file));
 if(!files.length||files.length>10||files.some(p=>!tracked.has(p)||!source(p))||files.every(isTest))throw Error('SELECTION');
 const paths=[...tracked].filter(p=>source(p)||['pubspec.yaml','pubspec.lock','analysis_options.yaml'].includes(p));
 if(!paths.includes('pubspec.yaml')||paths.length>4000||!paths.some(p=>isTest(p)&&p.endsWith('_test.dart')))throw Error('SUITE');
 return {...rev,files,paths:paths.sort()};
}
export function capture(root,plan){
 const now=planCode(root,plan.files.map(p=>join(root,p)));
 if(JSON.stringify(now.paths)!==JSON.stringify(plan.paths))throw Error('STALE');
 if(now.head!==plan.head||now.branch!==plan.branch)throw Error('STALE');
 const files=new Map(),hash=createHash('sha256');
 let total=0;
 for(const name of plan.paths){
  const text=liveText(root,name);
  if((total+=Buffer.byteLength(text))>32*1024*1024)throw Error('LIMIT');
  files.set(name,text);hash.update(JSON.stringify([name,digest(text)]));
 }
 const shown=Object.fromEntries(plan.files.map(p=>[p,files.get(p)]));
 if(JSON.stringify(shown).length>90000)throw Error('LIMIT');
 return {files,shown,hash:hash.digest('hex')};
}
export function stageCopy(files){
 const base=mkdtempSync('/private/tmp/agent-studio-code-'),cwd=join(base,'project');
 mkdirSync(cwd,{mode:0o700});mkdirSync(join(base,'temp'),{mode:0o700});
 for(const [name,text] of files){
  if(!safePath(name))throw Error('PATH');
  const file=join(cwd,name);
  mkdirSync(dirname(file),{recursive:true,mode:0o700});
  writeFileSync(file,text,{mode:0o600,flag:'wx'});
 }
 return cwd;
}
export function editFiles(snapshot,reply){
 const match=reply.trim().match(/(?:^|\n)(?:```(?:json)?\s*)?(\{[\s\S]*\})\s*(?:```)?$/);
 if(!match)throw Error('EDIT');
 const {edits}=JSON.parse(match[1]);
 if(!Array.isArray(edits)||edits.length<1||edits.length>20)throw Error('EDIT');
 const result=new Map(snapshot.files);
 for(const change of edits){
  const {path,before,after}=change;
  if(!Object.hasOwn(snapshot.shown,path)||isTest(path)||typeof before!=='string'||typeof after!=='string'||!before.trim())throw Error('EDIT');
  const original=result.get(path);
  if(!original.includes(before)||original.indexOf(before)!==original.lastIndexOf(before))throw Error('EDIT');
  const text=original.replace(before,()=>after);
  assertSafeArtifactText(text);
  if(text.length>150000)throw Error('LIMIT');
  result.set(path,text);
 }
 return result;
}
export function diffCode(snapshot,result){
 let patch='';
 const cwd=mkdtempSync('/private/tmp/agent-studio-diff-');
 for(const path of Object.keys(snapshot.shown)){
  const text=result.get(path);
  if(snapshot.files.get(path)===text)continue;
  for(const prefix of ['a','b']){
   const file=join(cwd,prefix,path);
   mkdirSync(dirname(file),{recursive:true,mode:0o700});
   writeFileSync(file,prefix==='a'?snapshot.files.get(path):text,{flag:'wx',mode:0o600});
  }
  const p=spawnSync(gitBin,['diff','--no-index','--no-prefix','--no-ext-diff','--no-textconv','--','a/'+path,'b/'+path],{cwd,env,encoding:'utf8',timeout:5000,maxBuffer:256000});
  if(p.status!==1||!p.stdout.startsWith('diff --git a/'+path+' b/'+path+'\n'))throw Error('EDIT');
  patch+=p.stdout;
 }
 if(!patch||patch.length>120000)throw Error('EDIT');
 return patch;
}
export function applyApproved(root,record){
 const {plan,hash,patch}=record;
 if(!plan||!patch||digest(patch)!==record.patchHash||capture(root,plan).hash!==hash)throw Error('STALE');
 if(/^(main|master|production|release)(\/|$)/i.test(plan.branch))throw Error('BRANCH');
 const names=patch.split('\n').filter(line=>line.startsWith('diff --git '));
 if(!names.length||!names.every(line=>plan.files.some(path=>source(path)&&!isTest(path)&&line==='diff --git a/'+path+' b/'+path)))throw Error('EDIT');
 // Check index equality without staging. No hooks, checkout, commit or merge.
 for(const name of plan.files){
  const blob=git(root,['rev-parse','--verify','HEAD:'+name]).trim();
  if(git(root,['rev-parse','--verify',':'+name]).trim()!==blob||git(root,['hash-object','--stdin'],liveText(root,name)).trim()!==blob)throw Error('DIRTY');
 }
 git(root,['apply','--whitespace=nowarn','--check','-'],patch);
 if(capture(root,plan).hash!==hash)throw Error('STALE');
 git(root,['apply','--whitespace=nowarn','-'],patch);
}
