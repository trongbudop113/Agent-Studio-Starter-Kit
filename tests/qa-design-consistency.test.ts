import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createDesignConsistencyGate,designHash,designTextHash,designCellKey} from '@agent-studio/studio/design-consistency';
import type {DesignCell,DesignInventory} from '@agent-studio/studio/design-consistency';
import {designFixture} from './design-consistency-helpers.ts';
// Build/QA-only static scanner uses the existing installed compiler.
import {scanDesignInventory,stableDesignScan} from '../scripts/design-inventory.mjs';
const clone=<T>(v:T):T=>structuredClone(v);

test('QA-DC01 full nested consumers and matrix return frozen attributable report',()=>{
 const f=designFixture(),r=f.gate.verify(f.c,f.rows);
 assert.equal(r.status,'PASS');assert.deepEqual(r.impacts[0]!.screens,['a','b']);
 assert.ok(r.impacts[0]!.modules.includes('ui/wrapper.tsx'));assert.equal(r.verifications.length,4);
 assert.equal(r.hash,designHash(Object.fromEntries(Object.entries(r).filter(([k])=>k!=='hash'))));
 assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.cells[0]!.evidence));
});

test('QA-DC02 project/generation/source drift and malformed retained contents fail closed',()=>{
 for(const change of [(s:DesignInventory)=>{s.projectId='foreign';},(s:DesignInventory)=>{s.generation++;},(s:DesignInventory)=>{s.files[0]!.sha256='0'.repeat(64);}]){
  const f=designFixture();const s=clone(f.scan);change(s);f.scan=s;assert.throws(()=>f.gate.verify(f.c,f.rows),/STALE_INVENTORY/);
 }
 const f=designFixture(),s=clone(f.scan);s.files.find(x=>x.content!==null)!.content='altered mapping';f.scan=s;
 assert.throws(()=>f.gate.verify(f.c,f.rows),/SOURCE_HASH/);
});

test('QA-DC03 missing nested consumer and missing master mapping cannot be approved as complete',()=>{
 const f=designFixture(),s=clone(f.scan);s.files.find(x=>x.path==='ui/wrapper.tsx')!.imports=[];
 f.scan=s;const c={...f.c,inventoryHash:designHash(s)};assert.throws(()=>f.gate.verify(c,f.rows),/CONSUMER_COVERAGE/);
 const g=designFixture(),t=clone(g.scan);t.files.push({path:'ui/hidden.master.json',sha256:designTextHash('{}'),content:'{}',imports:[]});g.scan=t;
 assert.throws(()=>g.gate.verify({...g.c,inventoryHash:designHash(t)},g.rows),/MASTER_COVERAGE/);
});

test('QA-DC04 every discovered screen/app must be in contract even an orphan screen',()=>{
 const f=designFixture(),s=clone(f.scan);s.files.push({path:'ui/orphan-view.tsx',sha256:designTextHash('orphan'),imports:[],content:null});
 s.screens.push({id:'orphan',appId:'new-app',path:'ui/orphan-view.tsx'});f.scan=s;
 assert.throws(()=>f.gate.verify({...f.c,inventoryHash:designHash(s)},f.rows),/SCREEN_COVERAGE/);
});

test('QA-DC05 matrix missing/duplicate/foreign context never becomes PASS',()=>{
 const f=designFixture();assert.throws(()=>f.gate.verify(f.c,f.rows.slice(1)),/MATRIX_COVERAGE/);
 assert.throws(()=>f.gate.verify(f.c,[...f.rows,f.rows[0]!]),/DUPLICATE/);
 for(const patch of [{targetId:'foreign'},{criterionId:'AC99'},{state:'hover'},{variant:'detached'},{screenId:'unknown'}]){
  const rows=clone(f.rows);Object.assign(rows[0]!,patch);assert.throws(()=>f.gate.verify(f.c,rows),/MATRIX_COVERAGE/);
 }
});

test('QA-DC06 visual-only evidence and independent verdict disagreement are rejected',()=>{
 const f=designFixture(),rows=clone(f.rows);rows[0]!.evidence=rows[0]!.evidence.filter(e=>e.kind==='visual');
 assert.throws(()=>f.gate.verify(f.c,rows),/EVIDENCE_REQUIRED/);
 const gate=createDesignConsistencyGate({...f.options,verifyEvidence:()=>({status:'FAIL',verifierRef:'independent-failure'})});
 assert.throws(()=>gate.verify(f.c,f.rows),/VERDICT_MISMATCH/);
 f.evidence.set(f.rows[0]!.evidence[0]!.ref,'0'.repeat(64));assert.throws(()=>f.gate.verify(f.c,f.rows));
});

