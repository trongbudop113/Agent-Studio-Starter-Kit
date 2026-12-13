from pathlib import Path
import os,json,hashlib,subprocess,datetime,re
repo=Path.cwd();out=repo/'phase9/consistency/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
qaDir=out/'qa-isolated-final';dev=out/'developer-final';gui=out/'developer-electron-final'
parent=repo/'phase9/handoff/results/checkpoint.json'
assert sha(parent)=='fc224d4e9b248be1de1d6ecd84185df168fdc6cd7442183ba1bf45a4a3397860'
developer=json.loads((dev/'summary.json').read_text());assert developer['status']=='PASS' and developer['sourceUnchanged']
qa=json.loads((qaDir/'reproduction.json').read_text());assert qa['status']=='PASS' and qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
assert all(sha(repo/n)==h for n,h in qa['sourceHashes'].items())
counts=[]
for path in [dev/'check',qaDir/'check']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS'
 m=json.loads((path/'test-manifest.json').read_text());files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'));assert m['files']==files and m['shards']==[files[::2],files[1::2]]
 t=(path/'tests.log').read_text();n=sum(map(int,re.findall(r'^# tests (\d+)$',t,re.M)));p=sum(map(int,re.findall(r'^# pass (\d+)$',t,re.M)));assert n==p==1004
 assert all(sum(map(int,re.findall(r'^# '+key+r' (\d+)$',t,re.M)))==0 for key in ['fail','cancelled','skipped','todo']);counts.append(n)
guis=[]
for path in [gui,qaDir/'electron']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS' and len(v['records'])==21;assert all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in v['records']);guis.append(sum(len(r['summary'].get('checks',[])) for r in v['records']))
assert guis==[177,177]
source={}
for top in ['apps','packages','scripts','tests','docs','prompts','rules','backlog']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__']]
  for name in files:
   if name.endswith('.tsbuildinfo'):continue
   p=Path(at)/name;assert p.is_file() and not p.is_symlink();source[str(p.relative_to(repo))]=sha(p)
for p in list(repo.glob('*.md'))+[repo/'package.json',repo/'package-lock.json',repo/'.gitignore']+list(repo.glob('tsconfig*.json'))+list((repo/'phase9').rglob('*.md')):
 if 'results' not in p.parts:source[str(p.relative_to(repo))]=sha(p)
source['phase9/consistency/app-scan.json']=sha(repo/'phase9/consistency/app-scan.json')
artifacts={}
for p in out.rglob('*'):
 if not p.is_file() or any(k in p.parts for k in ['private-profile','empty-state','__pycache__']):continue
 if p.name in ['checkpoint.json','verification.json','independent-checkpoint-audit.json']:continue
 if p.suffix in ['.json','.log','.txt','.png','.py','.mjs','.md']:artifacts[str(p.relative_to(repo))]=sha(p)
old=json.loads(parent.read_text());requirements={n:sha(repo/n) for n in old['requirementsHashes']}
checkpoint={'schemaVersion':1,'phase':9,'phaseStatus':'IN_PROGRESS','milestone':'9.2C master component consumer consistency verifier','milestoneStatus':'SCOPED_COMPLETE','scope':'Main-owned supported static inventory/consistency verifier with schema28 handoff; not all-state app visual certification or model/managed/native enablement','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'ADR026 owner-requested master component and consumer consistency with independentQA; releaseBLOCKED/native+mergeOFF','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'requirementsHashes':requirements,'sourceHashes':source,'artifactHashes':artifacts,'verification':{'developerNode':counts[0],'independentNode':counts[1],'developerFocused':6,'independentFocused':16,'focusedIncludedInFull':True,'supplementalGuardScenarios':2,'readbackModelSessionQualified':False,'masterComponentContractQualified':True,'allStateAppVisualConsistencyQualified':False,'actualProjectRuntimeContractEnrolled':False,'actualProjectAllStateMatrixStatus':'NOT_RUN','actualProjectStaticAudit':'phase9/consistency/results/app-impact-audit.json','developerElectron':guis[0],'independentElectron':guis[1],'electronModes':21,'electronScope':'Existing default22/dev25 regression; no handoffUI28 claim','independentSourceFiles':qa['copiedSourceFiles'],'independentDependencyTrees':len(qa['dependencies']),'testShards':2,'testConcurrency':4,'perShardCapSeconds':90,'totalTestBudgetSeconds':180,'productionCapsChanged':False,'sourceAndDependenciesUnchanged':True,'coldNpmCiVerified':False,'dependencyProvenance':'Pinned installed dependency trees copied and hash/size/mode/link checked; no new download or publisher signature proof'},'independentQAReport':'phase9/consistency/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'remaining':['9.2 actual all-state app design verification and real restricted-session readback qualification','9.3 per-Agent report/UI and9.4 wholePhase9 E2E','managed28 migration/backup/update/rollout','real provider/OS/credential/owner/supervisor/signing/release qualifications; inherited availability risks retained']}
(out/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
v={'status':'PASS','scope':checkpoint['scope'],'sourceFiles':len(source),'artifacts':len(artifacts),'nodeTests':counts,'electronRegression':guis,'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
