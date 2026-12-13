from pathlib import Path
import hashlib,json,re,subprocess,datetime,os
repo=Path.cwd();out=repo/'phase9/consistency/results/qa-isolated-final';qa=json.loads((out/'reproduction.json').read_text())
assert qa['status']=='PASS' and qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
assert qa['coverageAudit']['tests']==1004 and qa['coverageAudit']['files']==123 and qa['coverageAudit']['exactDisjointUnion']
assert qa['focusedConsistency']['tests']==16 and qa['focusedConsistency']['pass']==16
assert qa['electronModes']==21 and qa['electronAssertions']==177
workspace=Path(qa['workspace']);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for rel,m in qa['sourceMetadata'].items():
 for base in [repo,workspace]:
  p=base/rel;assert {'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}==m
node=qa['commands'][0]['command'][0]
code="""import {readFileSync} from 'node:fs';import {stableDesignScan} from './scripts/design-inventory.mjs';import {designHash} from '@agent-studio/studio/design-consistency';
const config=JSON.parse(readFileSync('phase9/consistency/app-scan.json','utf8')),scan=stableDesignScan({...config,root:process.cwd()});
const edges=new Map(scan.files.map(f=>[f.path,f.imports]));function reaches(p,target,seen=new Set()){if(p===target)return true;if(seen.has(p))return false;seen.add(p);return (edges.get(p)??[]).some(x=>reaches(x,target,seen));}
const consumers=scan.screens.filter(s=>reaches(s.path,'apps/desktop/agent-progress-view.jsx')).map(s=>s.path).sort();
console.log(JSON.stringify({status:'STATIC_MAPPING_PASS',inventoryHash:designHash(scan),sourceFiles:scan.files.length,screens:scan.screens.length,unsupported:scan.unsupported,consumers,fullAppVisualMatrix:'NOT_RUN',runtimeEnrollment:'NOT_ENROLLED'}));"""
profile=workspace.parent/'post-audit-home';profile.mkdir(mode=0o700,exist_ok=True)
p=subprocess.run([node,'--input-type=module','-e',code],cwd=workspace,env={'HOME':str(profile),'TMPDIR':'/private/tmp','PATH':str(Path(node).parent)+':/usr/bin:/bin'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=30)
(out/'independent-app-impact.log').write_bytes(p.stdout);assert p.returncode==0
app=json.loads(p.stdout);assert app['sourceFiles']==45 and app['screens']==17 and not app['unsupported']
assert app['consumers']==['apps/desktop/office-view.jsx','apps/desktop/registry-view.jsx']
rootApp=json.loads((repo/'phase9/consistency/results/app-impact-audit.json').read_text());assert app['inventoryHash']==rootApp['inventoryHash']
(out/'independent-app-impact.json').write_text(json.dumps(app,indent=2)+'\n')
for rel,m in qa['sourceMetadata'].items():
 for base in [repo,workspace]:
  p=base/rel;assert {'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}==m
check=json.loads((out/'check/summary.json').read_text());duration=next(r['durationMs']/1000 for r in check['records'] if r['id']=='tests')
report=repo/'phase9/consistency/QA-REPORT.md';text=report.read_text()
text=text.replace('**Verdict: PENDING FINAL QUALIFICATION.** Focused16 và typecheck đã đạt sau sửa; chưa chốt C08 hoặc toàn milestone trước clean-copy final.', '**Verdict: PASS — C01–C08 trong phạm vi headless/static được nêu.** Independent clean-copy,1004Node và21legacy GUI đạt; không chốt whole9.2/Phase9 hoặc actual all-state app visual consistency.')
text=text.replace('Focused PASS; final pending','PASS scoped').replace('Root evidence pending final','PASS scoped')
text=text.replace('Full1004/16focused/freshbuild/21legacy GUI/431+source and30deps audit | PENDING','Full1004/16focused/freshbuild/21legacy GUI/frozen source and30deps audit | PASS scoped')
start=text.index('Prepared `results/qa-isolated-final/run.py`')
end=text.index('\n\nWhole9.2',start)
paragraph=f'''`results/qa-isolated-final/run.py` đã chạy clean-copy trong `{workspace}`: {qa['copiedSourceFiles']} source/config/driver files và{len(qa['dependencies'])} installed pinned dependency trees giữ nguyên SHA256/size/mode/link ở root và copy. Có copy/hash app-scan.json. Không cold npm ci, network download hoặc publisher-signature proof mới.

Build/C helper/typecheck PASS; full1004/1004,0fail/cancel/skip/TODO,exact123test files/disjoint sortedmodulo2shards524+480; aggregate{duration:.3f}s dưới180s,concurrency4/cap90s mỗi shard. Focused16/16 PASS, nằm trong1004. Fresh renderer/preload build và21legacy Electron modes/177checks PASS. Node và GUI tuần tự, private HOME/environment giới hạn; không skip/quarantine/nới production caps. Evidence `check/summary.json`, `check/test-manifest.json`, `focused-consistency.log`, `electron/summary.json`, `reproduction.json`.

Independent actual source scanner cũng đối chiếu45files/17views,1registeredmaster với2consumers Office/Registry và exact inventory hash khớp root: `independent-app-impact.json`. Kết luận STATIC_MAPPING_PASS; fullAppVisualMatrix NOT_RUN/runtimeEnrollment NOT_ENROLLED giữ nguyên. Contract/controlled SSR evidence không được suy thành app đã qua mọi visual/interaction/accessibility state.

Final audit nguồn/hash/coverage/dependency provenance và giới hạn tại `final-audit.json`.'''
text=text[:start]+paragraph+text[end:];report.write_text(text)
summary={'status':'PASS','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase92c_qa','nodeTests':1004,'focusedTests':16,'focusedIncludedInFull':True,'testFiles':123,'exactDisjointUnion':True,'testAggregateSeconds':duration,'electronModes':21,'electronAssertions':177,'frozenSourceFiles':qa['copiedSourceFiles'],'dependencyTrees':len(qa['dependencies']),'sourceAndDependenciesUnchanged':True,'sourceRecheckedAfterAppAudit':True,'reproductionSha256':sha(out/'reproduction.json'),'appInventoryHash':app['inventoryHash'],'actualAppStaticMapping':'PASS','actualAppFullVisualMatrix':'NOT_RUN','runtimeEnrollment':'NOT_ENROLLED','scope':'C01-C08 headless/static configured-host contract; not whole P9-16-19/all-state visual/wholePhase9 qualification','release':'BLOCKED','native':False,'merge':False}
(out/'final-audit.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary))
