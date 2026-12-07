from pathlib import Path
import json,hashlib,datetime,subprocess,os
root=Path.cwd();out=Path('phase7/local-release/results');previous=Path('phase7/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
assert sha(previous)=='1355c42b2ccbe086617aad2ca3b6c118a7dedce8c51366429fc67eb38d3d819e'
prior=read(previous)
for group in ['requirementsHashes','artifactHashes']:
 for f,h in prior[group].items():assert sha(f)==h,(group,f)
assert 'codex/phase-7-security-release'==subprocess.check_output(['git','branch','--show-current'],text=True).strip()
qa=read(out/'qa-final/source-hashes.json')
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa[group].items():assert sha(f)==h,(group,f)
assert 'LOCAL ENGINEERING PASS' in Path('phase7/local-release/QA-REPORT.md').read_text()
initialQA=read(out/'qa-isolated/reproduction.json');finalQA=read(out/'qa-isolated/reproduction-final.json')
assert initialQA['status']=='FAIL' and finalQA['status']=='PASS_AFTER_RETEST'
assert finalQA['sourceUnchangedAfterRun'] and finalQA['dependenciesUnchangedAfterRun'] and not finalQA['capsChanged']
assert all(c['exitCode']==0 for c in finalQA['continuationCommands'] if c['name'] not in ['package-e2e'])
assert '# tests 789' in (out/'qa-isolated/check/tests.log').read_text() and '# fail 0' in (out/'qa-isolated/check/tests.log').read_text()
independentModes=['baseline','projects','tasks','git','git-reader','git-packed-retest','git-diff','project-registration','task-creation','evidence','operator','review-control','worktree-registration','agent-role','accounts','rules','rule-lifecycle','completion']
independentChecks=[read(out/('qa-isolated/runtime-'+m+'/summary.json')) for m in independentModes]
assert all(j['status']=='PASS' for j in independentChecks) and sum(len(j['checks']) for j in independentChecks)==148
independentPackage=read(out/'qa-isolated/package-e2e-qualified/summary.json')
assert independentPackage['status']=='PASS' and independentPackage['packageChecks']==10 and independentPackage['packagedRuntimeChecks']==18
assert 'Ran 12 tests' in (out/'qa-isolated/focused-package.log').read_text() and 'OK' in (out/'qa-isolated/focused-package.log').read_text()
developer=read(out/'developer-consolidated.json');assert developer['status']=='PASS' and developer['nodeTests']==789 and developer['electronChecks']==148
packaged=read(out/'developer-qualified-e2e/summary.json');assert packaged['status']=='PASS' and packaged['packageChecks']==10 and packaged['packagedRuntimeChecks']==18
assert packaged['builds']['a']['packageDigest']==packaged['builds']['b']['packageDigest']
# Independently re-hash every actual shipped file before recording the root-built artifact.
import importlib.util
spec=importlib.util.spec_from_file_location('local_package',root/'scripts/local_package.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
for build in packaged['builds'].values():module.verify(build['root'],build['packageDigest'])
source=set(prior['sourceHashes'])
for top in ['apps','packages','scripts','tests']:
 for p in Path(top).rglob('*'):
  if p.is_file() and not p.is_symlink() and not set(p.parts)&{'dist','node_modules','__pycache__'} and not p.name.endswith('.tsbuildinfo'):source.add(str(p))
source.update(str(p) for p in Path('phase7/local-release').glob('*.md'))
sourceHashes={f:sha(f) for f in sorted(source)}
changed=[f for f,h in sourceHashes.items() if prior['sourceHashes'].get(f)!=h]
(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
artifacts={}
for directory,dirs,names in os.walk(out):
 dirs[:]=sorted(d for d in dirs if d not in ['__pycache__','private-profile','empty-state','home','node_modules'])
 for name in sorted(names):
  p=Path(directory)/name
  if p.is_file() and not p.is_symlink() and p.name not in ['checkpoint.json','verification.json'] and p.suffix in ['.json','.log','.txt','.py','.png','.md']:artifacts[str(p)]=sha(p)
checkpoint={'schemaVersion':1,'phase':7,'status':'IN_PROGRESS','localEngineeringStatus':'COMPLETE','releaseStatus':'BLOCKED','milestone':'Local packaging, integrity, transactional preview lifecycle and consolidated independent QA','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':'codex/phase-7-security-release','gitHead':None,'previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':prior['requirementsHashes'],'requirementsChanged':[],'sourceHashes':sourceHashes,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase7/local-release/QA-REPORT.md','independentManifest':'phase7/local-release/results/qa-final/source-hashes.json','verification':{'developerNodeTests':789,'developerElectronChecks':148,'packagedScenarios':10,'packagedRuntimeAssertionsNestedWithinScenarios':18,'sameHostToolchainReproducible':True,'actualPackageTreesVerified':3,'parentArtifactsVerified':len(prior['artifactHashes']),'requirementsUnchanged':30,'independentQA':'LOCAL ENGINEERING PASS AFTER RETEST','independentOriginalAttempt':'FAIL','independentFinalStatus':'PASS_AFTER_RETEST','independentNodeTests':789,'independentElectronChecks':148,'independentPackageNegativeTests':12,'independentPackagedScenarios':10,'independentPackagedRuntimeAssertionsNestedWithinScenarios':18,'availabilityFailureRetained':'git-packed first attempt timeout50s; same-source/same-cap retest PASS; rootcause unproven','coldNpmCiVerified':False,'signingNotarizationVerified':False,'productionUpdaterQualified':False},'previewBuilds':packaged['builds'],'releaseBlockers':['Electron stable patch qualification and dependency publisher provenance','Fuse policy, Developer ID signing, notarization, staple and Gatekeeper','Production supervisor/active-run update and schema migration rollback qualification','Native OS/credential isolation, provider real-account and owner permission gates','Explicit owner release approval'],'nativeEnabled':False,'mergeEnabled':False,'phase8Activated':False}
(out/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in checkpoint[group].items():assert sha(f)==h,(group,f)
result={'status':'PASS','phase7Status':checkpoint['status'],'localEngineeringStatus':'COMPLETE','releaseStatus':'BLOCKED','sourceFiles':len(sourceHashes),'artifacts':len(artifacts),'changedFiles':len(changed),'checkpointSha256':sha(out/'checkpoint.json')}
(out/'verification.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
