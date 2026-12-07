from pathlib import Path
import json,hashlib,datetime,subprocess
out=Path('phase8/office/results');parent=Path('phase8/solo-ui/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
assert sha(parent)=='c430cbe97f1a08c2dd365e36c9a174785f993d28829f5f4e2c9ebafff5978c42'
prior=read(parent)
for group in ['artifactHashes','requirementsHashes']:
 for name,digest in prior[group].items():assert sha(name)==digest,(group,name)
finalManifest=read(out/'qa-final/source-hashes.json')
for group in ['sourceFiles','evidenceFiles']:
 for name,digest in finalManifest[group].items():assert sha(name)==digest,('finalManifest',group,name)
qa=read(out/'qa-isolated/reproduction.json');assert qa['status']=='PASS' and qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
for name,digest in qa['sourceHashes'].items():assert sha(name)==digest,('qa-source',name)
assert 'OFFICE DASHBOARD PASS' in Path('phase8/office/QA-REPORT.md').read_text()
assert Path('phase8/office/results/developer-desktop-build-final.log').read_text().strip()=='Desktop renderer and sandbox preload built'
assert any(c['name']=='build-desktop' and c['exitCode']==0 for c in qa['commands'])
controlled=read(out/'developer/environment.json');assert controlled['status']=='PASS' and controlled['sourceUnchangedAfterRun']
nodeCounts=[]
for directory in [out/'developer',out/'qa-isolated/check']:
 summary=read(directory/'summary.json');assert summary['status']=='PASS'
 import re
 tap=(directory/'tests.log').read_text();assert '# fail 0' in tap and '# skipped 0' in tap;nodeCounts.append(int(re.findall(r'^# tests (\d+)$',tap,re.M)[-1]))
assert nodeCounts[0]==nodeCounts[1]
electron=[]
for directory in [out/'developer-electron',out/'qa-isolated/electron']:
 summary=read(directory/'summary.json');assert summary['status']=='PASS' and len(summary['records'])==20
 count=sum(len(r['summary']['checks']) for r in summary['records']);assert count==168;electron.append(count)
files=set(prior['sourceHashes'])|set(qa['sourceHashes'])|{'phase8/office/results/run-controlled-check.py','phase8/office/results/build-checkpoint.py'}|{'README.md','CHANGELOG.md','phase8/STATUS.md','phase8/PLAN.md'}
files.update(str(p) for p in Path('phase8/office').glob('*.md'))
sources={name:sha(name) for name in sorted(files)};changed=[name for name,digest in sources.items() if prior['sourceHashes'].get(name)!=digest];(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
artifacts={str(p):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and not p.is_symlink() and p.name not in ['checkpoint.json','verification.json','qa-checkpoint-verification.json'] and '__pycache__' not in p.parts}
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-8-agent-capabilities'
j={'schemaVersion':1,'phase':8,'status':'IN_PROGRESS','milestone':'8.3A pixel office recorded-status dashboard and exact-Agent assignment','milestoneStatus':'SCOPED_COMPLETE','ownerAuthorization':'Explicit office dashboard/exact-Agent tasks/real status/independent QA; owner chose pixel art','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':branch,'gitHead':None,'previousCheckpoint':str(parent),'previousCheckpointSha256':sha(parent),'requirementsHashes':prior['requirementsHashes'],'requirementsChanged':[],'sourceHashes':sources,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase8/office/QA-REPORT.md','verification':{'developerNodeTests':nodeCounts[0],'independentNodeTests':nodeCounts[1],'developerElectronAssertions':168,'independentElectronAssertions':168,'legacyElectronAssertions':158,'newOfficeUIAssertions':10,'developerFocused':5,'independentFocused':8,'focusedIncludedInFullSuite':True,'sourceFilesCopied':qa['copiedSourceFiles'],'dependencyTreesCopied':len(qa['dependencies']),'coldNpmCiVerified':False,'schema25ExplicitDevOptIn':True,'newJournalSchema':False,'skillsOnlySchema':23,'metadataOnly':True,'style':'static pixel art keyed by Agent ID','liveStatusVerified':False,'projectActivityOnly':True,'autoLaunch':False,'privateExactGrants':True,'managedDevOptInAllowed':False,'legacyManagedSchema':22,'skillPersistenceQualified':'synthetic-controlled-headless','executionAdmissionIntegrated':True,'instructionOnly':True,'testCapsChanged':False,'qualificationEnvironment':'Private HOME/TMPDIR/PATH; inherited original CLI availability failures remain unproven','realProviderOrAccountTested':False,'evaluationLevelImplemented':'versioned synthetic exact-output evaluation only','trainingLifecycleImplemented':False,'xpImplemented':False,'packagedSkillsEnabled':False},'releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'phase8Remaining':['managed schema23/24/25 migration/rollout qualification before packaged enablement','real benchmark calibration and level UI/training lifecycle','solo execution/recovery/handoff UI','office operational controls and measured skills/level/history integration','integration E2E and owner review']}
(out/'checkpoint.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for name,digest in j[group].items():assert sha(name)==digest,(group,name)
v={'status':'PASS','phase8Status':'IN_PROGRESS','milestoneStatus':'SCOPED_COMPLETE','releaseStatus':'BLOCKED','sourceFiles':len(sources),'artifacts':len(artifacts),'changedFiles':len(changed),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v,indent=2))
