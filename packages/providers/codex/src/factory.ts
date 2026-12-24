import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,realpathSync,rmSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {isAbsolute,join,relative,resolve} from 'node:path';
import {validId} from '@agent-studio/provider-sdk';
import type {ProfileReference} from '@agent-studio/provider-sdk';
import {CodexError,StdioAppServer} from './transport.js';
import type {RpcConnection} from './transport.js';
export interface CodexProfile {
  readonly id:string;readonly homeDirectory:string;readonly workspaceDirectory:string;
}
export interface CodexConnection {readonly connection:RpcConnection;readonly workspace:string;readonly permissionProfile:string}
export interface CodexFactory {
  readonly protocol:Readonly<{streaming:boolean;cancel:boolean;nativeResume:boolean}>;
  open(profile:ProfileReference):Promise<CodexConnection>;
}
export interface ManagedCodexOptions {readonly readOnly?:boolean;readonly executable:string;readonly expectedVersion:string;readonly profiles:readonly CodexProfile[]}
const permissionName='studio_phase1';
function inside(root:string,path:string):boolean{const r=relative(root,path);return r===''||(!r.startsWith('../')&&r!=='..'&&!isAbsolute(r));}
function canonicalDirectory(path:string,privateMode:boolean):string{
  if(!isAbsolute(path))throw new CodexError('INVALID_PROFILE');
  const canonical=realpathSync(path),s=lstatSync(path);
  if(canonical!==resolve(path)||s.isSymbolicLink()||!s.isDirectory()||s.uid!==process.getuid?.()||
    (privateMode?(s.mode&0o077)!==0:(s.mode&0o022)!==0))
    throw new CodexError('INVALID_PROFILE');
  return canonical;
}
function workspacePreflight(workspace:string):void{
  // Parent server is trusted: do not discover project-local hooks/MCP/config.
  for(const name of ['.codex','.mcp.json','.claude'])if(existsSync(join(workspace,name)))throw new CodexError('INVALID_PROFILE');
  let visited=0;
  const visit=(directory:string)=>{
    for(const name of readdirSync(directory)){
      if(++visited>20000)throw new CodexError('INVALID_PROFILE');
      const path=join(directory,name),s=lstatSync(path);
      if(s.isSymbolicLink()||!s.isDirectory()&&!s.isFile()||s.isFile()&&s.nlink!==1)throw new CodexError('INVALID_PROFILE');
      if(s.isDirectory())visit(path);
    }
  };visit(workspace);
}
function schemas(directory:string):string[]{
  const values:string[]=[];
  for(const name of readdirSync(directory)){
    const path=join(directory,name),s=lstatSync(path);
    if(s.isDirectory())values.push(...schemas(path));else if(name.endsWith('.json'))values.push(readFileSync(path,'utf8'));
  }return values;
}
export class ManagedCodexFactory implements CodexFactory {
  readonly protocol:Readonly<{streaming:boolean;cancel:boolean;nativeResume:boolean}>;
  readonly verification:Readonly<{version:string;binarySha256:string;methods:readonly string[]}>;
  readonly #executable:string;readonly #profiles=new Map<string,CodexProfile>();
  readonly #binary:{size:number;mtime:number;inode:number};
  readonly #readOnly:boolean;
  private constructor(options:ManagedCodexOptions,version:string,methods:readonly string[]){
    this.#readOnly=options.readOnly===true;
    this.#executable=realpathSync(options.executable);const stat=lstatSync(this.#executable);
    if(!stat.isFile()||(stat.mode&0o111)===0||(stat.mode&0o022)!==0||![0,process.getuid?.()].includes(stat.uid))throw new CodexError('INVALID_LAUNCH');
    this.#binary={size:stat.size,mtime:stat.mtimeMs,inode:stat.ino};
    this.verification=Object.freeze({version,binarySha256:createHash('sha256').update(readFileSync(this.#executable)).digest('hex'),methods:Object.freeze([...methods])});
    this.protocol=Object.freeze({streaming:true,cancel:methods.includes('turn/interrupt'),nativeResume:methods.includes('thread/resume')});
    for(const original of options.profiles){
      if(!validId(original.id)||this.#profiles.has(original.id))throw new CodexError('INVALID_PROFILE');
      const homeDirectory=canonicalDirectory(original.homeDirectory,true),workspaceDirectory=canonicalDirectory(original.workspaceDirectory,false);
      if(inside(homeDirectory,workspaceDirectory)||inside(workspaceDirectory,homeDirectory))throw new CodexError('INVALID_PROFILE');
      for(const other of this.#profiles.values())if(inside(homeDirectory,other.homeDirectory)||inside(other.homeDirectory,homeDirectory)||
        inside(workspaceDirectory,other.workspaceDirectory)||inside(other.workspaceDirectory,workspaceDirectory)||
        inside(workspaceDirectory,other.homeDirectory)||inside(other.homeDirectory,workspaceDirectory)||inside(homeDirectory,other.workspaceDirectory)||inside(other.workspaceDirectory,homeDirectory))
        throw new CodexError('INVALID_PROFILE');
      workspacePreflight(workspaceDirectory);
      this.#profiles.set(original.id,Object.freeze({id:original.id,homeDirectory,workspaceDirectory}));
    }
  }
  static async create(options:ManagedCodexOptions):Promise<ManagedCodexFactory>{
    if(!isAbsolute(options.executable)||!options.expectedVersion||!options.profiles.length)throw new CodexError('INVALID_LAUNCH');
    const executable=realpathSync(options.executable),temporary=realpathSync(mkdtempSync(join(tmpdir(),'agent-studio-codex-schema-')));
    try{
      const binary=lstatSync(executable);
      if(!binary.isFile()||(binary.mode&0o111)===0||(binary.mode&0o022)!==0||![0,process.getuid?.()].includes(binary.uid))throw new CodexError('INVALID_LAUNCH');
      const beforeDigest=createHash('sha256').update(readFileSync(executable)).digest('hex');
      const home=join(temporary,'empty-home');mkdirSync(home,{mode:0o700});
      const env={PATH:'/usr/bin:/bin:/usr/sbin:/sbin',HOME:home,CODEX_HOME:home};
      const version=spawnSync(executable,['--version'],{cwd:temporary,env,encoding:'utf8',timeout:10000,maxBuffer:65536});
      const matched=/^codex-cli ([^\s]+)\s*$/.exec(version.stdout?.trim()??'');
      if(version.status!==0||matched?.[1]!==options.expectedVersion)throw new CodexError('UNSUPPORTED_PROTOCOL');
      const output=join(temporary,'schema');
      const generated=spawnSync(executable,['-c','cli_auth_credentials_store="ephemeral"','app-server','generate-json-schema','--experimental','--out',output],
        {cwd:temporary,env,encoding:'utf8',timeout:20000,maxBuffer:65536});
      if(generated.status!==0)throw new CodexError('UNSUPPORTED_PROTOCOL');
      const content=schemas(output),methods=['initialize','account/read','account/login/start','account/login/cancel','thread/start','thread/resume','turn/start','turn/interrupt']
        .filter(method=>content.some(text=>text.includes(JSON.stringify(method))));
      if(['initialize','account/read','thread/start','turn/start'].some(method=>!methods.includes(method)))throw new CodexError('UNSUPPORTED_PROTOCOL');
      const factory=new ManagedCodexFactory({...options,executable},matched[1],methods);
      if(factory.verification.binarySha256!==beforeDigest)throw new CodexError('INVALID_LAUNCH');return factory;
    }catch(error){throw error instanceof CodexError?error:new CodexError('INVALID_LAUNCH');}
    finally{rmSync(temporary,{recursive:true,force:true});}
  }
  #permissions(profile:CodexProfile){
    const rules:Record<string,string>={':root':'deny',':minimal':'read',':tmpdir':'deny',':slash_tmp':'deny',
      [profile.workspaceDirectory]:this.#readOnly?'read':'write',[join(profile.workspaceDirectory,'.git')]:'read'};
    const inline='{'+Object.entries(rules).map(([path,access])=>JSON.stringify(path)+'='+JSON.stringify(access)).join(',')+'}';
    return [
      '-c',`permissions.${permissionName}.filesystem=${inline}`,'-c',`permissions.${permissionName}.network.enabled=false`,...(this.#readOnly?['-c','web_search="disabled"']:[])];
  }
  #verified=false;
  get sandboxVerified(){return this.#verified;}
  verifyReadOnlySandbox(){
    this.#verified=false;
    if(!this.#readOnly||process.platform!=='darwin')throw new CodexError('ENFORCEMENT_UNVERIFIED');
    for(const profile of this.#profiles.values()){
      const {workspaceDirectory:cwd,homeDirectory:home}=profile;
      // Check the actual CLI profile, including positive access and OS denials.
      const probe=`set -u
        /bin/ls -d . >/dev/null || exit 2
        denied(){
          result=$("$@" 2>&1 >/dev/null) && exit 3
          case "$result" in *"Operation not permitted") ;; *) exit 4;; esac
        }
        denied /bin/ls ..
        denied /bin/mkdir .studio-write-probe-$$
        denied /usr/bin/nc -zv -w1 127.0.0.1 1`;
      const check=spawnSync(this.#executable,['sandbox','-P',permissionName,...this.#permissions(profile),'/bin/sh','-c',probe],
        {cwd,env:{HOME:home,CODEX_HOME:home,PATH:'/usr/bin:/bin',LC_ALL:'C'},timeout:10000,stdio:'ignore'});
      if(check.status!==0)throw new CodexError('ENFORCEMENT_UNVERIFIED',check.status);
    }
    this.#verified=true;
  }
  async open(reference:ProfileReference):Promise<CodexConnection>{
    const profile=this.#profiles.get(reference.id);
    if(reference.providerId!=='codex'||!profile)throw new CodexError('INVALID_PROFILE');
    canonicalDirectory(profile.homeDirectory,true);canonicalDirectory(profile.workspaceDirectory,false);workspacePreflight(profile.workspaceDirectory);
    const binary=lstatSync(this.#executable);
    if(!binary.isFile()||(binary.mode&0o111)===0||(binary.mode&0o022)!==0||![0,process.getuid?.()].includes(binary.uid)||
      binary.size!==this.#binary.size||binary.mtimeMs!==this.#binary.mtime||binary.ino!==this.#binary.inode||
      createHash('sha256').update(readFileSync(this.#executable)).digest('hex')!==this.verification.binarySha256)throw new CodexError('INVALID_LAUNCH');
    const args=['-c','cli_auth_credentials_store="file"','-c','default_permissions='+JSON.stringify(permissionName),...this.#permissions(profile),'app-server','--stdio'];
    const lock=join(profile.homeDirectory,'.agent-studio-broker.lock');
    try{mkdirSync(lock,{mode:0o700});}catch{throw new CodexError('EXECUTION_ALREADY_ACTIVE');}
    const inode=lstatSync(lock).ino;
    try{
      const child=new StdioAppServer({executable:this.#executable,args,cwd:profile.workspaceDirectory,
        env:{PATH:'/usr/bin:/bin:/usr/sbin:/sbin',HOME:profile.homeDirectory,CODEX_HOME:profile.homeDirectory}});
      let shutdown:Promise<boolean>|undefined;
      const connection:RpcConnection={request:(...a)=>child.request(...a),notify:(...a)=>child.notify(...a),next:(...a)=>child.next(...a),close:()=>{
        shutdown??=child.close().then(closed=>{
          if(closed){try{if(lstatSync(lock).ino!==inode)return false;rmdirSync(lock);}catch{return false;}}
          return closed;
        });return shutdown;
      }};
      return Object.freeze({connection,workspace:profile.workspaceDirectory,permissionProfile:permissionName});
    }catch(error){try{if(lstatSync(lock).ino===inode)rmdirSync(lock);}catch{/* fail closed */}throw error instanceof CodexError?error:new CodexError('INVALID_LAUNCH');}
  }
}
