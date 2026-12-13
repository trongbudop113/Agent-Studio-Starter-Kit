from pathlib import Path
import os,json,hashlib,re,subprocess,datetime
repo=Path.cwd();out=repo/'phase9/mobile-sources/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
parent=repo/'phase9/light-resolution/results/checkpoint.json';assert sha(parent)=='4657d1d33163e32701a4adeb20672ecf091a5302316a9ef9c9b7896f2515286d'
dev=json.loads((out/'developer-final/summary.json').read_text());qa=json.loads((out/'qa-final/reproduction.json').read_text())
assert dev['status']=='PASS' and dev['sourceUnchanged'] and qa['status']=='PASS' and qa['sourceUnchanged'] and qa['dependenciesUnchanged']
for s in [dev,qa]:assert all(sha(repo/n)==h for n,h in s['sourceHashes'].items())
files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'));assert len(files)==136
for p in [out/'developer-final/check',out/'qa-final/check']:
 assert json.loads((p/'summary.json').read_text())['status']=='PASS';m=json.loads((p/'test-manifest.json').read_text());assert m['files']==files and m['shards']==[files[::2],files[1::2]] and m['testConcurrency']==4 and m['perShardTimeoutMs']==90000 and m['totalTestBudgetMs']==180000
 t=(p/'tests.log').read_text();assert sum(map(int,re.findall(r'^# tests (\d+)$',t,re.M)))==sum(map(int,re.findall(r'^# pass (\d+)$',t,re.M)))==1131
 assert all(sum(map(int,re.findall(r'^# '+k+r' (\d+)$',t,re.M)))==0 for k in ['fail','cancelled','skipped','todo'])
for p in [out/'developer-electron',out/'qa-final/electron']:
 v=json.loads((p/'summary.json').read_text());assert v['status']=='PASS' and len(v['records'])==21 and sum(len(r['summary']['checks']) for r in v['records'])==177
assert qa['focused']['tests']==12
source={}
for top in ['apps','packages','scripts','tests','docs','prompts','rules','backlog']:
 for at,dirs,names in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__']]
  for name in names:
   p=Path(at)/name
   if not name.endswith('.tsbuildinfo'):assert p.is_file() and not p.is_symlink();source[str(p.relative_to(repo))]=sha(p)
for p in list(repo.glob('*.md'))+[repo/'package.json',repo/'package-lock.json',repo/'.gitignore']+list(repo.glob('tsconfig*.json'))+list((repo/'phase9').rglob('*.md')):
 if 'results' not in p.parts:source[str(p.relative_to(repo))]=sha(p)
source['phase9/consistency/app-scan.json']=sha(repo/'phase9/consistency/app-scan.json')
for n,h in qa['sourceHashes'].items():assert source.get(n,h)==h;source[n]=h
artifacts={}
for p in out.rglob('*'):
 if not p.is_file() or any(k in p.parts for k in ['private-profile','empty-state','__pycache__']):continue
 if p.parent==out and p.name in ['checkpoint.json','verification.json','independent-checkpoint-audit.json']:continue
 if p.suffix in ['.json','.log','.txt','.png','.py','.mjs','.md'] or p.name in ['node-ready','gui-ready']:artifacts[str(p.relative_to(repo))]=sha(p)
requirements={n:sha(repo/n) for n in json.loads(parent.read_text())['requirementsHashes']}
c={'schemaVersion':1,'phase':9,'phaseStatus':'IN_PROGRESS','milestone':'9.7 Flutter Dev/QC instruction profiles and multi-source persistence/context/admission','milestoneStatus':'SCOPED_COMPLETE','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'Owner requested mobile QC/Dev skills and multiple sources; selected Flutter with optional BE/DB. No release/native/merge enablement.','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'sourceHashes':source,'artifactHashes':artifacts,'requirementsHashes':requirements,'verification':{'developerNode':1131,'independentNode':1131,'testFiles':136,'developerFocused':3,'independentFocused':12,'focusedIncludedInFull':True,'legacyGuiEach':177,'legacyGuiModesEach':21,'sourceUnchanged':True,'dependenciesUnchanged':True,'independentSources':qa['sourceFiles'],'dependencyTrees':len(qa['dependencies']),'testConcurrency':4,'perShardTimeoutMs':90000,'totalTestBudgetMs':180000,'schema31OptInOnly':True,'defaultManaged31Enabled':False,'importerUIEnabled':False,'realSourceImportPerformed':False,'realFlutterTestsExecuted':False,'sdkInvokedOrInstalled':False,'flutterAndDartOnPathObserved':True,'mobileProficiencyEvaluated':False,'multiRootWriteAuthorityGranted':False,'automaticDispatchEnabled':False,'coldNpmCiVerified':False},'scope':'Versioned Flutter instruction skills, atomic profile merge and task policies; registered source snapshot bundles persisted and routed into existing project-structure context/admission with per-run active implementation target and other roots reference-only. Trusted host snapshots/grants, not OS/device/semantic coverage proof.','remaining':['Multi-source importer UI and actual project registration/file snapshot reader integration for supplied user sources','Real Flutter project/device/emulator/API/DB verification and compatible benchmark evaluation','Managed31 rollout/migration/backup/rollback; broader Phase9 acceptance and real provider/OS/credential/supervisor/owner/Git/release gates'],'independentQAReport':'phase9/mobile-sources/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
(out/'checkpoint.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n');v={'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'requirements':len(requirements),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v))
