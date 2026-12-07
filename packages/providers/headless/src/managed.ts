import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,writeFileSync,readFileSync,lstatSync,realpathSync,mkdirSync,mkdtempSync,readdirSync,rmdirSync,rmSync} from 'node:fs';
import {isAbsolute,join,relative,dirname} from 'node:path';
import {validId} from '@agent-studio/provider-sdk';
import type {AccountStatus,ProfileReference} from '@agent-studio/provider-sdk';
import type {Dialect,HeadlessHost} from './index.js';
import {StdioJsonProcess} from './process.js';
import type {JsonProcess} from './process.js';
export interface ManagedCliProfile {readonly id:string;readonly homeDirectory:string;readonly workspaceDirectory:string}
export interface ManagedCliOptions {
  readonly dialect:Dialect;readonly executable:string;readonly sha256:string;readonly expectedVersion:string;
  readonly policyRef:string;readonly profiles:readonly ManagedCliProfile[];
}
const digest=(data:Buffer|string)=>createHash('sha256').update(data).digest('hex');
const claudeSettings=JSON.stringify({disableAllHooks:true});
const geminiSettings=JSON.stringify({hooksConfig:{enabled:false},admin:{extensions:{enabled:false},mcp:{enabled:false},skills:{enabled:false}},
  tools:{core:['agent_studio_no_tools'],allowed:[]},useWriteTodos:false,skills:{enabled:false},advanced:{ignoreLocalEnv:true},security:{disableYoloMode:true,disableAlwaysAllow:true}});
