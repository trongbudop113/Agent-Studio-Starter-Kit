from pathlib import Path
import json,hashlib,os,re,subprocess,datetime
repo=Path.cwd();out=repo/'phase9/light-resolution/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
parent=repo/'phase9/team-gates/results/checkpoint.json';assert sha(parent)=='748f620a4aafaa0432f594c48260aba8c059641abcb8ce8fbb3be06904951a26'
dev=json.loads((out/'developer-final/summary.json').read_text());qa=json.loads((out/'qa-final/reproduction.json').read_text())
assert dev['status']=='PASS' and dev['sourceUnchanged'] and qa['status']=='PASS' and qa['sourceUnchanged'] is False and qa['runtimeAndNodeTestsUnchanged'] and qa['finalQualifiedSourcesVerified'] and qa['dependenciesUnchanged']
producer='tests/consumer-matrix-desktop-smoke.mjs';qualified=qa['qualifiedSourceHashes']
assert set(qualified)==set(qa['sourceHashes']) and [n for n,h in qa['sourceHashes'].items() if qualified[n]!=h]==[producer]
assert all(sha(repo/n)==h for n,h in qualified.items())
assert [n for n,h in dev['sourceHashes'].items() if sha(repo/n)!=h]==[producer]
amendment=json.loads((out/'matrix-png-normalization/amendment.json').read_text())
assert amendment['before']['sha256']==dev['sourceHashes'][producer]==qa['sourceHashes'][producer]
assert amendment['after']['sha256']==qualified[producer] and len(qa['qualificationAmendments'])==1
files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'));counts=[]
for root in [out/'developer-final/check',out/'qa-final/check']:
 summary=json.loads((root/'summary.json').read_text());assert summary['status']=='PASS'
 m=json.loads((root/'test-manifest.json').read_text());assert m['files']==files and m['shards']==[files[::2],files[1::2]] and m['testConcurrency']==4 and m['perShardTimeoutMs']==90000 and m['totalTestBudgetMs']==180000
 log=(root/'tests.log').read_text();n=sum(map(int,re.findall(r'^# tests (\d+)$',log,re.M)));passed=sum(map(int,re.findall(r'^# pass (\d+)$',log,re.M)));assert n==passed==1116 and len(files)==134
 assert all(sum(map(int,re.findall(r'^# '+k+r' (\d+)$',log,re.M)))==0 for k in ['fail','cancelled','skipped','todo']);counts.append(n)
for p in [out/'developer-electron',out/'qa-final/electron']:
 v=json.loads((p/'summary.json').read_text());assert v['status']=='PASS' and len(v['records'])==21 and sum(len(r['summary']['checks']) for r in v['records'])==177
for n,count in [('reports',13),('team',9),('resolution',9)]:
 for p in [out/('developer-'+n+('-final' if n=='resolution' else '')),out/'qa-final'/(n+'-desktop')]:
  v=json.loads((p/'summary.json').read_text());assert v['status']=='PASS' and len(v['checks'])==count
assert qa['focused']['tests']==11
assert qa['consumerMatrix']['status']=='PASS' and qa['pixelAudit']['status']=='PASS' and qa['lightNavigation']['status']=='PASS'
source={}
for top in ['apps','packages','scripts','tests','docs','prompts','rules','backlog']:
 for at,dirs,names in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__']]
  for name in names:
   p=Path(at)/name
   if name.endswith('.tsbuildinfo'):continue
   assert p.is_file() and not p.is_symlink();source[str(p.relative_to(repo))]=sha(p)
for p in list(repo.glob('*.md'))+[repo/'package.json',repo/'package-lock.json',repo/'.gitignore']+list(repo.glob('tsconfig*.json'))+list((repo/'phase9').rglob('*.md')):
 if 'results' not in p.parts:source[str(p.relative_to(repo))]=sha(p)
source['phase9/consistency/app-scan.json']=sha(repo/'phase9/consistency/app-scan.json')
# Seal all qualified tooling inputs directly as well as the broader source/docs snapshot.
for n,h in qualified.items():
 assert source.get(n,h)==h;source[n]=h
artifacts={}
for p in out.rglob('*'):
 if not p.is_file() or any(k in p.parts for k in ['private-profile','empty-state','__pycache__']):continue
 if p.name in ['checkpoint.json','verification.json','independent-checkpoint-audit.json']:continue
 if p.suffix in ['.json','.log','.txt','.png','.py','.mjs','.md'] or p.name in ['node-ready','gui-ready']:artifacts[str(p.relative_to(repo))]=sha(p)
requirements={n:sha(repo/n) for n in json.loads(parent.read_text())['requirementsHashes']}
c={'schemaVersion':1,'phase':9,'phaseStatus':'IN_PROGRESS','milestone':'9.6 warm light theme and owner rejection resolution UI','milestoneStatus':'SCOPED_COMPLETE','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'Owner requested continued completion and warm light slightlyyellow UI; prior owner authorized rejection resolution/report gates and independent QA; releaseBLOCKED/native+mergeOFF','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'sourceHashes':source,'artifactHashes':artifacts,'requirementsHashes':requirements,'verification':{'developerNode':counts[0],'independentNode':counts[1],'testFiles':134,'developerFocused':1,'independentFocused':11,'focusedIncludedInFull':True,'legacyGuiEach':177,'legacyModesEach':21,'reportsGuiEach':13,'teamGuiEach':9,'schema30ResolutionGuiEach':9,'warmLightTheme':True,'independentWarmNavigationStates':40,'independentLightConsumerMatrix':True,'independentSources':qa['sourceFiles'],'dependencyTrees':len(qa['dependencies']),'originalAllSourceUnchanged':False,'runtimeAndNodeTestsUnchanged':True,'finalQualifiedSourcesVerified':True,'guiProducerAmendment':producer,'dependenciesUnchanged':True,'testConcurrency':4,'perShardTimeoutMs':90000,'totalTestBudgetMs':180000,'coldNpmCiVerified':False,'schema30OptInOnly':True,'defaultManagedMigrationEnabled':False,'automaticDispatchEnabled':False,'operatorResolutionUIEnabled':'explicit configured schema30 host only','realProviderModelOsOwnerQualified':False,'mergeEnabled':False},'scope':'Shared warm light semantic palette, master v2 and real screenshots/contrast on declared states; strict owner resolve UI/preload/main/native confirmation with project/document/receipt/delivery guards, durable same-ID ACK retry and report-aware accept flags. No default/managed30 rollout, real provider/OS/owner proof or all-state/full-WCAG certification.','remaining':['WholePhase9 acceptance for broader solo/recovery/custom flows and runtime consistency enrollment','Managed schema30 rollout/migration/backup/rollback; broader solo/recovery/custom flows and runtime consistency enrollment','Real provider/readback/OS/credential/supervisor/signed-owner/Git/signing/notarization/release gates'],'independentQAReport':'phase9/light-resolution/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
(out/'checkpoint.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n');v={'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'requirements':len(requirements),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v))
