import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {isAbsolute} from 'node:path';
export type JsonObject=Record<string,unknown>;
export interface JsonProcess {
  next(signal:AbortSignal):Promise<JsonObject|undefined>;
  success():Promise<boolean>;
  close():Promise<boolean>;
}
export interface JsonLaunch {readonly executable:string;readonly sha256:string;readonly args:readonly string[];readonly cwd:string;readonly env:Readonly<Record<string,string>>;readonly input?:string}
/** Trusted launcher primitive, not a verified provider installation or OS sandbox. */
export class StdioJsonProcess implements JsonProcess {
  readonly #child:ReturnType<typeof spawn>;readonly #ended:Promise<void>;#exitCode:number|null=null;
  #queue:JsonObject[]=[];#buffer=Buffer.alloc(0);#total=0;#failed=false;#closed=false;#wake:()=>void=()=>{};#closing:Promise<boolean>|undefined;
  constructor(options:JsonLaunch){
    for(const path of [options.executable,options.cwd])if(!isAbsolute(path)||realpathSync(path)!==path)throw new Error('INVALID_CLI_LAUNCH');
    const stat=lstatSync(options.executable),cwd=lstatSync(options.cwd);
    if(!stat.isFile()||!(stat.mode&0o111)||(stat.mode&0o022)||![0,process.getuid?.()].includes(stat.uid)||!cwd.isDirectory()||(cwd.mode&0o022)||cwd.uid!==process.getuid?.()||
      createHash('sha256').update(readFileSync(options.executable)).digest('hex')!==options.sha256)throw new Error('INVALID_CLI_LAUNCH');
    // Environment is explicit; no inherited user secrets/configuration or shell.
    if(options.input!==undefined&&(typeof options.input!=='string'||Buffer.byteLength(options.input)>1048576))throw new Error('INVALID_CLI_INPUT');
    this.#child=spawn(options.executable,[...options.args],{cwd:options.cwd,env:{...options.env},shell:false,detached:true,stdio:['pipe','pipe','pipe']});
    this.#ended=new Promise(resolve=>{
      this.#child.once('error',()=>{this.#failed=true;this.#wake();});
      this.#child.once('close',code=>{this.#exitCode=code;this.#closed=true;if(this.#buffer.length)this.#failed=true;this.#wake();resolve();});
    });
    this.#child.stdin?.on('error',()=>{});this.#child.stdin?.end(options.input??'');
    this.#child.stderr?.on('data',()=>{});
    this.#child.stdout?.on('data',(chunk:Buffer)=>{
      this.#total+=chunk.length;
      if(this.#failed||this.#total>4194304){this.#failed=true;this.#wake();void this.close();return;}
      this.#buffer=Buffer.concat([this.#buffer,chunk]);let index:number;
      while((index=this.#buffer.indexOf(10))>=0){
        const line=this.#buffer.subarray(0,index);this.#buffer=this.#buffer.subarray(index+1);
        try{
          if(line.length>262144||this.#queue.length>=128)throw new Error();
          const parsed:unknown=JSON.parse(line.toString('utf8'));
          if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error();this.#queue.push(parsed as JsonObject);
        }catch{this.#failed=true;break;}
      }
      if(this.#buffer.length>262144)this.#failed=true;this.#wake();if(this.#failed)void this.close();
    });
  }
  async next(signal:AbortSignal):Promise<JsonObject|undefined>{
    for(;;){
      if(signal.aborted)throw new Error('CLI_CANCELLED');if(this.#failed)throw new Error('CLI_PROTOCOL_ERROR');
      if(this.#queue.length)return this.#queue.shift()!;if(this.#closed)return undefined;
      await new Promise<void>(resolve=>{
        const done=()=>{signal.removeEventListener('abort',done);this.#wake=()=>{};resolve();};
        this.#wake=done;signal.addEventListener('abort',done,{once:true});if(signal.aborted)done();
      });
    }
  }
  async success():Promise<boolean>{return this.#closed&&!this.#failed&&this.#exitCode===0;}
  close():Promise<boolean>{return this.#closing??=this.#stop();}
  async #stop():Promise<boolean>{
    const pid=this.#child.pid;
    const kill=(signal:NodeJS.Signals)=>{if(pid)try{process.kill(-pid,signal);}catch{/* exited */}};
    const wait=async()=>{let timer:ReturnType<typeof setTimeout>|undefined;try{await Promise.race([this.#ended,new Promise<void>(r=>timer=setTimeout(r,300))]);}finally{if(timer)clearTimeout(timer);}};
    const alive=()=>{if(!pid)return false;try{process.kill(-pid,0);return true;}catch(error){return (error as NodeJS.ErrnoException).code!=='ESRCH';}};
    if(alive()){kill('SIGTERM');await wait();}
    if(alive())kill('SIGKILL');
    const deadline=performance.now()+300;
    while(alive()&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,5));
    await wait();return this.#closed&&!alive();
  }
}
