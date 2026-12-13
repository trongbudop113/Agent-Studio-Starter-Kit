from pathlib import Path
import os,json,hashlib,re,subprocess,datetime
repo=Path.cwd();out=repo/'phase9/source-ui/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
parent=repo/'phase9/mobile-sources/results/checkpoint.json';assert sha(parent)=='f9581660c6e0b85fd5b7a460b03772758f32304b6ab62f4123036c4b4e1e6fcb'
dev=json.loads((out/'developer-final/summary.json').read_text());qa=json.loads((out/'qa-final/reproduction.json').read_text())
assert dev['status']=='PASS' and dev['sourceUnchanged'] and qa['status']=='PASS' and qa['sourceUnchanged'] and qa['dependenciesUnchanged']
for s in [dev,qa]:assert all(sha(repo/n)==h for n,h in s['sourceHashes'].items())
files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'));assert len(files)==138
for p in [out/'developer-final/check',out/'qa-final/check']:
 assert json.loads((p/'summary.json').read_text())['status']=='PASS';m=json.loads((p/'test-manifest.json').read_text());assert m['files']==files and m['shards']==[files[::2],files[1::2]] and m['testConcurrency']==4 and m['perShardTimeoutMs']==90000 and m['totalTestBudgetMs']==180000
 t=(p/'tests.log').read_text();assert sum(map(int,re.findall(r'^# tests (\d+)$',t,re.M)))==sum(map(int,re.findall(r'^# pass (\d+)$',t,re.M)))==1148
 assert all(sum(map(int,re.findall(r'^# '+k+r' (\d+)$',t,re.M)))==0 for k in ['fail','cancelled','skipped','todo'])
gui=json.loads((out/'developer-electron/summary.json').read_text());assert gui['status']=='PASS' and len(gui['records'])==25 and sum(len(r['summary']['checks']) for r in gui['records'])==218
assert qa['legacyGui']=={'modes':21,'checks':177}
assert qa['focused']['tests']==15
for name,count in [('sources-electron',10),('team-electron',9),('reports-electron',13),('resolution-electron',9)]:assert qa[name]['checks']==count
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
c={'schemaVersion':1,'phase':9,'phaseStatus':'IN_PROGRESS','milestone':'9.8 Approved multi-source snapshot UI and Team source pin integration','milestoneStatus':'SCOPED_COMPLETE','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'Owner continued Flutter Dev/QC and optional BE/DB multiple-source work. Release blocked, native/merge off.','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'sourceHashes':source,'artifactHashes':artifacts,'requirementsHashes':requirements, 'verification':{'developerNode':1148,'independentNode':1148,'testFiles':138,'developerFocused':2,'independentFocused':15,'focusedIncludedInFull':True,'guiChecksEach':218,'guiModesEach':25,'sourceUnchanged':True,'dependenciesUnchanged':True,'independentSources':qa['sourceFiles'],'dependencyTrees':len(qa['dependencies']),'testConcurrency':4,'perShardTimeoutMs':90000,'totalTestBudgetMs':180000,'schema31OptInOnly':True,'defaultManaged31Enabled':False,'approvedSnapshotUIConfiguredHostOnly':True,'arbitraryFolderImportImplemented':False,'realSourceImportPerformed':False,'realFlutterTestsExecuted':False,'sdkInvokedOrInstalled':False,'mobileProficiencyEvaluated':False,'multiRootWriteAuthorityGranted':False,'automaticDispatchEnabled':False,'coldNpmCiVerified':False},'scope':'Configured main-approved registered snapshots UI, native-confirmed durable source bundle publication and exact bundle pin selection for new Team tasks. One active implementation target; others read-only in context. Synthetic Electron/main/core/journal qualification, no OS/device/semantic enforcement proof.','remaining':['Real user source registry/consent/redacted snapshot gateway composition and permitted project fixtures','Real Flutter emulator/device/API/DB and benchmark evaluation','Managed31 migration/backup/rollback and broader Phase9 acceptance; inherited provider/OS/supervisor/owner/Git/signing/release gates'],'independentQAReport':'phase9/source-ui/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
(out/'checkpoint.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n');v={'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'requirements':len(requirements),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v))
