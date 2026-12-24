import {spawn} from 'node:child_process';
import {homedir} from 'node:os';
import {join,dirname} from 'node:path';
import {realpathSync,lstatSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {assertSafeArtifactText} from '@agent-studio/provider-sdk/text-safety';
import {digest} from './code-workspace.mjs';

const sdk=join(homedir(),'flutter'),cache=join(homedir(),'.pub-cache/hosted/pub.dev');
const dart=join(sdk,'bin/cache/dart-sdk/bin/dart');
export function projectDependencies(root){
 const config=join(root,'.dart_tool/package_config.json');
 if(realpathSync(config)!==config||!lstatSync(config).isFile()||lstatSync(config).size>2000000)throw Error('DEPS');
 const data=JSON.parse(readFileSync(config,'utf8'));
 if(data.configVersion!==2||!Array.isArray(data.packages)||data.packages.length>2000)throw Error('DEPS');
 for(const pkg of data.packages){
  if(!/^\w+$/.test(pkg.name)||pkg.packageUri!=='lib/'||typeof pkg.rootUri!=='string')throw Error('DEPS');
  if(pkg.rootUri==='../'||pkg.rootUri==='..')continue;
  if(!pkg.rootUri.startsWith('file:///'))throw Error('DEPS');
  const path=decodeURIComponent(new URL(pkg.rootUri).pathname).replace(/\/$/,'');
  if(![cache,sdk+'/packages',sdk+'/bin/cache/pkg'].some(dir=>path.startsWith(dir+'/'))||realpathSync(path)!==path)throw Error('DEPS');
 }
 const graph=join(root,'.dart_tool/package_graph.json');
 if(realpathSync(graph)!==graph||!lstatSync(graph).isFile()||lstatSync(graph).size>3000000)throw Error('DEPS');
 return {config:JSON.stringify(data),graph:JSON.stringify(JSON.parse(readFileSync(graph,'utf8')))};
}
function seatbelt(base){
 if(!/^\/private\/tmp\/agent-studio-code-[a-zA-Z0-9]+$/.test(base)||realpathSync(base)!==base)throw Error('PATH');
 return `(version 1)
 (deny default)
 (import "system.sb") (allow process-exec process-fork sysctl-read file-map-executable)
 (allow signal (target self))
 (allow file-read-metadata)
 (allow file-read* (subpath "/System") (subpath "/usr") (subpath "/bin") (subpath "/sbin")
 (subpath "/private/etc") (subpath "/dev") (subpath "/Library/Apple") (subpath "/private/var/db/oah") (subpath "/private/var/db/dyld") (subpath "/Applications/Xcode.app/Contents/Developer/usr")
 (subpath ${JSON.stringify(sdk)}) (subpath ${JSON.stringify(cache)}))
 (allow file-write* (literal "/dev/null"))
 (allow file-read* file-write* (subpath ${JSON.stringify(base)}))
 (allow network-bind network-inbound (local ip "localhost:*"))
 (allow network-outbound (remote ip "localhost:*"))`;
}
export async function testFlutter(cwd,{config,graph},signal){
 const base=dirname(cwd),tmp=join(base,'temp');
 mkdirSync(join(cwd,'.dart_tool'),{mode:0o700});
 writeFileSync(join(cwd,'.dart_tool/package_config.json'),config,{mode:0o600,flag:'wx'});
 writeFileSync(join(cwd,'.dart_tool/package_graph.json'),graph,{mode:0o600,flag:'wx'});
 const args=['-p',seatbelt(base),dart,join(sdk,'bin/cache/flutter_tools.snapshot'),'--no-version-check','test','--no-pub','--reporter','expanded','--concurrency=1'];
 const env={HOME:tmp,TMPDIR:tmp,PATH:sdk+'/bin:/usr/bin:/bin',FLUTTER_ROOT:sdk,FLUTTER_SUPPRESS_ANALYTICS:'true',CI:'true',LANG:'en_US.UTF-8',FLUTTER_ALREADY_LOCKED:'true'};
 if(signal.aborted)throw Error('STOP');
 return new Promise((resolve,reject)=>{
  const proc=spawn('/usr/bin/sandbox-exec',args,{cwd,env,stdio:['ignore','pipe','pipe'],detached:true});
  let output='',overflow=false;
  function stop(){if(proc.pid)try{process.kill(-proc.pid,'SIGKILL');}catch{}}
  const timer=setTimeout(stop,240000);
  signal.addEventListener('abort',stop,{once:true});
  const chunk=s=>{if(output.length>500000){overflow=true;stop();}else output+=s;};
  for(const stream of [proc.stdout,proc.stderr]){stream.setEncoding('utf8');stream.on('data',chunk);}
  proc.on('error',()=>reject(Error('TEST')));
  proc.once('close',(code,exitSignal)=>{
   clearTimeout(timer);signal.removeEventListener('abort',stop);
   if(signal.aborted)return reject(Error('STOP'));
   const clean=output.replace(/\x1b\[[0-9;]*m/g,'').replaceAll(base,'<isolated>').replaceAll(homedir(),'<home>').replaceAll('\r','\n');
   try{assertSafeArtifactText(clean);}catch{return reject(Error('TEST_OUTPUT'));}
   resolve({passed:!overflow&&code===0&&/\+[1-9]\d*.*All tests passed!/.test(clean),code:code??exitSignal,log:clean.slice(-7000),hash:digest(clean)});
  });
 });
}