test('QA-DC07 NOT_RUN/BLOCKED and actual FAIL are preserved separately',()=>{
 const f=designFixture(),rows=clone(f.rows);rows[0]!.status='NOT_RUN';rows[1]!.status='BLOCKED';
 const r=f.gate.verify(f.c,rows);assert.equal(r.status,'BLOCKED');assert.equal(r.issues.filter(x=>x.startsWith('UNVERIFIED:')).length,2);
 rows[2]!.status='FAIL';const failed=f.gate.verify(f.c,rows);assert.equal(failed.status,'FAIL');assert.equal(failed.cells.filter(c=>c.status==='FAIL').length,1);
});

test('QA-DC08 not-applicable requires exact approved exception and evidence',()=>{
 const f=designFixture(),rows=clone(f.rows);rows[0]!.status='NOT_APPLICABLE';
 assert.throws(()=>f.gate.verify(f.c,rows),/EXCEPTION_REQUIRED/);
 const c={...f.c,exceptions:[{key:designCellKey(rows[0]!),reason:'Synthetic approved noninteractive state',approvalRef:'approved-exception'}]};
 assert.equal(f.gate.verify(c,rows).status,'PASS');
 const denied=createDesignConsistencyGate({...f.options,authorize:()=>null});assert.throws(()=>denied.verify(c,rows));
 assert.throws(()=>f.gate.verify({...c,exceptions:[{...c.exceptions[0]!,key:'unrelated'}]},rows),/EXCEPTION_SCOPE/);
});

test('QA-DC09 pinned old app/pending migration blocks global sync and invalid target is denied',()=>{
 const f=designFixture(),c=clone(f.c);c.apps[0]!.pins[0]!.version=0;assert.throws(()=>f.gate.verify(c,f.rows),/VERSION/);
 c.apps[0]!.pins[0]!.version=2;assert.equal(f.gate.verify(c,f.rows).status,'BLOCKED');
 c.apps[0]!.migration={state:'pending',fromHash:'1'.repeat(64),toHash:c.apps[0]!.baselineHash,approvalRef:'approved-migration',rollbackRef:'approved-rollback'};
 assert.ok(f.gate.verify(c,f.rows).issues.includes('MIGRATION_PENDING:app'));
 c.apps[0]!.migration.toHash='2'.repeat(64);assert.throws(()=>f.gate.verify(c,f.rows),/MIGRATION_TARGET/);
});

test('QA-DC10 callback options snapshot functions and reject getter/async authority',()=>{
 const f=designFixture();let reads=0;const opts={...f.options};Object.defineProperty(opts,'authorize',{enumerable:true,get(){reads++;return f.options.authorize;}});
 assert.throws(()=>createDesignConsistencyGate(opts),/OPTIONS/);assert.equal(reads,0);
 const captured={...f.options},gate=createDesignConsistencyGate(captured);captured.authorize=()=>{throw Error('MUST_NOT_READ_LATE_OPTIONS');};
 assert.equal(gate.verify(f.c,f.rows).status,'PASS');
 const asyncGate=createDesignConsistencyGate({...f.options,authorize:(()=>Promise.resolve({approvalRef:'async'})) as unknown as typeof f.options.authorize});
 assert.throws(()=>asyncGate.verify(f.c,f.rows),/ASYNC_CALLBACK/);
});

test('QA-DC11 nested callback invocation is fenced without poisoning subsequent verify',()=>{
 const f=designFixture();let gate:ReturnType<typeof createDesignConsistencyGate>,armed=true,calls=0;
 gate=createDesignConsistencyGate({...f.options,authorize:()=>{if(armed){armed=false;calls++;assert.throws(()=>gate.verify(f.c,f.rows),/BUSY/);}return {approvalRef:'approved-outer'};}});
 assert.equal(gate.verify(f.c,f.rows).status,'PASS');assert.equal(calls,1);assert.equal(gate.verify(f.c,f.rows).status,'PASS');
});

