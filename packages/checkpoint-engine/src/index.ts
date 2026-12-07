import {normalizeRuleAdmission} from '@agent-studio/rule-engine';
import type {RuleAdmission} from '@agent-studio/rule-engine';
import {normalizeExecutionPolicy} from '@agent-studio/provider-sdk';
import {constants as C,openSync,closeSync,fstatSync,readFileSync,writeFileSync,fsyncSync,lstatSync,mkdirSync,realpathSync,linkSync,unlinkSync,readdirSync} from 'node:fs';
import {join,dirname,isAbsolute} from 'node:path';
import {randomUUID} from 'node:crypto';
import {backupArtifactAllowed,writeBackup,readBackup,restoreBackup,separate} from './backup.js';
export type {PortableBackup} from './backup.js';
import {isDeepStrictEqual} from 'node:util';
import {scope,hash,normalizeContext,buildContext,contextHash,strictKeys,validKey} from '@agent-studio/memory-engine';
import type {MemoryScope,ContextVersion,RecoveryAdmissionProof} from '@agent-studio/memory-engine';
import type {SQLiteExecutionJournal,CheckpointIndex} from '@agent-studio/database';
import type {AccountManager,ManagedRunInput} from '@agent-studio/account-manager';
import type {AgentEvent} from '@agent-studio/provider-sdk';
export interface SnapshotInput {
  readonly executionId:string;readonly sequence:number;readonly gitHead:string|null;readonly worktreeDiff:string;
  readonly artifacts:Readonly<Record<string,string>>;readonly testEvidence:readonly string[];
  readonly modelSettings:Readonly<{model:string|null}>;
}
export interface CheckpointManifest {
  readonly schemaVersion:1;readonly context:ContextVersion;readonly executionId:string;readonly lastEventSequence:number;
  readonly gitHead:string|null;readonly artifactHashes:Readonly<Record<string,string>>;readonly testEvidence:readonly string[];readonly modelSettings:Readonly<{model:string|null}>;
}
export interface Readback {readonly requirementsHash:string;readonly approvedDecisionIds:readonly string[];readonly completedSteps:readonly string[];readonly pendingActions:readonly string[];readonly contextHash:string}
export type FaultStage='blob-fsynced'|'blob-linked'|'blob-published'|'manifest-fsynced'|'manifest-linked'|'manifest-published'|'before-db-commit'|'after-db-commit';
function directory(path:string):string{
  if(!isAbsolute(path))throw new Error('CHECKPOINT_DIRECTORY_DENIED');const missing:string[]=[];
  for(let at=path;;at=dirname(at)){
    try{const s=lstatSync(at);if(!s.isDirectory()||s.isSymbolicLink())throw new Error('CHECKPOINT_DIRECTORY_DENIED');}
    catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;missing.unshift(at);}
    if(dirname(at)===at)break;
  }for(const at of missing)mkdirSync(at,{mode:0o700});
  const s=lstatSync(path);if(realpathSync(path)!==path||s.uid!==process.getuid?.()||(s.mode&0o077))throw new Error('CHECKPOINT_DIRECTORY_DENIED');return path;
}
function sync(path:string):void{const fd=openSync(path,C.O_RDONLY|C.O_NOFOLLOW);try{fsyncSync(fd);}finally{closeSync(fd);}}
function read(path:string):Buffer{
  const fd=openSync(path,C.O_RDONLY|C.O_NOFOLLOW);try{
    const s=fstatSync(fd);if(!s.isFile()||s.nlink!==1||s.uid!==process.getuid?.()||(s.mode&0o077)||s.size>4194304)throw new Error('CHECKPOINT_FILE_DENIED');return readFileSync(fd);
  }finally{closeSync(fd);}
}
function json<T>(value:T):T{return JSON.parse(JSON.stringify(value)) as T;}
function validateManifest(source:CheckpointManifest):CheckpointManifest{
  strictKeys(source,['schemaVersion','context','executionId','lastEventSequence','gitHead','artifactHashes','testEvidence','modelSettings']);
  if(source.schemaVersion!==1||!validKey(source.executionId)||!Number.isSafeInteger(source.lastEventSequence)||source.lastEventSequence<1||source.gitHead!==null&&!/^[a-f0-9]{40,64}$/.test(source.gitHead))throw new Error('INVALID_CHECKPOINT_MANIFEST');
  const context=source.context;strictKeys(context,['projectId','agentId','taskId','revision','hash','content']);
  if(contextHash(context,context.revision,context.content)!==context.hash)throw new Error('CONTEXT_CHECKSUM_MISMATCH');
  strictKeys(source.modelSettings,['model']);if(source.modelSettings.model!==null&&!validKey(source.modelSettings.model))throw new Error('INVALID_MODEL_SETTINGS');
  if(!Array.isArray(source.testEvidence)||!source.testEvidence.length||source.testEvidence.length>1000||source.testEvidence.some(v=>typeof v!=='string'||!v.trim()||v.length>4096))throw new Error('INVALID_TEST_EVIDENCE');
  if(!source.artifactHashes||typeof source.artifactHashes!=='object'||Array.isArray(source.artifactHashes)||Object.keys(source.artifactHashes).length>100)throw new Error('INVALID_ARTIFACTS');
  for(const [name,digest] of Object.entries(source.artifactHashes))if(!/^[a-z][a-z0-9.-]{0,79}$/.test(name)||name.includes('..')||!/^[a-f0-9]{64}$/.test(digest))throw new Error('INVALID_ARTIFACTS');
  if(source.artifactHashes['requirements.txt']!==hash(context.content.requirements)||!source.artifactHashes['worktree.diff'])throw new Error('REQUIREMENTS_ARTIFACT_MISMATCH');
  return json({...source,context:{...scope(context),revision:context.revision,hash:context.hash,content:normalizeContext(context.content)}});
}
export function buildRecoveryInput(context:ContextVersion,maxContextBytes:number):string{
  const built=buildContext(context,maxContextBytes);
  const text=JSON.stringify({recoveryContext:built.text,instruction:'Continue only pending actions after trusted reconciliation. Do not repeat completed steps.'});
  if(text.length>262144)throw new Error('RECOVERY_INPUT_LIMIT');return text;
}
export class CheckpointEngine {
  readonly #journal:SQLiteExecutionJournal;readonly #root:string;readonly #fault:(stage:FaultStage)=>void;
  constructor(journal:SQLiteExecutionJournal,root:string,options:{fault?:(stage:FaultStage)=>void}={}){
    this.#journal=journal;this.#root=directory(root);directory(join(root,'blobs'));directory(join(root,'manifests'));sync(root);this.#fault=options.fault??(()=>{});
    this.#journal.memory.withPublication(()=>this.#reconcile());
  }
  #reconcile():void{
    for(const name of ['blobs','manifests']){
      const dir=join(this.#root,name);directory(dir);
      for(const pendingName of readdirSync(dir)){
        if(!/^\.[a-f0-9-]{36}\.pending$/.test(pendingName))continue;
        const pending=join(dir,pendingName),fd=openSync(pending,C.O_RDONLY|C.O_NOFOLLOW);
        try{
          const s=fstatSync(fd);if(!s.isFile()||s.uid!==process.getuid?.()||(s.mode&0o077)||s.size>4194304||s.nlink<1||s.nlink>2)throw new Error('CHECKPOINT_PENDING_DENIED');
          if(s.nlink===2){const digest=hash(readFileSync(fd)),target=lstatSync(join(dir,digest));if(!target.isFile()||target.isSymbolicLink()||target.ino!==s.ino||target.dev!==s.dev)throw new Error('CHECKPOINT_PENDING_LINK_DENIED');}
        }finally{closeSync(fd);}unlinkSync(pending);
      }sync(dir);
    }
  }
  #publish(kind:'blob'|'manifest',content:string):string{
    const digest=hash(content),dir=join(this.#root,kind==='blob'?'blobs':'manifests'),target=join(dir,digest);directory(dir);
    try{if(hash(read(target))!==digest)throw new Error('CHECKPOINT_EXISTING_CONTENT_CORRUPT');return digest;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
    const pending=join(dir,'.'+randomUUID()+'.pending'),fd=openSync(pending,C.O_WRONLY|C.O_CREAT|C.O_EXCL|C.O_NOFOLLOW,0o600);
    try{writeFileSync(fd,content);fsyncSync(fd);}finally{closeSync(fd);}this.#fault(kind==='blob'?'blob-fsynced':'manifest-fsynced');
    try{try{linkSync(pending,target);this.#fault(kind==='blob'?'blob-linked':'manifest-linked');}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST'||hash(read(target))!==digest)throw e;}}
    finally{unlinkSync(pending);}sync(dir);this.#fault(kind==='blob'?'blob-published':'manifest-published');return digest;
  }
  save(source:MemoryScope,input:SnapshotInput):CheckpointIndex{
    const index=this.#journal.memory.withPublication(()=>{this.#reconcile();return this.#save(source,input);});
    this.#fault('after-db-commit');return index;
  }
  #save(source:MemoryScope,input:SnapshotInput):CheckpointIndex{
    const s=scope(source);strictKeys(input,['executionId','sequence','gitHead','worktreeDiff','artifacts','testEvidence','modelSettings']);
    const context=this.#journal.memory.latest(s);if(!context)throw new Error('CONTEXT_REQUIRED');
    const executionRules=this.#journal.rules.execution(input.executionId);
    if(!executionRules&&this.#journal.rules.required())throw new Error('CHECKPOINT_RULE_PIN_REQUIRED');
    if(executionRules&&(!isDeepStrictEqual(executionRules.ruleVersionHashes,context.content.ruleVersionHashes)||executionRules.context.workflowId!==context.content.workflowVersion))throw new Error('CHECKPOINT_RULE_CONTEXT_MISMATCH');
    if(typeof input.worktreeDiff!=='string'||!input.artifacts||typeof input.artifacts!=='object'||Array.isArray(input.artifacts))throw new Error('INVALID_ARTIFACTS');
    const artifacts={...input.artifacts,'requirements.txt':context.content.requirements,'worktree.diff':input.worktreeDiff},artifactHashes:Record<string,string>={};let bytes=0;
    if(Object.hasOwn(input.artifacts,'requirements.txt')||Object.hasOwn(input.artifacts,'worktree.diff'))throw new Error('RESERVED_ARTIFACT');
    for(const [name,content] of Object.entries(artifacts)){
      if(typeof content!=='string'||(bytes+=Buffer.byteLength(content))>2097152)throw new Error('ARTIFACT_SIZE_LIMIT');artifactHashes[name]=hash(content);
    }
    const manifest=validateManifest({schemaVersion:1,context,executionId:input.executionId,lastEventSequence:input.sequence,gitHead:input.gitHead,
      artifactHashes,testEvidence:input.testEvidence,modelSettings:input.modelSettings});
    for(const content of Object.values(artifacts))this.#publish('blob',content);
    const digest=this.#publish('manifest',JSON.stringify(manifest));
    const index=this.#journal.memory.publish(s,input.executionId,input.sequence,context.revision,digest);this.#fault('before-db-commit');return index;
  }
  restore(source:MemoryScope,expected:{contextHash:string;gitHead:string|null;ruleVersionHashes:readonly string[];workflowVersion:string}):Readonly<{index:CheckpointIndex;manifest:CheckpointManifest;artifacts:Readonly<Record<string,string>>}>{
    const s=scope(source),index=this.#journal.memory.latestCheckpoint(s);if(!index)throw new Error('NO_CHECKPOINT');
    directory(this.#root);directory(join(this.#root,'manifests'));directory(join(this.#root,'blobs'));
    const body=read(join(this.#root,'manifests',index.digest));if(hash(body)!==index.digest)throw new Error('MANIFEST_CHECKSUM_MISMATCH');
    const manifest=validateManifest(JSON.parse(body.toString('utf8')) as CheckpointManifest);
    if(manifest.executionId!==index.executionId||manifest.lastEventSequence!==index.sequence||manifest.context.revision!==index.contextRevision||manifest.context.hash!==index.contextHash||!isDeepStrictEqual(scope(manifest.context),s))throw new Error('CHECKPOINT_INDEX_MISMATCH');
    const latest=this.#journal.memory.latest(s);
    if(latest?.hash!==index.contextHash||expected.contextHash!==index.contextHash||expected.gitHead!==manifest.gitHead||!isDeepStrictEqual(expected.ruleVersionHashes,manifest.context.content.ruleVersionHashes)||expected.workflowVersion!==manifest.context.content.workflowVersion)throw new Error('RECOVERY_CONTEXT_MISMATCH');
    const artifacts:Record<string,string>={};for(const [name,digest] of Object.entries(manifest.artifactHashes)){
      const bytes=read(join(this.#root,'blobs',digest));if(hash(bytes)!==digest)throw new Error('ARTIFACT_CHECKSUM_MISMATCH');artifacts[name]=bytes.toString('utf8');
    }return Object.freeze({index,manifest,artifacts:Object.freeze(artifacts)});
  }
  exportBackup(source:MemoryScope,expected:Parameters<CheckpointEngine['restore']>[1],path:string,selectedArtifacts:readonly string[]):Readonly<{path:string;digest:string;artifactNames:readonly string[]}>{
    if(!Array.isArray(selectedArtifacts)||selectedArtifacts.length>100||new Set(selectedArtifacts).size!==selectedArtifacts.length||selectedArtifacts.some(name=>typeof name!=='string'||!backupArtifactAllowed(name)))throw new Error('INVALID_EXPORT_ALLOWLIST');
    separate(this.#root,path);
    return this.#journal.memory.withPublication(()=>{
      const restored=this.restore(source,expected),artifacts:Record<string,string>={};
      for(const name of new Set(['requirements.txt','worktree.diff',...selectedArtifacts])){
        if(!Object.hasOwn(restored.artifacts,name))throw new Error('EXPORT_ARTIFACT_NOT_FOUND');artifacts[name]=restored.artifacts[name]!;
      }
      const digest=writeBackup(path,{schemaVersion:1,sourceDigest:restored.index.digest,manifest:restored.manifest,artifacts});
      return Object.freeze({path,digest,artifactNames:Object.freeze(Object.keys(artifacts))});
    });
  }
  static verifyBackup(path:string,digest:string,expectedScope:MemoryScope){return readBackup(path,digest,expectedScope,validateManifest);}
  static restoreBackup(path:string,destination:string,digest:string,expectedScope:MemoryScope){return restoreBackup(path,destination,digest,expectedScope,validateManifest);}
  planBackupAdoption(path:string,digest:string,source:MemoryScope){
    const bundle=CheckpointEngine.verifyBackup(path,digest,source);
    return this.#journal.memory.adoptionPlan(source,bundle.manifest.context.content,bundle.sourceDigest,digest);
  }
  adoptBackup(path:string,digest:string,source:MemoryScope,planHash:string,receipt:{approvalRef:string;supervisorRef:string;sideEffectsRef:string}){
    const bundle=CheckpointEngine.verifyBackup(path,digest,source);
    return this.#journal.memory.adopt(source,bundle.manifest.context.content,bundle.sourceDigest,digest,planHash,receipt);
  }
  usesJournal(journal:SQLiteExecutionJournal):boolean{return this.#journal===journal;}
  recover(manager:AccountManager,source:MemoryScope,expected:Parameters<CheckpointEngine['restore']>[1],readback:Readback,
    receipt:{approvalRef:string;supervisorRef:string;sideEffectsRef:string},options:{maxContextBytes:number;executionId:string;timeoutMs?:number;signal?:AbortSignal;admission?:RecoveryAdmissionProof;externalSandboxVerified?:boolean;sourceExecutionId?:string;rulePin?:RuleAdmission}):AsyncIterable<AgentEvent>{
    if(!manager.usesJournal(this.#journal))throw new Error('RECOVERY_JOURNAL_MISMATCH');
    const {index,manifest}=this.restore(source,expected),context=manifest.context;
    const authoritative:Readback={requirementsHash:hash(context.content.requirements),approvedDecisionIds:context.content.decisions.map(d=>d.id),completedSteps:context.content.completedSteps,pendingActions:context.content.pendingActions,contextHash:context.hash};
    if(!isDeepStrictEqual(readback,authoritative))throw new Error('RECOVERY_READBACK_MISMATCH');
    // One-shot durable admission before any external execution; crash never auto replays.
    const recoveryInput=buildRecoveryInput(context,options.maxContextBytes);
    if(options.admission&&(options.admission.inputHash!==hash(recoveryInput)||options.admission.contextHash!==context.hash))throw new Error('RECOVERY_PROOF_INPUT_MISMATCH');
    const origin=this.#journal.memory.recoverySource(source),policy=normalizeExecutionPolicy({trust:origin.policy.trust,externalSandboxVerified:options.externalSandboxVerified===undefined?false:options.externalSandboxVerified});
    if(this.#journal.rules.required()&&(!this.#journal.rules.execution(origin.executionId)||!this.#journal.rules.execution(index.executionId)))throw new Error('RECOVERY_SOURCE_RULE_PIN_REQUIRED');
    if(options.sourceExecutionId!==undefined&&origin.executionId!==options.sourceExecutionId)throw new Error('RECOVERY_SOURCE_CHANGED');
    if(policy.trust==='untrusted'&&!policy.externalSandboxVerified)throw new Error('SANDBOX_REQUIRED');
    if(options.signal?.aborted)throw new Error('RECOVERY_PREPARATION_CANCELLED');
    const rulePin=options.rulePin===undefined?undefined:normalizeRuleAdmission(options.rulePin);
    this.#journal.rules.admit({executionId:options.executionId,projectId:context.projectId,agentId:context.agentId,taskId:context.taskId,bindingId:'preflight',accountId:'preflight',providerId:'preflight'},rulePin);
    this.#journal.memory.claimRecovery(index,options.executionId,receipt,options.admission,origin.executionId,rulePin);
    const request:ManagedRunInput={executionId:options.executionId,taskId:context.taskId,projectId:context.projectId,agentId:context.agentId,
      ...(rulePin?{rulePin}:{}),input:recoveryInput,...(options.admission?{controls:{modelId:options.admission.modelId,configurationRef:options.admission.counterRef,maxOutputTokens:options.admission.maxOutputTokens,tools:'allowed' as const}}:{}),
      ...policy,...(options.timeoutMs?{timeoutMs:options.timeoutMs}:{}),...(options.signal?{signal:options.signal}:{})};
    return manager.execute(request);
  }
}
export {RecoveryCoordinator} from './readback.js';
export type {ReadbackDriver,PreparedRecovery} from './readback.js';
