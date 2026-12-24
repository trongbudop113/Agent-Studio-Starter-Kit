import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,readFileSync,realpathSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {randomUUID} from 'node:crypto';import {spawnSync} from 'node:child_process';
import {createDesignConsistencyGate,designHash,designTextHash} from '@agent-studio/studio/design-consistency';
import {SQLiteExecutionJournal} from '@agent-studio/database';import {contentHash} from '@agent-studio/agent-core/task-skills';
import {designFixture} from './design-consistency-helpers.ts';import {verifiedHandoffFixture} from './verified-handoff-helpers.ts';
// Scanner remains build/QA-only; production verifier does not import TypeScript/compiler or filesystem.
const scanner=async()=>await import('../scripts/design-inventory.mjs');

test('complete direct and nested consumer matrix pins actual mapping, baseline and independent evidence',()=>{
 const f=designFixture(),r=f.gate.verify(f.c,f.rows);assert.equal(r.status,'PASS');assert.deepEqual(r.impacts[0]!.screens,['a','b']);assert.ok(r.impacts[0]!.modules.includes('ui/wrapper.tsx'));assert.equal(r.verifications.length,4);assert.ok(Object.isFrozen(r.cells[0]));
 assert.throws(()=>f.gate.verify(f.c,f.rows.slice(1)),/MATRIX_COVERAGE/);
 const detached=structuredClone(f.scan);detached.files.find(x=>x.path==='ui/b-view.tsx')!.imports=[];f.scan=detached;f.c.inventoryHash=designHash(detached);assert.throws(()=>f.gate.verify(f.c,f.rows),/CONSUMER_COVERAGE/);
});

test('app pending pins do not auto-upgrade; explicit baseline migration and approved rollback preserve exact versions',()=>{
 const f=designFixture(),old=designTextHash('old baseline');f.c.apps[0]!.baselineHash=old;f.c.apps[0]!.pins[0]!.version=0+2;
 f.c.apps[0]!.migration={state:'pending',fromHash:old,toHash:old,approvalRef:'review-migration',rollbackRef:'rollback-plan'};assert.equal(f.gate.verify(f.c,f.rows).status,'BLOCKED');assert.equal(f.c.apps[0]!.pins[0]!.version,2);
 f.c.apps[0]!.baselineHash=f.c.baseline.sha256;f.c.apps[0]!.pins[0]!.version=1;f.c.apps[0]!.migration={...f.c.apps[0]!.migration!,state:'migrated',toHash:f.c.baseline.sha256};assert.equal(f.gate.verify(f.c,f.rows).status,'PASS');
 // A rollback is a fresh approved contract against the restored source snapshot, never mutation of an active pin.
 const oldReport=f.gate.verify(f.c,f.rows);f.c.version=2;f.c.apps[0]!.migration={state:'rollback',fromHash:old,toHash:f.c.baseline.sha256,approvalRef:'review-rollback',rollbackRef:'restored-source-plan'};const rollback=f.gate.verify(f.c,f.rows);assert.equal(rollback.status,'PASS');assert.notEqual(rollback.contractHash,oldReport.contractHash);assert.equal(oldReport.contractHash,designHash({...f.c,version:1,apps:[{...f.c.apps[0]!,migration:{state:'migrated',fromHash:old,toHash:f.c.baseline.sha256,approvalRef:'review-migration',rollbackRef:'rollback-plan'}}]}));
});

test('actual static scanner finds orphan views, aliases/reexports/nested imports, and source changes invalidate inventory',async()=>{
 const {stableDesignScan}=await scanner(),root=realpathSync(mkdtempSync(join(tmpdir(),'design-scan-')));mkdirSync(join(root,'ui'));const put=(p:string,t:string)=>writeFileSync(join(root,'ui',p),t);
 put('master.jsx','export const Input=()=>null;');put('wrapper.jsx',"export {Input as Shared} from './master.jsx';");put('a-view.jsx',"import {Shared} from './wrapper.jsx'; export const A=()=> <Shared/>;");put('orphan-view.jsx','export const Orphan=()=>null;');
 const opts={root,projectId:'synthetic',generation:1,apps:[{id:'app',directory:'ui'}]};const a=stableDesignScan(opts);assert.equal(a.unsupported.length,0);assert.equal(a.screens.length,2);assert.deepEqual(a.files.find((f:any)=>f.path==='ui/wrapper.jsx')!.imports,['ui/master.jsx']);put('new-view.jsx','export const New=()=>null;');assert.notEqual(designHash(stableDesignScan(opts)),designHash(a));put('tokens.css',"@import './other.css';");put('loader.mjs',"const x=module.require('./master.jsx');");assert.ok(stableDesignScan(opts).unsupported.some(x=>x.startsWith('css-import-')));assert.ok(stableDesignScan(opts).unsupported.some(x=>x.startsWith('loader-')));
});