function directory(path:string):string{
  const stat=lstatSync(path);
  if(!isAbsolute(path)||realpathSync(path)!==path||!stat.isDirectory()||stat.isSymbolicLink()||stat.uid!==process.getuid?.()||(stat.mode&0o077))throw new Error('CLI_DIRECTORY_DENIED');
  return path;
}
function inside(a:string,b:string):boolean{const r=relative(a,b);return r===''||r!== '..'&&!r.startsWith('../')&&!isAbsolute(r);}
function binary(options:Pick<ManagedCliOptions,'executable'|'sha256'>):void{
  const s=lstatSync(options.executable);
  if(!isAbsolute(options.executable)||realpathSync(options.executable)!==options.executable||!s.isFile()||s.nlink!==1||!(s.mode&0o111)||(s.mode&0o022)||
    ![0,process.getuid?.()].includes(s.uid)||!(/^[a-f0-9]{64}$/).test(options.sha256)||digest(readFileSync(options.executable))!==options.sha256)throw new Error('CLI_BINARY_DENIED');
}
function workspace(path:string):void{
  directory(path);const forbidden=(name:string)=>['.claude','.claude.json','.gemini','.agents','.codex','.mcp.json'].includes(name)||name==='.env'||name.startsWith('.env.');
  // Ancestor startup discovery is not allowed either; only metadata is inspected.
  for(let at=dirname(path);;at=dirname(at)){
    if(readdirSync(at).some(forbidden))throw new Error('CLI_WORKSPACE_CONFIG_DENIED');if(dirname(at)===at)break;
  }
  let entries=0;
  const visit=(at:string)=>{for(const name of readdirSync(at)){
    if(++entries>20000||forbidden(name))throw new Error('CLI_WORKSPACE_CONFIG_DENIED');
    const p=join(at,name),s=lstatSync(p);if(s.isSymbolicLink()||!s.isFile()&&!s.isDirectory()||s.isFile()&&s.nlink!==1)throw new Error('CLI_WORKSPACE_CONFIG_DENIED');
    if(s.isDirectory())visit(p);
  }};visit(path);
}
function policyFile(path:string,content:string):void{
  try{const fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);try{writeFileSync(fd,content);}finally{closeSync(fd);}}
  catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;}
  const s=lstatSync(path);
  if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.uid!==process.getuid?.()||(s.mode&0o077)||digest(readFileSync(path))!==digest(content))throw new Error('CLI_POLICY_FILE_DENIED');
}
const pause=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
async function capture(executable:string,args:readonly string[],cwd:string,env:Record<string,string>):Promise<{code:number|null;text:string;closed:boolean}>{
  const child=spawn(executable,[...args],{cwd,env,shell:false,detached:true,stdio:['ignore','pipe','pipe']});
  let code:number|null=null,closed=false,failed=false,output=Buffer.alloc(0),bytes=0;
  const ended=new Promise<void>(resolve=>{child.once('close',value=>{code=value;closed=true;resolve();});child.once('error',()=>{failed=true;});});
  const pid=child.pid,alive=()=>{if(!pid)return false;try{process.kill(-pid,0);return true;}catch(e){return (e as NodeJS.ErrnoException).code!=='ESRCH';}};
  const kill=(s:NodeJS.Signals)=>{if(pid)try{process.kill(-pid,s);}catch{/* gone */}};
  child.stderr.on('data',()=>{});child.stdout.on('data',(data:Buffer)=>{bytes+=data.length;if(bytes>65536){failed=true;kill('SIGTERM');}else output=Buffer.concat([output,data]);});
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{await Promise.race([ended,new Promise<void>(r=>timer=setTimeout(()=>{failed=true;r();},2000))]);}finally{if(timer)clearTimeout(timer);}
  if(alive()){kill('SIGTERM');await pause(50);}if(alive()){kill('SIGKILL');await pause(50);}
  const deadline=performance.now()+300;while((alive()||!closed)&&performance.now()<deadline)await pause(5);
  if(failed)return {code:null,text:'',closed:closed&&!alive()};
  return {code,text:output.toString('utf8'),closed:closed&&!alive()};
}
export class ManagedCliHost implements HeadlessHost {
  readonly verification:Readonly<{dialect:Dialect;version:string;sha256:string;policyRef:string}>;
  readonly #options:ManagedCliOptions;readonly #profiles=new Map<string,ManagedCliProfile>();
  private constructor(options:ManagedCliOptions){
    this.#options=Object.freeze({...options,profiles:Object.freeze(options.profiles.map(p=>Object.freeze({...p})))});
    this.verification=Object.freeze({dialect:options.dialect,version:options.expectedVersion,sha256:options.sha256,policyRef:options.policyRef});
    for(const source of options.profiles){
      if(!validId(source.id)||this.#profiles.has(source.id))throw new Error('CLI_PROFILE_DENIED');
      const profile=Object.freeze({id:source.id,homeDirectory:directory(source.homeDirectory),workspaceDirectory:directory(source.workspaceDirectory)});
      const paths=[profile.homeDirectory,profile.workspaceDirectory];if(inside(paths[0]!,paths[1]!)||inside(paths[1]!,paths[0]!))throw new Error('CLI_PROFILE_OVERLAP');
      for(const other of this.#profiles.values())for(const a of paths)for(const b of [other.homeDirectory,other.workspaceDirectory])if(inside(a,b)||inside(b,a))throw new Error('CLI_PROFILE_OVERLAP');
      workspace(profile.workspaceDirectory);this.#profiles.set(profile.id,profile);
    }
  }
  #prepare(profile:ManagedCliProfile):{settings:string;defaults:string}{
    directory(profile.homeDirectory);workspace(profile.workspaceDirectory);binary(this.#options);
    const root=join(profile.homeDirectory,'.agent-studio-cli');try{mkdirSync(root,{mode:0o700});}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;}directory(root);
    const settings=join(root,'settings.json'),defaults=join(root,'defaults.json');
    policyFile(settings,this.#options.dialect==='gemini'?geminiSettings:claudeSettings);policyFile(defaults,'{}');return {settings,defaults};
  }
  #env(home:string,settings:string,defaults:string):Record<string,string>{
    return {PATH:'/usr/bin:/bin:/usr/sbin:/sbin',HOME:home,CI:'1',...(this.#options.dialect==='claude-code'?{CLAUDE_CONFIG_DIR:home}:
      {GEMINI_CLI_HOME:home,GEMINI_CLI_SYSTEM_SETTINGS_PATH:settings,GEMINI_CLI_SYSTEM_DEFAULTS_PATH:defaults})};
  }
  static async create(source:ManagedCliOptions):Promise<ManagedCliHost>{
    if(!source||!Array.isArray(source.profiles))throw new Error('INVALID_MANAGED_CLI_OPTIONS');
    const options:ManagedCliOptions=Object.freeze({dialect:source.dialect,executable:source.executable,sha256:source.sha256,expectedVersion:source.expectedVersion,policyRef:source.policyRef,profiles:Object.freeze(source.profiles.map(p=>Object.freeze({...p})))});
    if(!options||!['claude-code','gemini'].includes(options.dialect)||!validId(options.policyRef)||typeof options.expectedVersion!=='string'||!options.expectedVersion.trim()||options.expectedVersion.length>100||!options.profiles.length)throw new Error('INVALID_MANAGED_CLI_OPTIONS');
    binary(options);const host=new ManagedCliHost(options),root=realpathSync(mkdtempSync('/private/tmp/agent-studio-cli-probe-'));
    let probesClosed=true;
    try{
      const probe={id:'empty-probe',homeDirectory:join(root,'home'),workspaceDirectory:join(root,'workspace')};
      mkdirSync(probe.homeDirectory,{mode:0o700});mkdirSync(probe.workspaceDirectory,{mode:0o700});
      const files=host.#prepare(probe),env=host.#env(probe.homeDirectory,files.settings,files.defaults);
      probesClosed=false;
      const version=await capture(options.executable,['--version'],probe.workspaceDirectory,env);probesClosed=version.closed;binary(options);
      if(!version.closed||version.code!==0||version.text.trim()!==options.expectedVersion)throw new Error('CLI_VERSION_UNVERIFIED');
      probesClosed=false;
      const help=await capture(options.executable,['--help'],probe.workspaceDirectory,env);probesClosed=help.closed;binary(options);
      const flags=options.dialect==='claude-code'?['--print','--output-format','--verbose','--include-partial-messages','--tools','--disallowedTools','--restricted','--safe-mode','--strict-mcp-config','--mcp-config','--settings','--permission-prompts','--no-session-persistence']:['--output-format'];
      if(!help.closed||help.code!==0||flags.some(flag=>!new RegExp('(^|[\\s,])'+flag+'(?=[\\s,=<]|$)','m').test(help.text)))throw new Error('CLI_FLAGS_UNVERIFIED');
      return host;
    }finally{if(probesClosed)rmSync(root,{recursive:true,force:true});}
  }
  #admit(reference:ProfileReference):{profile:ManagedCliProfile;files:{settings:string;defaults:string};release:()=>void}{
    const profile=this.#profiles.get(reference?.id);if(reference?.providerId!==this.#options.dialect||!profile)throw new Error('CLI_PROFILE_DENIED');
    directory(profile.homeDirectory);workspace(profile.workspaceDirectory);binary(this.#options);
    const root=join(profile.homeDirectory,'.agent-studio-cli');try{mkdirSync(root,{mode:0o700});}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;}directory(root);
    const path=join(root,'active.lock');
    try{mkdirSync(path,{mode:0o700});}catch{throw new Error('CLI_PROFILE_BUSY');}const inode=lstatSync(path).ino;
    const release=()=>{const s=lstatSync(path);if(!s.isDirectory()||s.isSymbolicLink()||s.ino!==inode)throw new Error('CLI_LOCK_CHANGED');rmdirSync(path);};
    try{return {profile,files:this.#prepare(profile),release};}catch(error){try{release();}catch{/* fail closed */}throw error;}
  }
  async waitForIdle(reference:ProfileReference,timeoutMs:number):Promise<boolean>{
    const profile=this.#profiles.get(reference?.id);
    if(reference?.providerId!==this.#options.dialect||!profile||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>10000)return false;
    const deadline=performance.now()+timeoutMs;
    for(;;){
      try{
        directory(profile.homeDirectory);
        const root=join(profile.homeDirectory,'.agent-studio-cli');
        try{directory(root);}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return true;throw error;}
        try{lstatSync(join(root,'active.lock'));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return true;throw error;}
      }catch{return false;}
      if(performance.now()>=deadline)return false;await pause(5);
    }
  }
  async status(reference:ProfileReference):Promise<AccountStatus>{
    if(reference?.providerId!==this.#options.dialect||!this.#profiles.has(reference.id))throw new Error('CLI_PROFILE_DENIED');
    if(this.#options.dialect==='gemini')return {status:'unknown',authenticated:false,identityVerified:false};
    const admission=this.#admit(reference);let closed=false;
    try{
      const result=await capture(this.#options.executable,['auth','status'],admission.profile.workspaceDirectory,this.#env(admission.profile.homeDirectory,admission.files.settings,admission.files.defaults));closed=result.closed;
      if(!closed)throw new Error('CLI_STATUS_FAILED');
      const raw=JSON.parse(result.text) as Record<string,unknown>;
      if(raw['configDirectory']!==admission.profile.homeDirectory)throw new Error('CLI_STATUS_PROFILE_MISMATCH');
      if(result.code===1&&raw['authMethod']==='none'&&raw['loggedIn']===false)return {status:'signed_out',authenticated:false,identityVerified:false};
      if(result.code!==0||raw['authMethod']!=='claude.ai'||raw['loggedIn']!==true)return {status:'unknown',authenticated:false,identityVerified:false};
      const identity=typeof raw['email']==='string'&&raw['email'].length>0;
      return {status:'ready',authenticated:true,identityVerified:identity};
    }catch{throw new Error('CLI_STATUS_FAILED');}finally{if(closed)admission.release();}
  }
  async open(reference:ProfileReference,prompt:string,signal:AbortSignal):Promise<JsonProcess>{
    if(signal.aborted)throw new Error('CLI_CANCELLED');
    if(typeof prompt!=='string'||prompt.length>262144||/^\s*\//.test(prompt)||/(^|\s)@/.test(prompt))throw new Error('CLI_PROMPT_DENIED');
    const admission=this.#admit(reference);let child:StdioJsonProcess;
    try{
      const args=this.#options.dialect==='claude-code'?['-p','--output-format','stream-json','--verbose','--include-partial-messages','--tools','','--disallowedTools','*',
        '--restricted','--safe-mode','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--settings',admission.files.settings,'--permission-prompts','none','--no-session-persistence']:['--output-format','stream-json'];
      child=new StdioJsonProcess({executable:this.#options.executable,sha256:this.#options.sha256,args,cwd:admission.profile.workspaceDirectory,
        env:this.#env(admission.profile.homeDirectory,admission.files.settings,admission.files.defaults),input:prompt});
    }catch{admission.release();throw new Error('CLI_LAUNCH_FAILED');}
    let closing:Promise<boolean>|undefined;
    return {next:signal=>child.next(signal),success:()=>child.success(),close:()=>closing??=child.close().then(closed=>{
      if(closed){try{admission.release();}catch{return false;}}return closed;
    })};
  }
}
