from pathlib import Path
import os,json,hashlib,subprocess,datetime,re
repo=Path.cwd();out=repo/'phase9/team-ui/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
qaDir=out/'qa-isolated-final';dev=out/'developer-final';gui=out/'developer-electron-final'
parent=repo/'phase9/report-ui/results/checkpoint.json';assert sha(parent)=='9b7b5140353c612e426abf9dfdc822d4bd8947b7a91c28647dacf334ef923191'
developer=json.loads((dev/'summary.json').read_text());assert developer['status']=='PASS' and developer['sourceUnchanged']
qa=json.loads((qaDir/'reproduction.json').read_text());assert qa['status']=='PASS' and qa['sourceUnchangedAfterRun'] is False and qa['runtimeAndNodeTestsUnchanged'] and qa['sourceMetadataVerifiedAfterAmendment'] and qa['dependenciesUnchangedAfterRun']
qualified=dict(qa['sourceHashes'])
for amendment in qa['qualificationAmendments']:
 assert qualified[amendment['path']]==amendment['before']['sha256']
 qualified[amendment['path']]=amendment['after']['sha256']
provenance=json.loads((qaDir/'qualified-source-provenance.json').read_text())
assert provenance['status']=='PASS' and provenance['sourceHashes']==qualified
assert provenance['historicalReproductionSha256']==sha(qaDir/'reproduction.json')
assert all(sha(repo/n)==h for n,h in qualified.items())
producer='tests/team-desktop-smoke.mjs'
assert [n for n,h in developer['sourceHashes'].items() if sha(repo/n)!=h]==[producer]
before=json.loads((qaDir/'reproduction-before-producer-amendment.json').read_text())
assert set(before['sourceHashes'])==set(qa['sourceHashes'])
assert before['sourceHashes']==qa['sourceHashes']
assert [n for n,h in before['sourceHashes'].items() if qualified[n]!=h]==[producer]
assert qa['qualificationAmendments']
assert before['sourceHashes'][producer]==developer['sourceHashes'][producer]

assert json.loads((qaDir/'final-audit.json').read_text())['status']=='PASS'
counts=[];test_files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'))
for path in [dev/'check',qaDir/'check']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS'
 m=json.loads((path/'test-manifest.json').read_text());assert m['files']==test_files and m['shards']==[test_files[::2],test_files[1::2]]
 assert m['testConcurrency']==4 and m['perShardTimeoutMs']==90000 and m['totalTestBudgetMs']==180000
 t=(path/'tests.log').read_text();n=sum(map(int,re.findall(r'^# tests (\d+)$',t,re.M)));p=sum(map(int,re.findall(r'^# pass (\d+)$',t,re.M)));assert n==p==1084
 assert all(sum(map(int,re.findall(r'^# '+key+r' (\d+)$',t,re.M)))==0 for key in ['fail','cancelled','skipped','todo']);counts.append(n)
guis=[]
for path in [gui,qaDir/'electron']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS' and len(v['records'])==21;assert all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in v['records']);guis.append(sum(len(r['summary'].get('checks',[])) for r in v['records']))
assert guis==[177,177]
for path in [out/'developer-reports-final',qaDir/'reports-desktop']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS' and len(v['checks'])==13
for path in [out/'developer-team-final',qaDir/'team-desktop']:
 v=json.loads((path/'summary.json').read_text());assert v['status']=='PASS' and len(v['checks'])==9
assert json.loads((out/'developer-design-correction.json').read_text())['status']=='PASS'
assert qa['supplementalDesignCorrection']['status']=='PASS' and qa['supplementalDesignCorrection']['beforeAfterUnchanged']
assert qa['teamDesktopAssertions']==9 and qa['team-states']['status']=='PASS' and qa['teamReadStateAssertions']==5 and len(qa['supplementalVisual']['records'])==3
assert qa['coverageAudit']['tests']==1084 and qa['coverageAudit']['files']==130 and qa['focusedReports']['tests']==16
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
checkpoint={'schemaVersion':1,'phase':9,'phaseStatus':'IN_PROGRESS','milestone':'9.4 approved skill selection and recipient-readback handoff UI with full team E2E','milestoneStatus':'SCOPED_COMPLETE','scope':'Main-owned per-role skill choice and atomic fresh run pins; actual-recipient readback accept/reject; synthetic 3/4-role core/journal/E2E. No managed rollout, automatic dispatch or real model/OS/owner proof.','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'Owner explicitly requested Phase9.4 skill selection and accept/reject UI, backend integration, full-team E2E and independent QA; releaseBLOCKED/native+mergeOFF','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'requirementsHashes':requirements,'sourceHashes':source,'artifactHashes':artifacts,'verification':{'developerNode':counts[0],'independentNode':counts[1],'developerFocused':9,'independentFocused':16,'focusedIncludedInFull':True,'testFiles':130,'developerLegacyElectron':177,'independentLegacyElectron':177,'legacyElectronModes':21,'developerReportElectron':13,'independentReportElectron':13,'reportElectronModes':1,'reportUIConsumers':['Task','RegistryAgent','Office'],'developerTeamElectron':9,'independentTeamElectron':9,'teamE2E':['3role','4role','QA-fail-fix-retest','thirdQA-owner-pause','ACK-reopen','quota','auth','cancel'],'supplementalRequirementsConflictE2E':True,'teamGuiAckDeadlineMs':120000,'teamGuiAckTestClockMappingMs':150,'actualPendingAckHeld':True,'teamReadStates':{'status':qa['team-states']['status'],'groups':qa['teamReadStateAssertions']},'rejectAutomaticallyReroutes':False,'reportSchema':29,'reportUIEnabled':'explicit configured host only','managed29Enabled':False,'reportWorkflowControlEnabled':False,'independentSourceFiles':qa['copiedSourceFiles'],'independentDependencyTrees':len(qa['dependencies']),'runtimeAndNodeTestsUnchanged':True,'dependenciesUnchanged':True,'originalAllSourceUnchanged':False,'guiReadinessProducerAmendment':producer,'affectedTeamGuiRerun':True,'testShards':2,'testConcurrency':4,'perShardCapSeconds':90,'totalTestBudgetSeconds':180,'productionCapsChanged':False,'consumerMatrixApplicableCells':40,'consumerMatrixNotApplicableCells':8,'consumerMatrixTargets':4,'independentRetainedTilePixelAudit':True,'readbackModelSessionQualified':False,'actualProjectRuntimeContractEnrolled':False,'allStateAppVisualConsistencyQualified':False,'coldNpmCiVerified':False,'dependencyProvenance':'Pinned installed dependency trees copied and hash/size/mode/link checked; no new download or publisher signature proof'},'independentQAReport':'phase9/team-ui/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'remaining':['Owner resolution/correction after user reject, report-dependent mandatory control integration and wholePhase9 P9-01–22 closing review','Solo/recovery/custom-flow broader integration; runtime consistency enrollment and managed migration/backup/update/rollback','Real provider/readback/OS/credential/supervisor/owner/Git/signing/notarization/release qualification']}
(out/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
v={'status':'PASS','scope':checkpoint['scope'],'sourceFiles':len(source),'artifacts':len(artifacts),'nodeTests':counts,'legacyElectron':guis,'reportElectron':[13,13],'teamElectron':[9,9],'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
