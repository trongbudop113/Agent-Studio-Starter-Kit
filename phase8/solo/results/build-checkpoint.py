from pathlib import Path
import json,hashlib,datetime,subprocess
out=Path('phase8/solo/results');parent=Path('phase8/evaluation/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
assert sha(parent)=='d878f86fab47d92bc8fbe9ca345919da04849881958a4a639b9a09083a0c0d66'
prior=read(parent)
for group in ['artifactHashes','requirementsHashes']:
 for name,digest in prior[group].items():assert sha(name)==digest,(group,name)
finalManifest=read(out/'qa-final/source-hashes.json')
for group in ['sourceFiles','evidenceFiles']:
 for name,digest in finalManifest[group].items():assert sha(name)==digest,('finalManifest',group,name)
qa=read(out/'qa-isolated/reproduction.json');assert qa['status']=='PASS' and qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
for name,digest in qa['sourceHashes'].items():assert sha(name)==digest,('qa-source',name)
assert 'SOLO MODE PASS' in Path('phase8/solo/QA-REPORT.md').read_text()
assert Path('phase8/solo/results/developer-desktop-build.log').read_text().strip()=='Desktop renderer and sandbox preload built'
assert any(command['name']=='build-desktop' and command['exitCode']==0 for command in qa['commands'])
controlled=read(out/'developer-controlled/environment.json');assert controlled['status']=='PASS' and controlled['sourceUnchangedAfterRun']
assert (out/'developer-recovery.log').read_text().strip()=='SOLO_RECOVERY_PASS'
assert (out/'qa-isolated/solo-recovery.log').read_text().strip()=='SOLO_RECOVERY_PASS'
for directory,passed,failed in [(out/'developer-full',864,1),(out/'developer-final',863,2)]:
 assert read(directory/'summary.json')['status']=='FAIL'
 tap=(directory/'tests.log').read_text();assert f'# pass {passed}' in tap and f'# fail {failed}' in tap
nodeCounts=[]
for directory in [out/'developer-controlled',out/'qa-isolated/check']:
 summary=read(directory/'summary.json');assert summary['status']=='PASS'
 import re
 tap=(directory/'tests.log').read_text();assert '# fail 0' in tap and '# skipped 0' in tap;nodeCounts.append(int(re.findall(r'^# tests (\d+)$',tap,re.M)[-1]))
assert nodeCounts[0]==nodeCounts[1]
electron=[]
for directory in [out/'developer-electron',out/'qa-isolated/electron']:
 summary=read(directory/'summary.json');assert summary['status']=='PASS' and len(summary['records'])==18
 count=sum(len(r['summary']['checks']) for r in summary['records']);assert count==148;electron.append(count)
files=set(prior['sourceHashes'])|set(qa['sourceHashes'])|{'phase8/solo/results/run-controlled-check.py','phase8/solo/results/build-checkpoint.py'}|{'README.md','CHANGELOG.md','phase8/STATUS.md','phase8/PLAN.md'}
files.update(str(p) for p in Path('phase8/solo').glob('*.md'))
sources={name:sha(name) for name in sorted(files)};changed=[name for name,digest in sources.items() if prior['sourceHashes'].get(name)!=digest];(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
artifacts={str(p):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and not p.is_symlink() and p.name not in ['checkpoint.json','verification.json','qa-checkpoint-verification.json'] and '__pycache__' not in p.parts}
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-8-agent-capabilities'
j={'schemaVersion':1,'phase':8,'status':'IN_PROGRESS','milestone':'8.2A controlled-environment headless solo Agent mode and team handoff','milestoneStatus':'SCOPED_COMPLETE','qualificationScope':'Controlled-environment synthetic headless; original CLI fixture availability unresolved; no UI/managed rollout','ownerAuthorization':'Explicit request to implement solo role/Agent and independent QA; release blocked/native+merge off','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':branch,'gitHead':None,'previousCheckpoint':str(parent),'previousCheckpointSha256':sha(parent),'requirementsHashes':prior['requirementsHashes'],'requirementsChanged':[],'sourceHashes':sources,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase8/solo/QA-REPORT.md','verification':{'developerNodeTests':nodeCounts[0],'independentNodeTests':nodeCounts[1],'developerElectronAssertions':148,'independentElectronAssertions':148,'developerFocused':6,'independentFocused':9,'focusedIncludedInFullSuite':True,'sourceFilesCopied':qa['copiedSourceFiles'],'dependencyTreesCopied':len(qa['dependencies']),'coldNpmCiVerified':False,'schema25ExplicitOptIn':True,'evaluationOnlySchema':24,'skillsOnlySchema':23,'soloAssignmentPinned':True,'soloCompletionIsIndependentQA':False,'handoffAutoDispatch':False,'legacyManagedSchema':22,'skillPersistenceQualified':'synthetic-controlled-headless','executionAdmissionIntegrated':True,'instructionOnly':True,'testCapsChanged':False,'qualificationEnvironment':'Private HOME/TMPDIR/PATH; original inherited environment not qualified','developerOriginalFullPassCounts':[864,863],'developerOriginalFullFailureCounts':[1,2],'originalFailuresPreserved':True,'defaultEnvironmentRootCauseKnown':False,'soloRecoveryQualified':'Synthetic interruption/fence/cleanup/reopen/resume; not OS supervisor proof','realProviderOrAccountTested':False,'evaluationLevelImplemented':'versioned synthetic exact-output evaluation only','trainingLifecycleImplemented':False,'xpImplemented':False,'packagedSkillsEnabled':False},'releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'phase8Remaining':['managed schema23/24/25 migration/rollout qualification before packaged enablement','real benchmark calibration and level UI/training lifecycle','solo-mode UI and managed25 rollout','office dashboard','integration E2E and owner review']}
(out/'checkpoint.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for name,digest in j[group].items():assert sha(name)==digest,(group,name)
v={'status':'PASS','phase8Status':'IN_PROGRESS','milestoneStatus':'SCOPED_COMPLETE','qualificationScope':'Controlled-environment synthetic headless; original CLI fixture availability unresolved; no UI/managed rollout','releaseStatus':'BLOCKED','sourceFiles':len(sources),'artifacts':len(artifacts),'changedFiles':len(changed),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v,indent=2))