test('actual JSX build and SSR propagate one shared master update to both screens including nested variant',()=>{
 const root=mkdtempSync(join(tmpdir(),'design-propagation-'));const script=String.raw`
 import {build} from 'esbuild';import {writeFileSync} from 'node:fs';import {pathToFileURL} from 'node:url';
 const root=process.argv[1];
 writeFileSync(root+'/input.jsx',"import React from 'react'; export const Input=({variant})=><button data-variant={variant}>master-one</button>;");
 writeFileSync(root+'/wrapper.jsx',"import React from 'react';import {Input as Shared} from './input.jsx';export const Wrapper=()=> <Shared variant='nested'/>;");
 writeFileSync(root+'/a-view.jsx',"import React from 'react';import {Input} from './input.jsx';export const A=()=> <main><Input variant='direct'/></main>;");
 writeFileSync(root+'/b-view.jsx',"import React from 'react';import {Wrapper} from './wrapper.jsx';export const B=()=> <main><Wrapper/></main>;");
 const external=['react','react-dom/server'];
 for(const [i,label] of ['master-one','master-two','master-one'].entries()){
  writeFileSync(root+'/input.jsx',"import React from 'react'; export const Input=({variant})=><button data-variant={variant}>"+label+"</button>;");
  const r=await build({stdin:{contents:"import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {A} from './a-view.jsx';import {B} from './b-view.jsx';console.log(JSON.stringify([renderToStaticMarkup(<A/>),renderToStaticMarkup(<B/>)]));",resolveDir:root,loader:'jsx'},bundle:true,platform:'node',format:'esm',external,write:false});
  // Resolve approved installed packages via workspace, not a temp-project npm install.
  const {createRequire}=await import('node:module');const require=createRequire(import.meta.url);
  const text=r.outputFiles[0].text.replaceAll('from "react"','from '+JSON.stringify(pathToFileURL(require.resolve('react')).href)).replaceAll('from "react-dom/server"','from '+JSON.stringify(pathToFileURL(require.resolve('react-dom/server')).href));
  const result=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64')+'#iteration-'+i);
 }
 `;
 const run=spawnSync(process.execPath,['--input-type=module','-e',script,root],{encoding:'utf8',timeout:15000});assert.equal(run.status,0,run.stderr);const lines=run.stdout.trim().split('\n').map(x=>JSON.parse(x) as string[]);assert.equal(lines.length,3);for(let i=0;i<3;i++){assert.equal(lines[i]!.length,2);for(const html of lines[i]!)assert.match(html,new RegExp(i===1?'master-two':'master-one'));}assert.match(lines[1]![0]!,/direct/);assert.match(lines[1]![1]!,/nested/);
});

test('actual repository master inventory covers both Office and Registry through shared implementation',async()=>{
 const {stableDesignScan}=await scanner();const config=JSON.parse(readFileSync('phase10/app-scan.json','utf8'));
 const scan=stableDesignScan({...config,root:process.cwd()});assert.deepEqual(scan.unsupported,[]);assert.ok(scan.screens.some((s:any)=>s.path==='apps/desktop/team-configuration-view.jsx'));
 const edges=new Map<string,string[]>(scan.files.map((f:any)=>[f.path,f.imports]));function reaches(start:string,target:string,seen=new Set<string>()):boolean{if(start===target)return true;if(seen.has(start))return false;seen.add(start);return (edges.get(start)??[]).some(p=>reaches(p,target,seen));}
 const consumers=scan.screens.filter((s:any)=>reaches(s.path,'apps/desktop/agent-progress-view.jsx')).map((s:any)=>s.path);assert.deepEqual(consumers.sort(),['apps/desktop/office-view.jsx','apps/desktop/registry-view.jsx']);
});

test('real fake-core source handoff requires current design report; accepted delivery persists across reopen and blocks stale design',async()=>{
 const f=await verifiedHandoffFixture(),d=designFixture();let second:SQLiteExecutionJournal|undefined;
 try{
  const run=f.create(true);f.journal.workflows.advance(run.runId,0,{eventId:randomUUID(),type:'next'});const step=f.plan(run.runId,'analyst');for await(const e of f.coordinator.execute(step,'Synthetic verified handoff request'))void e;
  d.scan={...d.scan,projectId:run.projectId};d.c={...d.c,runId:run.runId,executionId:step.executionId,projectId:run.projectId,requirementsHash:contentHash(f.requirements),inventoryHash:designHash(d.scan)};
  const verify=createDesignConsistencyGate(d.options),report=verify.verify(d.c,d.rows),request=f.offerSource(step),artifact=request.artifacts.find(a=>a.kind==='artifact')!,original=f.artifacts.get(artifact.ref)!;
  const gate=verify.criterion(d.c,d.rows),options={...f.options,handoffs:{...f.options.handoffs,verifyCriterion:gate}};second=new SQLiteExecutionJournal(f.directory,options);
  assert.throws(()=>second!.handoffs!.offer(request),/HANDOFF_REPORT_REQUIRED/);
  const text=JSON.stringify(report);f.artifacts.set(artifact.ref,{...original,text});const current={...request,artifacts:request.artifacts.map(a=>a.ref===artifact.ref?{...a,sha256:contentHash(text)}:a)};const hash=second.handoffs!.offer(current);
  let r=second.workflows.get(run.runId);r=second.workflows.advance(run.runId,r.revision,{eventId:randomUUID(),type:'propose-approval',artifactHash:hash});second.workflows.advance(run.runId,r.revision,{eventId:randomUUID(),type:'approved',artifactHash:hash,proposalHash:r.approval!.proposalHash,approvalRef:'approved-design-reviewer'});
  const delivery=second.handoffs!.preview(run.runId);second.handoffs!.decide({requestId:randomUUID(),runId:run.runId,revision:delivery.revision,offerHash:hash,recipientAgentId:delivery.recipientAgentId,decision:'accept',reason:'Verified design received',readback:delivery.expectedReadback});second.close();second=new SQLiteExecutionJournal(f.directory,options);assert.equal(second.handoffs!.preview(run.runId).hash,delivery.hash);
  d.scan={...d.scan,generation:2};assert.throws(()=>second!.handoffs!.preview(run.runId),/STALE_INVENTORY/);assert.equal(second.workflows.inspectTask(run.projectId,run.runId)!.stepTotal,1);
 }finally{second?.close();await f.manager.shutdown();f.journal.close();}
});
