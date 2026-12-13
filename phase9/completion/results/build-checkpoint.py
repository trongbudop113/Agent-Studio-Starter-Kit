from pathlib import Path
import os,json,hashlib,re,subprocess,datetime
repo=Path.cwd();out=repo/'phase9/completion/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
parent=repo/'phase9/source-gateway/results/checkpoint.json';assert sha(parent)=='d1fd933cda6c0547f7e8505286655c01b1884b737b785c69359be43cd3f2a059'
dev=json.loads((out/'developer-final/summary.json').read_text());qa=json.loads((out/'qa-final/reproduction.json').read_text())
assert dev['status']=='PASS' and dev['sourceUnchanged'] and qa['status']=='PASS' and qa['sourceUnchanged'] and qa['dependenciesUnchanged']
qualified=json.loads((out/'qa-final/qualified-reproduction.json').read_text());amend=json.loads((out/'qa-final/ui-amendment/reproduction.json').read_text());devui=json.loads((out/'developer-ui-final/amendment.json').read_text())
assert qualified['status']==amend['status']==devui['status']=='PASS' and qualified['finalQualifiedSourcesVerified'] and qualified['originalProofPreserved']
assert not qualified['sourceUnchanged'] and qualified['backendAndNodeTestSourcesUnchanged'] and qualified['dependenciesUnchanged'] and qualified['derivedHelpersUnchanged']
expected_ui=['apps/desktop/i18n.mjs','apps/desktop/source-view.jsx','apps/desktop/style.css','tests/source-import-desktop-smoke.mjs']
assert sorted(devui['changes'])==expected_ui and sorted(d['path'] for d in amend['amendment'])==expected_ui
for old in [dev,qa]:
 assert sorted(n for n,h in old['sourceHashes'].items() if sha(repo/n)!=h)==expected_ui
for n,h in qualified['qualifiedSourceHashes'].items():assert sha(repo/n)==h
assert devui['sourceUnchangedExceptDeclaredUI'] and qualified['affectedGuiAfterUiAmendment']['modes']==6 and qualified['affectedGuiAfterUiAmendment']['checks']==60

files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'));assert len(files)==143
for p in [out/'developer-final/check',out/'qa-final/check']:
 assert json.loads((p/'summary.json').read_text())['status']=='PASS';m=json.loads((p/'test-manifest.json').read_text());assert m['files']==files and m['shards']==[files[::2],files[1::2]] and m['testConcurrency']==4 and m['perShardTimeoutMs']==90000 and m['totalTestBudgetMs']==180000
 t=(p/'tests.log').read_text();assert sum(map(int,re.findall(r'^# tests (\d+)$',t,re.M)))==sum(map(int,re.findall(r'^# pass (\d+)$',t,re.M)))==1193
 assert all(sum(map(int,re.findall(r'^# '+k+r' (\d+)$',t,re.M)))==0 for k in ['fail','cancelled','skipped','todo'])
gui=json.loads((out/'developer-electron/summary.json').read_text());assert gui['status']=='PASS' and len(gui['records'])==27 and sum(len(r['summary']['checks']) for r in gui['records'])==237
assert qa['legacyGui']=={'modes':21,'checks':177}
assert qa['focused']['tests']==24
for name,count in [('source-import-electron',8),('source-files-electron',11),('sources-electron',10),('team-electron',9),('reports-electron',13),('resolution-electron',9)]:assert qa[name]['checks']==count
assert qa['derivedHelpersUnchanged'] and len(qa['derivedHelpers'])==2
root_helpers=json.loads((out/'developer-derived-helpers.json').read_text())
for name,record in root_helpers.items():
 expected=sha(repo/('packages/studio/native/'+name+'.c'));assert record['sourceSha256']==expected
 q=qa['derivedHelpers']['packages/studio/dist/native/'+name];assert q['manifest']['sourceSha256']==expected and q['manifest']['binarySha256']==q['binary']['sha256']