test('QA-DC12 inventory changes during evidence verification cannot issue receipt',()=>{
 const f=designFixture();let armed=true;
 const gate=createDesignConsistencyGate({...f.options,verifyEvidence:input=>{const r=f.options.verifyEvidence(input);if(armed){armed=false;f.scan={...f.scan,generation:2};}return r;}});
 assert.throws(()=>gate.verify(f.c,f.rows),/INVENTORY_CHANGED/);
});

test('QA-DC13 strict contract data rejects accessors/proxies/sparse arrays without execution',()=>{
 const f=designFixture();let reads=0;const c={...f.c};Object.defineProperty(c,'masters',{enumerable:true,get(){reads++;return f.c.masters;}});
 assert.throws(()=>f.gate.verify(c,f.rows),/DATA/);assert.equal(reads,0);
 assert.throws(()=>f.gate.verify(new Proxy(f.c,{}),f.rows),/DATA/);
 const rows=clone(f.rows);delete rows[0];assert.throws(()=>f.gate.verify(f.c,rows),/DATA/);
 assert.throws(()=>f.gate.verify({...f.c,baseline:{...f.c.baseline,path:'../outside.css'}},f.rows),/PATH/);
});

test('QA-DC14 criterion binds exact current report and run/execution/project/requirements',()=>{
 const f=designFixture(),c={...f.c,runId:'run',executionId:'execution'},report=f.gate.verify(c,f.rows),verify=f.gate.criterion(c,f.rows);
 const input={projectId:'project',runId:'run',executionId:'execution',requirementsHash:c.requirementsHash,criterion:{id:'AC01',text:'approved criterion'},artifacts:[{ref:'report',kind:'artifact',sha256:designTextHash(JSON.stringify(report)),text:JSON.stringify(report)}]};
 assert.equal(verify(input)!.status,'PASS');
 for(const patch of [{projectId:'foreign'},{runId:'different'},{executionId:'stale'},{requirementsHash:'0'.repeat(64)},{criterion:{id:'AC99',text:'unrelated'}}])assert.throws(()=>verify({...input,...patch}),/HANDOFF_SCOPE/);
 assert.throws(()=>verify({...input,artifacts:[{...input.artifacts[0]!,text:JSON.stringify({...report,status:'PASS',hash:'0'.repeat(64)})}]}),/HANDOFF_REPORT_REQUIRED/);
 f.scan={...f.scan,generation:2};assert.throws(()=>verify(input),/STALE_INVENTORY/);
});

test('QA-DC15 actual AST scan finds nested/orphan screens and flags unsupported modules/symlinks',()=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'qa-design-static-')));mkdirSync(join(root,'ui'));
 const write=(p:string,s:string)=>writeFileSync(join(root,'ui',p),s);
 try{
  write('master.tsx','export const Master=()=>null;');write('nested.tsx',"export {Master} from './master.tsx';");
  write('a-view.tsx',"import {Master} from './master.tsx'; export const A=()=> <Master/>;");
  write('b-view.tsx',"import {Master} from './nested.tsx'; export const B=()=> <Master/>;");write('orphan-view.tsx','export const Orphan=()=>null;');
  const options={root,projectId:'project',generation:1,apps:[{id:'app',directory:'ui'}]};const s=stableDesignScan(options);
  assert.equal(s.screens.length,3);assert.equal(s.unsupported.length,0);assert.deepEqual(s.files.find((x:DesignInventory['files'][number])=>x.path==='ui/nested.tsx')!.imports,['ui/master.tsx']);
  write('lazy.ts',"const name='./master.tsx'; import(name);");assert.ok(scanDesignInventory(options).unsupported.length);
  rmSync(join(root,'ui/lazy.ts'));write('broken.ts',"import './missing.ts';");assert.ok(scanDesignInventory(options).unsupported.length);
  rmSync(join(root,'ui/broken.ts'));symlinkSync(join(root,'ui/master.tsx'),join(root,'ui/linked.tsx'));assert.throws(()=>scanDesignInventory(options),/SYMLINK/);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('QA-DC16 evidence changed after earlier cell verification cannot produce global PASS',()=>{
 const f=designFixture();let calls=0;const first=f.rows[0]!.evidence[0]!.ref;
 const gate=createDesignConsistencyGate({...f.options,verifyEvidence:input=>{const result=f.options.verifyEvidence(input);if(++calls===2)f.evidence.set(first,'0'.repeat(64));return result;}});
 assert.throws(()=>gate.verify(f.c,f.rows),/DESIGN_/);
});
