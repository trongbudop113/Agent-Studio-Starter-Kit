from pathlib import Path
import os,json,hashlib,subprocess,datetime,re
repo=Path.cwd();out=repo/'phase9/report-ui/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
qaDir=out/'qa-isolated-final';dev=out/'developer-final';gui=out/'developer-electron-final'
parent=repo/'phase9/reports/results/checkpoint.json';assert sha(parent)=='0ea32a39a0a7179ecb399d0fcb1f2a8b288507b76b1304d38b82a4fc42634d5a'
developer=json.loads((dev/'summary.json').read_text());assert developer['status']=='PASS' and developer['sourceUnchanged']
qa=json.loads((qaDir/'reproduction.json').read_text());assert qa['status']=='PASS' and qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
assert all(sha(repo/n)==h for n,h in qa['sourceHashes'].items())
assert all(sha(repo/n)==h for n,h in developer['sourceHashes'].items())
assert json.loads((qaDir/'final-audit.json').read_text())['status']=='PASS'
counts=[];test_files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'))
for path in [dev/'check',qaDir/'check']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS'
 m=json.loads((path/'test-manifest.json').read_text());assert m['files']==test_files and m['shards']==[test_files[::2],test_files[1::2]]
 assert m['testConcurrency']==4 and m['perShardTimeoutMs']==90000 and m['totalTestBudgetMs']==180000
 t=(path/'tests.log').read_text();n=sum(map(int,re.findall(r'^# tests (\d+)$',t,re.M)));p=sum(map(int,re.findall(r'^# pass (\d+)$',t,re.M)));assert n==p==1059
 assert all(sum(map(int,re.findall(r'^# '+key+r' (\d+)$',t,re.M)))==0 for key in ['fail','cancelled','skipped','todo']);counts.append(n)
guis=[]
for path in [gui,qaDir/'electron']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS' and len(v['records'])==21;assert all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in v['records']);guis.append(sum(len(r['summary'].get('checks',[])) for r in v['records']))
assert guis==[177,177]
for path in [out/'developer-report-ui-final',qaDir/'reports-desktop']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS' and len(v['checks'])==13
assert qa['coverageAudit']['tests']==1059 and qa['coverageAudit']['files']==128 and qa['focusedReports']['tests']==16
assert qa['consumerMatrix']['passed']==40 and qa['consumerMatrix']['notApplicable']==8 and qa['consumerPixelAudit']['status']=='PASS' and qa['consumerPixelAudit']['composedPixelsMatch']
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
checkpoint={'schemaVersion':1,'phase':9,'phaseStatus':'IN_PROGRESS','milestone':'9.3B project-bound reports API/IPC and shared Task/Agent/Office UI','milestoneStatus':'SCOPED_COMPLETE','scope':'Read-only reports on explicitly configured schema29 host; no managed29 rollout or mandatory workflow report gate','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'Owner tiếp tục after9.3A; Phase9 report API/IPC/UI and independent QA; releaseBLOCKED/native+mergeOFF','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'requirementsHashes':requirements,'sourceHashes':source,'artifactHashes':artifacts,'verification':{'developerNode':counts[0],'independentNode':counts[1],'developerFocused':1,'independentFocused':16,'focusedIncludedInFull':True,'testFiles':128,'developerLegacyElectron':177,'independentLegacyElectron':177,'legacyElectronModes':21,'developerReportElectron':13,'independentReportElectron':13,'reportElectronModes':1,'reportUIConsumers':['Task','RegistryAgent','Office'],'reportSchema':29,'reportUIEnabled':'explicit configured host only','managed29Enabled':False,'reportWorkflowControlEnabled':False,'independentSourceFiles':qa['copiedSourceFiles'],'independentDependencyTrees':len(qa['dependencies']),'sourceAndDependenciesUnchanged':True,'originalAllSourceUnchanged':True,'qualificationAmendments':[],'testShards':2,'testConcurrency':4,'perShardCapSeconds':90,'totalTestBudgetSeconds':180,'productionCapsChanged':False,'consumerMatrixApplicableCells':40,'consumerMatrixNotApplicableCells':8,'consumerMatrixTargets':4,'independentRetainedTilePixelAudit':True,'readbackModelSessionQualified':False,'actualProjectRuntimeContractEnrolled':False,'allStateAppVisualConsistencyQualified':False,'coldNpmCiVerified':False,'dependencyProvenance':'Pinned installed dependency trees copied and hash/size/mode/link checked; no new download or publisher signature proof'},'independentQAReport':'phase9/report-ui/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'remaining':['Skill selection and handoff mutation UI integration; report-dependent mandatory workflow/control gates; solo/recovery/custom-flow report coverage and wholePhase9 E2E/QA mappingP9-01–22','Managed29 migration/backup/update/rollback and runtime consistency enrollment','Real provider/OS/credential/owner/supervisor/Git/signing/notarization/release qualifications']}
(out/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
v={'status':'PASS','scope':checkpoint['scope'],'sourceFiles':len(source),'artifacts':len(artifacts),'nodeTests':counts,'legacyElectron':guis,'reportElectron':[13,13],'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