acceptance=json.loads((out/'qa-final/ui-amendment/acceptance-audit.json').read_text());assert acceptance['status']=='PASS' and acceptance['scanGeneration']==5
assert [r['id'] for r in acceptance['acceptance']]==['P9-'+str(i).zfill(2) for i in range(1,23)]
assert acceptance['ownerResultsReview']=='PENDING_OWNER_REVIEW' and acceptance['realSdkDeviceTests']=='NOT_RUN_OWNER_CONTEXT_UNAVAILABLE'
assert len(acceptance['masters'])==4 and len(acceptance['controlledDesignFullSuiteCases'])==6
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
for n,h in qualified['qualifiedSourceHashes'].items():assert source.get(n,h)==h;source[n]=h
for n,h in amend['tools'].items():assert sha(repo/n)==h;source[n]=h
artifacts={}
for p in out.rglob('*'):
 if not p.is_file() or any(k in p.parts for k in ['private-profile','empty-state','__pycache__']):continue
 if p.parent==out and p.name in ['checkpoint.json','verification.json','independent-checkpoint-audit.json']:continue
 if p.suffix in ['.json','.log','.txt','.png','.py','.mjs','.md'] or p.name in ['node-ready','gui-ready']:artifacts[str(p.relative_to(repo))]=sha(p)
requirements={n:sha(repo/n) for n in json.loads(parent.read_text())['requirementsHashes']}
c={'schemaVersion':1,'phase':9,'phaseStatus':'LOCAL_QA_COMPLETE_PENDING_OWNER_REVIEW','milestone':'Phase9 local implementation and acceptance completion','milestoneStatus':'LOCAL_COMPLETE','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'Owner continued Flutter Dev/QC and optional BE/DB multiple-source work. Release blocked, native/merge off.','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'sourceHashes':source,'artifactHashes':artifacts,'requirementsHashes':requirements, 'verification':{'developerNode':1193,'independentNode':1193,'testFiles':143,'developerFocused':2,'independentFocused':24,'focusedIncludedInFull':True,'guiChecksEach':237,'guiModesEach':27,'sourceUnchanged':False,'originalProofPreserved':True,'backendAndNodeTestSourcesUnchanged':True,'declaredUiOnlyAmendmentFiles':expected_ui,'relatedNodeAfterUiAmendment':qualified['relatedNodeAfterUiAmendment'],'affectedGuiAfterUiAmendment':qualified['affectedGuiAfterUiAmendment'],'dependenciesUnchanged':True,'independentSources':qa['sourceFiles'],'dependencyTrees':len(qa['dependencies']),'testConcurrency':4,'perShardTimeoutMs':90000,'totalTestBudgetMs':180000,'schema31OptInOnly':True,'defaultManaged31Enabled':False,'approvedSnapshotUIConfiguredHostOnly':True,'selectedFileGatewayAvailable':True,'generatedDiskFilesRead':True,'derivedHelperCount':2,'nativeSelectedFileImportImplemented':True,'arbitraryFolderScanOrCloneImplemented':False,'designerSoloTaskAwareAtomicSupported':True,'ownerConfirmedNoFlutterProject':True,'ownerReviewRecorded':False,'realSourceImportPerformed':False,'realFlutterTestsExecuted':False,'sdkInvokedOrInstalled':False,'mobileProficiencyEvaluated':False,'multiRootWriteAuthorityGranted':False,'automaticDispatchEnabled':False,'coldNpmCiVerified':False},'scope':'Completed local Phase9 contracts/skills/3-4role routing/handoff/report/correction/UI/source selection and atomic task-aware Designer solo, acceptanceP9-01–22 mapped to bounded evidence. Native selected-file import persists published metadata/consents and supports reopen/current checks; configured Team host/fake provider E2E. No production/realFlutter/provider/OS/managed certification; owner review pending.','remaining':['Owner review of concrete closing results before final phase closure; actual user Flutter project not supplied, SDK/device/API/DB and realprovider/OS qualification remain NOT_RUN','Real Flutter emulator/device/API/DB and benchmark evaluation','Managed31 migration/backup/rollback and broader Phase9 acceptance; inherited provider/OS/supervisor/owner/Git/signing/release gates'],'independentQAReport':'phase9/completion/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
(out/'checkpoint.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n');v={'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'requirements':len(requirements),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v))
