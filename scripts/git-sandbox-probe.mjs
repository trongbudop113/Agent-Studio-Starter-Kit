// Synthetic-only qualification probe. No user profiles, repository or secret content.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
const output=resolve(process.argv[2]??'phase6/git/results/sandbox-probe.json'),root=fs.mkdtempSync('/private/tmp/agent-studio-git-probe-');
fs.mkdirSync(join(root,'objects'));fs.writeFileSync(join(root,'objects','inside'),'synthetic-inside');fs.writeFileSync(join(root,'outside'),'synthetic-outside');fs.symlinkSync(join(root,'outside'),join(root,'objects','link'));
const node=fs.realpathSync(process.execPath),records=[];
let fd;
try{fd=fs.openSync(root,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);let child;try{child=fs.openSync('/dev/fd/'+fd+'/objects',fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);records.push({id:'descriptor-relative',status:'PASS'});}finally{if(child!==undefined)fs.closeSync(child);}}catch(error){records.push({id:'descriptor-relative',status:'BLOCKED',code:error.code});}finally{if(fd!==undefined)fs.closeSync(fd);}
for(const [id,profile,executable,args] of [
 ['sandbox-node-control','(version 1)(allow default)',node,['-e','console.log("synthetic-control")']],
 ...['inside','outside','link'].map(name=>['read-'+name,`(version 1)(allow default)(deny network*)(deny file-write*)(deny file-read-data)(allow file-read-data (subpath "/System")(subpath "/usr/lib")(literal "/bin/cat")(subpath ${JSON.stringify(join(root,'objects'))}))(deny process-exec)(allow process-exec (literal "/bin/cat"))`,'/bin/cat',[join(root,name==='inside'||name==='link'?'objects':'',name)]])]){
 const r=spawnSync('/usr/bin/sandbox-exec',['-p',profile,executable,...args],{env:{HOME:root,PATH:'/usr/bin:/bin'},encoding:'utf8',timeout:5000,maxBuffer:4096});records.push({id,exitCode:r.status,signal:r.signal,errorCode:r.error?.code??null,stdout:r.stdout,stderr:r.stderr,status:id==='sandbox-node-control'&&r.status===0?'PASS':'BLOCKED'});
}
fs.mkdirSync(resolve(output,'..'),{recursive:true});fs.writeFileSync(output,JSON.stringify({recordedAt:new Date().toISOString(),platform:process.platform,arch:process.arch,node:process.version,status:'BLOCKED',reason:'No qualified descriptor-relative or restrictive sandbox reader; no fallback enabled',records},null,2)+'\n');console.log(JSON.stringify(records));
