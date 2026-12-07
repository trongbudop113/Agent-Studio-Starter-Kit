from pathlib import Path
import json,hashlib,datetime,subprocess,os,importlib.util
root=Path.cwd();out=Path('phase7/managed-install/results');previous=Path('phase7/runtime-hardening/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
assert sha(previous)=='00864d6b9ec486dcbda51ff1d4596d471ab97d439c5ffd87cb5f01ae6e73e4bc';prior=read(previous)
for group in ['requirementsHashes','artifactHashes']:
 for f,h in prior[group].items():assert sha(f)==h,(group,f)
qa=read(out/'qa-final/source-hashes.json')
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa[group].items():assert sha(f)==h,(group,f)
assert 'MANAGED LIFECYCLE PASS AFTER RETEST' in Path('phase7/managed-install/QA-REPORT.md').read_text()
developer=read(out/'developer-final/summary.json');assert developer['status']=='PASS'
assert '# tests 801' in (out/'developer-final/tests.log').read_text() and '# fail 0' in (out/'developer-final/tests.log').read_text()
initial=read(out/'qa-isolated/reproduction.json');final=read(out/'qa-isolated/reproduction-final.json');assert initial['status']=='FAIL' and final['status']=='PASS_AFTER_RETEST'
assert read(out/'qa-isolated/check/summary.json')['status']=='FAIL'
initialTap=(out/'qa-isolated/check/tests.log').read_text();assert '# pass 799' in initialTap and '# fail 2' in initialTap and 'CLI_VERSION_UNVERIFIED' in initialTap
retest=(out/'qa-isolated/tests-default-retest.log').read_text();assert '# tests 801' in retest and '# fail 0' in retest
assert '# tests 2' in (out/'qa-isolated/focused-cli-retest.log').read_text()
assert final['sourceUnchangedAfterRun'] and final['dependenciesUnchangedAfterRun'] and final['noRecompile'] and not final['capsChanged']
for f,h in final['sourceHashes'].items():assert sha(f)==h,('isolatedSource',f)
assert final['verificationMethod']['fullScriptsCheckRerun'] is False
assert all(c['exitCode']==0 for c in final['continuationCommands'])
for pattern in ['developer-*-regression/summary.json','qa-isolated/runtime-*/summary.json']:
 reports=[read(p) for p in sorted(out.glob(pattern))];assert len(reports)==18 and all(j['status']=='PASS' for j in reports) and sum(len(j['checks']) for j in reports)==148
for path,scenarios in [('developer-lifecycle/summary.json',9),('qa-isolated/managed-e2e/summary.json',10)]:
 j=read(out/path);assert j['status']=='PASS' and j['scenarios']==scenarios and j['packagedRuntimeAssertionsNested']==18
 assert not j['nativeEnabled'] and not j['mergeEnabled'] and not j['releaseReady'] and not j['schemaMigrationPerformed'] and not j['workerStopAttested']
assert 'Ran 4 tests' in (out/'qa-isolated/focused-package.log').read_text() and 'OK' in (out/'qa-isolated/focused-package.log').read_text()
assert read(out/'schema21-refusal.json')['stateBytesUnchanged']
spec=importlib.util.spec_from_file_location('managed',root/'scripts/managed_install.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
builds=read(out/'developer-lifecycle/builds.json');qaBuilds=read(out/'qa-isolated/managed-e2e/builds.json')
for label,build in builds.items():
 m=module.h.verify(build['root'],build['packageDigest']);assert m['asar']['managedLifecycle']==1 and m['asar']['fusePolicySatisfied'] and m['signing']=='LOCAL_ADHOC_ONLY'
 q=qaBuilds[label];module.h.verify_artifact(q['root'],q['packageDigest']);assert q['packageDigest']==build['packageDigest'],('sameHostBuildDigest',label)
current=module.current(read(out/'developer-lifecycle/summary.json')['installRoot']);assert current['receipt']['generation']==3 and current['receipt']['currentDigest']==builds['v1']['packageDigest']
files=set(prior['sourceHashes'])
for top in ['apps','packages','scripts','tests']:
 for at,dirs,names in os.walk(top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__','.git']]
  for name in names:
   p=Path(at)/name
   if p.is_file() and not p.is_symlink() and not name.endswith('.tsbuildinfo'):files.add(str(p))
files.update(str(p) for p in Path('phase7/managed-install').glob('*.md'));source={f:sha(f) for f in sorted(files)};changed=[f for f,h in source.items() if prior['sourceHashes'].get(f)!=h];(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
artifacts={}
for at,dirs,names in os.walk(out):
 dirs[:]=sorted(d for d in dirs if d not in ['__pycache__','private-profile','empty-state','home','node_modules'])
 for name in sorted(names):
  p=Path(at)/name
  if p.is_file() and not p.is_symlink() and name not in ['checkpoint.json','verification.json'] and p.suffix in ['.json','.log','.txt','.py','.png','.md','.ts']:artifacts[str(p)]=sha(p)
assert subprocess.check_output(['git','branch','--show-current'],text=True).strip()=='codex/phase-7-security-release'
j={'schemaVersion':1,'phase':7,'status':'IN_PROGRESS','milestone':'Managed UI process/update exclusion, historical ASAR install rollback and schema22 refusal gates','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':'codex/phase-7-security-release','gitHead':None,'previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':prior['requirementsHashes'],'requirementsChanged':[],'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase7/managed-install/QA-REPORT.md','verification':{'developerDefaultCheck':'PASS','developerNodeTests':801,'developerElectronAssertions':148,'developerManagedScenarios':9,'independentInitialScriptsCheck':'FAIL_799_OF_801','independentFocusedCliRetest':2,'independentExactDefaultNodeRetest':801,'independentFinalStatus':'PASS_AFTER_RETEST','independentFullScriptsCheckRerun':False,'independentElectronAssertions':148,'independentPythonCases':4,'independentManagedScenarios':10,'runtimeAssertionsNestedPerManagedSuite':18,'sourceFilesCopied':len(final['sourceHashes']),'dependencyTreesCopied':len(final['dependencies']),'sameHostManagedBuildReproducible':True,'journalSchemaSupported':[22],'unsupportedSchemasTested':[21,23],'schemaMigrationPerformed':False,'externalWorkerStopAttested':False,'productionOSIsolationQualified':False,'availabilityInitialFailureRootCause':'UNPROVEN','productionCapsChanged':False},'managedBuilds':builds,'ownerSigningEnvironment':'NOT_CONFIGURED_OWNER_CONFIRMED_2026-12-05','localAdhocSigningPermission':'APPROVED_PERSISTING','developerIDNotarizationUpload':'NOT_AUTHORIZED_OR_QUALIFIED','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'phase8Activated':False}
(out/'checkpoint.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in j[group].items():assert sha(f)==h,(group,f)
result={'status':'PASS','phase7Status':'IN_PROGRESS','releaseStatus':'BLOCKED','sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':len(changed),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
