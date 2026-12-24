import {ManagedCodexFactory,CodexAdapter} from '@agent-studio/provider-codex';
import {mkdirSync,lstatSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const executable='/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex';
export const profile=Object.freeze({id:'studio-personal',providerId:'codex'});
export async function localCodex(directory,openOfficialLogin){
  const privateFolder=name=>{
    const path=join(directory,name);
    mkdirSync(path,{mode:0o700,recursive:true});
    const s=lstatSync(path);
    if(realpathSync(path)!==path||!s.isDirectory()||s.uid!==process.getuid()||(s.mode&0o077))throw Error('PRIVATE_DIRECTORY_REQUIRED');
    return path;
  };
  execFileSync('/usr/bin/codesign',['--verify','--strict','-R=anchor apple generic and certificate leaf[subject.OU] = "2DC432GLL2" and identifier "codex"',executable],{stdio:'ignore',timeout:15000});
  const factory=await ManagedCodexFactory.create({executable,expectedVersion:'0.180.0-alpha.5',readOnly:true,
    profiles:[{id:profile.id,homeDirectory:privateFolder('codex-personal'),workspaceDirectory:privateFolder('brief-workspace')}]});
  factory.verifyReadOnlySandbox();
  return new CodexAdapter({factory,openOfficialLogin,notificationTimeoutMs:120000});
}
