import {createHash} from 'node:crypto';
import {types} from 'node:util';
import type {HandoffCriterionVerifier} from '@agent-studio/database';
import {assertSafeArtifactText} from '@agent-studio/provider-sdk/text-safety';
export interface DesignFile {path:string;sha256:string;imports:string[];content:string|null}
export interface DesignInventory {schemaVersion:1;projectId:string;generation:number;scanner:string;files:DesignFile[];screens:{id:string;appId:string;path:string}[];unsupported:string[]}
export interface DesignMaster {id:string;version:number;implementation:string;sha256:string;mapping:string;design:string;designHash:string;tokens:string;tokensHash:string;variants:string[];states:string[];criteria:string[]}
export interface DesignContract {runId:string|null;executionId:string|null;id:string;version:number;projectId:string;inventoryHash:string;requirementsHash:string;baseline:{path:string;sha256:string};masters:DesignMaster[];screens:{id:string;masters:string[]}[];targets:{id:string;viewport:string;theme:string;locale:string}[];apps:{id:string;baselineHash:string;pins:{masterId:string;version:number;sha256:string}[];migration:null|{state:'pending'|'migrated'|'rollback';fromHash:string;toHash:string;approvalRef:string;rollbackRef:string}}[];exceptions:{key:string;reason:string;approvalRef:string}[]}
export interface DesignCell {screenId:string;masterId:string;variant:string;state:string;targetId:string;criterionId:string;status:'PASS'|'FAIL'|'BLOCKED'|'NOT_RUN'|'NOT_APPLICABLE';evidence:{ref:string;sha256:string;kind:'test'|'visual'}[]}
export interface DesignReport {kind:'design-consistency-report';contractHash:string;inventoryHash:string;requirementsHash:string;approvalRef:string;status:'PASS'|'FAIL'|'BLOCKED';issues:string[];impacts:{masterId:string;screens:string[];modules:string[]}[];cells:DesignCell[];verifications:{key:string;verifierRef:string}[];hash:string}
export interface DesignVerifierOptions {scan:()=>DesignInventory;authorize:(input:Readonly<{contractHash:string;projectId:string}>)=>{approvalRef:string}|null;verifyEvidence:(input:Readonly<{contractHash:string;inventoryHash:string;cell:DesignCell;target:DesignContract['targets'][number]}>)=>{status:DesignCell['status'];verifierRef:string}|null}
function deny(code:string):never{throw Error('DESIGN_'+code);}
function copy<T>(value:T):T{
 let nodes=0;const walk=(v:unknown,depth=0):void=>{
  if(++nodes>100000||depth>24)deny('DATA_BUDGET');
  if(v===null||typeof v==='string'||typeof v==='boolean')return;
  if(typeof v==='number'){if(!Number.isFinite(v))deny('DATA');return;}
  if(typeof v!=='object'||types.isProxy(v))deny('DATA');
  if(Array.isArray(v)){
   if(v.length>4096||Reflect.ownKeys(v).length!==v.length+1)deny('DATA');
   for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!('value'in d)||!d.enumerable)deny('DATA');walk(d.value,depth+1);}return;
  }
  if(![Object.prototype,null].includes(Object.getPrototypeOf(v)))deny('DATA');
  for(const k of Reflect.ownKeys(v)){const d=Object.getOwnPropertyDescriptor(v,k)!;if(typeof k!=='string'||!('value'in d)||!d.enumerable)deny('DATA');walk(d.value,depth+1);}
 };
 walk(value);const canonical=(v:any):any=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 const text=JSON.stringify(canonical(value));if(Buffer.byteLength(text)>2097152)deny('DATA_BUDGET');return JSON.parse(text) as T;
}
function freeze<T>(v:T):T{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
export function designTextHash(text:string){return createHash('sha256').update(text).digest('hex');}
export function designHash(value:unknown){return designTextHash(JSON.stringify(copy(value)));}
function record(v:unknown,keys:string[]):asserts v is Record<string,any>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join('|')!==[...keys].sort().join('|'))deny('SHAPE');}
function list<T>(v:T[],max=256):T[]{if(!Array.isArray(v)||v.length>max)deny('LIST');return v;}
function id(v:unknown):string{if(typeof v!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(v))deny('ID');return v;}
function path(v:unknown):string{if(typeof v!=='string'||v.length>240||!/^[-A-Za-z0-9_./]+$/.test(v)||v.startsWith('/')||v.split('/').some(p=>!p||p==='.'||p==='..'||p.startsWith('.')))deny('PATH');return v;}
function digest(v:unknown):string{if(typeof v!=='string'||!/^([a-f0-9]{64})$/.test(v))deny('HASH');return v;}
function integer(v:unknown){if(!Number.isSafeInteger(v)||Number(v)<1)deny('VERSION');}
function unique<T>(values:T[],key:(v:T)=>string){const keys=values.map(key);if(new Set(keys).size!==keys.length)deny('DUPLICATE');}
function ids(v:string[],max=32){list(v,max).forEach(id);unique(v,x=>x);if(!v.length)deny('EMPTY');}
function inventory(source:DesignInventory){const v=copy(source);record(v,['schemaVersion','projectId','generation','scanner','files','screens','unsupported']);if(v.schemaVersion!==1)deny('INVENTORY_SCHEMA');id(v.projectId);integer(v.generation);id(v.scanner);list(v.unsupported).forEach(id);
 for(const f of list(v.files,512)){record(f,['path','sha256','imports','content']);path(f.path);digest(f.sha256);list(f.imports,256).forEach(path);unique(f.imports,x=>x);if(f.content!==null&&(typeof f.content!=='string'||designTextHash(f.content)!==f.sha256))deny('SOURCE_HASH');}
 unique(v.files,f=>f.path);for(const f of v.files)if(f.imports.some(p=>!v.files.some(g=>g.path===p)))deny('UNRESOLVED_IMPORT');
 for(const s of list(v.screens)){record(s,['id','appId','path']);id(s.id);id(s.appId);path(s.path);if(!v.files.some(f=>f.path===s.path))deny('SCREEN_SOURCE');}unique(v.screens,s=>s.id);unique(v.screens,s=>s.path);if(!v.screens.length)deny('EMPTY');
 const masterPaths=new Set(v.files.filter(f=>f.path.endsWith('.master.json')).map(f=>{if(f.content===null)deny('MAPPING_REQUIRED');return (JSON.parse(f.content) as {implementation:string}).implementation;}));
 const views=v.files.filter(f=>/-view\.(jsx|tsx)$/.test(f.path)&&!masterPaths.has(f.path)).map(f=>f.path).sort();
 if(views.join('|')!==v.screens.map(s=>s.path).sort().join('|'))deny('SCREEN_INVENTORY');
 return freeze(v);
}
function contract(source:DesignContract){const c=copy(source);record(c,['runId','executionId','id','version','projectId','inventoryHash','requirementsHash','baseline','masters','screens','targets','apps','exceptions']);if(c.runId!==null)id(c.runId);if(c.executionId!==null)id(c.executionId);if((c.runId===null)!==(c.executionId===null))deny('RUN_SCOPE');id(c.id);id(c.projectId);integer(c.version);digest(c.inventoryHash);digest(c.requirementsHash);record(c.baseline,['path','sha256']);path(c.baseline.path);digest(c.baseline.sha256);
 for(const m of list(c.masters,32)){record(m,['id','version','implementation','sha256','mapping','design','designHash','tokens','tokensHash','variants','states','criteria']);id(m.id);integer(m.version);[m.implementation,m.mapping,m.design,m.tokens].forEach(path);[m.sha256,m.designHash,m.tokensHash].forEach(digest);ids(m.variants);ids(m.states);ids(m.criteria,16);}unique(c.masters,m=>m.id);unique(c.masters,m=>m.implementation);unique(c.masters,m=>m.mapping);if(!c.masters.length)deny('EMPTY');
 for(const s of list(c.screens)){record(s,['id','masters']);id(s.id);list(s.masters,32).forEach(id);unique(s.masters,x=>x);if(s.masters.some(m=>!c.masters.some(x=>x.id===m)))deny('UNKNOWN_MASTER');}unique(c.screens,s=>s.id);
 for(const t of list(c.targets,32)){record(t,['id','viewport','theme','locale']);[t.id,t.viewport,t.theme,t.locale].forEach(id);}unique(c.targets,t=>t.id);unique(c.targets,t=>JSON.stringify([t.viewport,t.theme,t.locale]));if(!c.targets.length)deny('EMPTY');
 for(const a of list(c.apps,32)){record(a,['id','baselineHash','pins','migration']);id(a.id);digest(a.baselineHash);for(const p of list(a.pins,32)){record(p,['masterId','version','sha256']);id(p.masterId);integer(p.version);digest(p.sha256);}unique(a.pins,p=>p.masterId);if(a.migration!==null){record(a.migration,['state','fromHash','toHash','approvalRef','rollbackRef']);if(!['pending','migrated','rollback'].includes(a.migration.state))deny('MIGRATION');[a.migration.fromHash,a.migration.toHash].forEach(digest);id(a.migration.approvalRef);id(a.migration.rollbackRef);}}unique(c.apps,a=>a.id);
 for(const e of list(c.exceptions,256)){record(e,['key','reason','approvalRef']);if(typeof e.key!=='string'||e.key.length>1024||typeof e.reason!=='string'||!e.reason.trim()||e.reason.length>2048)deny('EXCEPTION');id(e.approvalRef);assertSafeArtifactText(e.reason);}unique(c.exceptions,e=>e.key);return freeze(c);
}
export function designCellKey(c:Pick<DesignCell,'screenId'|'masterId'|'variant'|'state'|'targetId'|'criterionId'>){return [c.screenId,c.masterId,c.variant,c.state,c.targetId,c.criterionId].map(id).join('/');}
function cells(source:DesignCell[]){const rows=copy(source);for(const r of list(rows,4096)){record(r,['screenId','masterId','variant','state','targetId','criterionId','status','evidence']);designCellKey(r);if(!['PASS','FAIL','BLOCKED','NOT_RUN','NOT_APPLICABLE'].includes(r.status))deny('VERDICT');for(const e of list(r.evidence,16)){record(e,['ref','sha256','kind']);id(e.ref);digest(e.sha256);if(!['test','visual'].includes(e.kind))deny('EVIDENCE');}unique(r.evidence,e=>e.ref);}unique(rows,designCellKey);return freeze(rows.sort((a,b)=>designCellKey(a).localeCompare(designCellKey(b))));}
function sync<T>(fn:()=>T):T{const r=fn();if(types.isPromise(r)){void r.catch(()=>{});deny('ASYNC_CALLBACK');}return copy(r);}
export function createDesignConsistencyGate(options:DesignVerifierOptions){
 if(types.isProxy(options))deny('OPTIONS');record(options,['scan','authorize','verifyEvidence']);const captured:Record<string,Function>={};
 for(const k of ['scan','authorize','verifyEvidence']){const d=Object.getOwnPropertyDescriptor(options,k)!;if(!('value'in d)||typeof d.value!=='function')deny('OPTIONS');captured[k]=d.value;}
 let busy=false;
 function verify(source:DesignContract,input:DesignCell[]):DesignReport{
  if(busy)deny('BUSY');busy=true;
  try{
   const c=contract(source),rows=cells(input),scan=inventory(sync(()=>captured['scan']!())),scanHash=designHash(scan),contractHash=designHash(c),issues:string[]=[];
   if(c.projectId!==scan.projectId||scanHash!==c.inventoryHash)deny('STALE_INVENTORY');if(scan.unsupported.length)deny('UNSUPPORTED_INVENTORY');
   const approval=sync(()=>captured['authorize']!(freeze({contractHash,projectId:c.projectId})));record(approval,['approvalRef']);id(approval.approvalRef);
   const file=(name:string,hash?:string)=>{const f=scan.files.find(f=>f.path===name);if(!f||hash!==undefined&&f.sha256!==hash)deny('PIN_MISMATCH');return f;};
   file(c.baseline.path,c.baseline.sha256);
   if(scan.files.filter(f=>f.path.endsWith('.master.json')).map(f=>f.path).sort().join('|')!==c.masters.map(m=>m.mapping).sort().join('|'))deny('MASTER_COVERAGE');
   if(scan.screens.map(s=>s.id).sort().join('|')!==c.screens.map(s=>s.id).sort().join('|')||[...new Set(scan.screens.map(s=>s.appId))].sort().join('|')!==c.apps.map(a=>a.id).sort().join('|'))deny('SCREEN_COVERAGE');
   const reaches=(start:string,target:string)=>{const seen=new Set<string>(),queue=[start];while(queue.length){const n=queue.pop()!;if(n===target)return true;if(seen.has(n))continue;seen.add(n);queue.push(...file(n).imports);}return false;};
   const impacts=c.masters.map(m=>{
    file(m.implementation,m.sha256);file(m.design,m.designHash);file(m.tokens,m.tokensHash);
    const mapping=file(m.mapping);if(mapping.content===null)deny('MAPPING_REQUIRED');const b=copy(JSON.parse(mapping.content));record(b,['masterId','version','implementation','design','tokens']);if(designHash(b)!==designHash({masterId:m.id,version:m.version,implementation:m.implementation,design:m.design,tokens:m.tokens}))deny('MAPPING_MISMATCH');
    const actual=scan.screens.filter(s=>reaches(s.path,m.implementation)).map(s=>s.id).sort(),declared=c.screens.filter(s=>s.masters.includes(m.id)).map(s=>s.id).sort();
    if(actual.join('|')!==declared.join('|'))deny('CONSUMER_COVERAGE');
    return {masterId:m.id,screens:actual,modules:scan.files.filter(f=>f.path!==m.implementation&&reaches(f.path,m.implementation)).map(f=>f.path).sort()};
   });
   for(const f of scan.files.filter(f=>/\.(jsx|tsx)$/.test(f.path))){
    if(scan.screens.filter(s=>s.path!==f.path&&reaches(s.path,f.path)).length>1&&!c.masters.some(m=>m.implementation===f.path))deny('UNMAPPED_SHARED_COMPONENT');
   }
   for(const a of c.apps){if(a.baselineHash!==c.baseline.sha256)issues.push('BASELINE_PENDING:'+a.id);if(a.migration?.state==='pending')issues.push('MIGRATION_PENDING:'+a.id);if(a.migration&&a.migration.toHash!==a.baselineHash)deny('MIGRATION_TARGET');if(a.pins.length!==c.masters.length||c.masters.some(m=>!a.pins.some(p=>p.masterId===m.id&&p.version===m.version&&p.sha256===m.sha256)))issues.push('MASTER_PIN_PENDING:'+a.id);}
   const expected=new Set<string>();for(const impact of impacts){const m=c.masters.find(m=>m.id===impact.masterId)!;for(const screenId of impact.screens)for(const variant of m.variants)for(const state of m.states)for(const t of c.targets)for(const criterionId of m.criteria){expected.add(designCellKey({screenId,masterId:m.id,variant,state,targetId:t.id,criterionId}));if(expected.size>4096)deny('MATRIX_BUDGET');}}
   if(!expected.size)deny('NO_CONSUMERS');if(rows.length!==expected.size||rows.some(r=>!expected.has(designCellKey(r))))deny('MATRIX_COVERAGE');if(c.exceptions.some(e=>!expected.has(e.key)))deny('EXCEPTION_SCOPE');
   const verifications:{key:string;verifierRef:string}[]=[];let failed=false;
   for(const cell of rows){const key=designCellKey(cell);if(cell.status==='NOT_RUN'||cell.status==='BLOCKED'){issues.push('UNVERIFIED:'+key);continue;}if(cell.status==='NOT_APPLICABLE'&&!c.exceptions.some(e=>e.key===key))deny('EXCEPTION_REQUIRED');if(!cell.evidence.some(e=>e.kind==='test')||!cell.evidence.some(e=>e.kind==='visual'))deny('EVIDENCE_REQUIRED');const result=sync(()=>captured['verifyEvidence']!(freeze({contractHash,inventoryHash:scanHash,cell,target:c.targets.find(t=>t.id===cell.targetId)!})));record(result,['status','verifierRef']);id(result.verifierRef);if(result.status!==cell.status)deny('VERDICT_MISMATCH');verifications.push({key,verifierRef:result.verifierRef});if(cell.status==='FAIL')failed=true;}
   for(const proof of verifications){
    const cell=rows.find(r=>designCellKey(r)===proof.key)!;
    const again=sync(()=>captured['verifyEvidence']!(freeze({contractHash,inventoryHash:scanHash,cell,target:c.targets.find(t=>t.id===cell.targetId)!})));
    record(again,['status','verifierRef']);
    if(again.status!==cell.status||again.verifierRef!==proof.verifierRef)deny('EVIDENCE_CHANGED');
   }
   if(designHash(inventory(sync(()=>captured['scan']!())))!==scanHash)deny('INVENTORY_CHANGED');
   const base={kind:'design-consistency-report' as const,contractHash,inventoryHash:scanHash,requirementsHash:c.requirementsHash,approvalRef:approval.approvalRef as string,status:failed?'FAIL' as const:issues.length?'BLOCKED' as const:'PASS' as const,issues:issues.sort(),impacts,cells:rows,verifications};return freeze({...base,hash:designHash(base)});
  }finally{busy=false;}
 }
 function criterion(contractSource:DesignContract,rowSource:DesignCell[]):HandoffCriterionVerifier{
  const c=contract(contractSource),rows=cells(rowSource);
  return input=>{
   if(input.projectId!==c.projectId||input.runId!==c.runId||input.executionId!==c.executionId||input.requirementsHash!==c.requirementsHash||!c.masters.some(m=>m.criteria.includes(input.criterion.id)))deny('HANDOFF_SCOPE');
   const report=verify(c,rows);
   const matching=input.artifacts.filter(a=>a.kind==='artifact').some(a=>{try{return designHash(JSON.parse(a.text))===designHash(report);}catch{return false;}});
   if(!matching)deny('HANDOFF_REPORT_REQUIRED');return {status:report.status,verifierRef:'design-'+report.hash};
  };
 }
 return Object.freeze({verify,criterion});
}
