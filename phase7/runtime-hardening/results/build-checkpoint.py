from pathlib import Path
import json,hashlib,datetime,subprocess,os,importlib.util
root=Path.cwd();out=Path('phase7/runtime-hardening/results');previous=Path('phase7/local-release/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
assert sha(previous)=='a804f5a0c5286f1bea629a6bc760541a75c0e282fbce5e0a7080816a59de697d';prior=read(previous)
for group in ['requirementsHashes','artifactHashes']:
 for f,h in prior[group].items():assert sha(f)==h,(group,f)
qa=read(out/'qa-final/source-hashes.json')
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa[group].items():assert sha(f)==h,(group,f)
assert 'LOCAL RUNTIME/ASAR PASS' in Path('phase7/runtime-hardening/QA-REPORT.md').read_text()
assert read(out/'developer/summary.json')['status']=='PASS'
assert '# tests 789' in (out/'developer/tests.log').read_text() and '# fail 0' in (out/'developer/tests.log').read_text()
modes=sorted(out.glob('developer-*-regression/summary.json'));assert len(modes)==18
summaries=[read(p) for p in modes];assert all(j['status']=='PASS' for j in summaries) and sum(len(j['checks']) for j in summaries)==148
q=read(out/'qa-isolated/reproduction.json');assert q['status']=='PASS' and q['sourceUnchangedAfterRun'] and q['dependenciesUnchangedAfterRun']
assert '# tests 789' in (out/'qa-isolated/check/tests.log').read_text() and '# fail 0' in (out/'qa-isolated/check/tests.log').read_text()
qualified=[read(p) for p in sorted((out/'qa-isolated').glob('runtime-*/summary.json'))];assert len(qualified)==18 and all(j['status']=='PASS' for j in qualified) and sum(len(j['checks']) for j in qualified)==148
pkg=read(out/'qa-isolated/package-e2e/summary.json');assert pkg['status']=='PASS' and pkg['packageChecks']==10 and pkg['packagedRuntimeChecks']==18
cold=read(out/'cold-install.json');assert cold['status']=='FAIL' and cold['commands'][0]['exitCode']==0 and cold['commands'][1]['exitCode']==1
zipdata=read(out/'verified-electron-download.json');assert zipdata['status']=='PASS' and zipdata['version']=='45.6.1'
archive=Path(zipdata['archive']);assert sha(archive)==zipdata['sha256'];assert json.loads(Path('node_modules/electron/checksums.json').read_text())['electron-v45.6.1-darwin-arm64.zip']==zipdata['sha256']
assert json.loads(Path('apps/desktop/package.json').read_text())['devDependencies']=={'electron':'45.6.1','esbuild':'0.28.2','@electron/fuses':'2.1.3','@electron/asar':'4.3.4'}
spec=importlib.util.spec_from_file_location('candidate',root/'scripts/prepare-hardened-package.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
candidate=read(out/'hardened-guard-final-candidate.json');actual=module.verify(candidate['root'],candidate['packageDigest']);assert actual['asar']['fusePolicySatisfied'] and actual['signing']=='LOCAL_ADHOC_ONLY'
probes=read(out/'hardened-probes-qualified/summary.json');assert probes['status']=='PASS' and probes['scenarios']==9 and probes['packagedRuntimeAssertionsNested']==6
delta=read(out/'source-read-guard-delta.json');assert delta['fullSignedApplicationBytesModesLinksIdentical'] and delta['afterSha256']==sha('scripts/prepare-hardened-package.py')
previousCandidate=read(out/'hardened-candidate.json');assert module.p.inventory(previousCandidate['app'])==module.p.inventory(candidate['app'])
changes=[f for f,h in q['sourceHashes'].items() if sha(f)!=h];assert set(changes)=={'scripts/prepare-hardened-package.py','phase7/runtime-hardening/results/qa-hardening-negative.py'},changes
ownHardened=read(out/'qa-hardened/summary.json');missing=read(out/'qa-missing-asar.json');rebase=read(out/'qa-fixed-source-rebase.json')
assert ownHardened['status']=='PASS' and ownHardened['scenarios']==9 and ownHardened['packagedRuntimeAssertionsNested']==6
assert missing['status']=='PASS' and missing['additionalScenarioCount']==1 and not missing['fallbackSentinelExecuted'] and missing['exitCode']!=0
assert rebase['status']=='PASS' and rebase['fullAppTreeIdenticalToProbedArtifact'] and rebase['onlyFixedSourceReadGuardsChanged'] and rebase['afterSha256']==sha('scripts/prepare-hardened-package.py')
assert rebase['freshHardened']['packageDigest']==candidate['packageDigest']
assert module.p.inventory(ownHardened['app'])==module.p.inventory(candidate['app'])
module.verify(rebase['freshHardened']['root'],rebase['freshHardened']['packageDigest'])
finalSource=read(out/'qa-final-source-verification.json');assert finalSource['status']=='PASS'
for f,h in finalSource['sourceHashesAfterFinalVerificationDelta'].items():assert sha(f)==h,('finalSource',f)
assert 'Ran 12 tests' in (out/'qa-hardening-focused-final.log').read_text() and 'OK' in (out/'qa-hardening-focused-final.log').read_text()
files=set(prior['sourceHashes']);files.update(['scripts/install-electron-dist.py','scripts/asar-bootstrap.mjs','scripts/prepare-hardened-package.py','scripts/apply-local-fuses.mjs']);files.update(str(p) for p in Path('phase7/runtime-hardening').glob('*.md'))
source={f:sha(f) for f in sorted(files)};changed=[f for f,h in source.items() if prior['sourceHashes'].get(f)!=h];(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
artifacts={}
for at,dirs,names in os.walk(out):
 dirs[:]=sorted(d for d in dirs if d not in ['__pycache__','private-profile','empty-state','node_modules','home'])
 for name in sorted(names):
  p=Path(at)/name
  if p.is_file() and not p.is_symlink() and name not in ['checkpoint.json','verification.json'] and p.suffix in ['.json','.log','.txt','.py','.png','.md']:artifacts[str(p)]=sha(p)
assert subprocess.check_output(['git','branch','--show-current'],text=True).strip()=='codex/phase-7-security-release'
j={'schemaVersion':1,'phase':7,'status':'IN_PROGRESS','milestone':'Electron45.6.1 qualification, verified official archive, ASAR bootstrap and applied local-adhoc fuse policy','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':'codex/phase-7-security-release','gitHead':None,'previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':prior['requirementsHashes'],'requirementsChanged':[],'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase7/runtime-hardening/QA-REPORT.md','runtimeVersions':{'electron':'45.6.1','electronNode':'24.23.0','nodeCLI':'24.22.3','fuses':'2.1.3','asar':'4.3.4'},'verification':{'developerNodeTests':789,'developerElectronAssertions':148,'independentNodeTests':789,'independentElectronAssertions':148,'freshLegacyPackagedScenarios':10,'packagedAssertionsNested':18,'freshASARPreparation':'PASS','independentFocusedNegativesFinal':12,'developerHardenedScenarios':9,'independentHardenedScenarios':10,'independentHardenedRuntimeAssertionsNested':6,'hardenedRuntimeAssertionsNested':6,'latePythonVerifierDelta':'docstring plus two bounded nofollow fixed-source reads; focused retest and identical signed app tree; no full-suite rerun claim','coldNpmCi':'PASS_IGNORE_SCRIPTS','officialElectronInstaller':'FAIL_NATIVE_BINDING','officialReleaseZipChecksum':'PASS','publisherAttestationVerified':False,'fusesApplied':True,'signingPerformed':'LOCAL_ADHOC_ONLY'},'hardenedCandidate':candidate,'ownerPermissions':{'dependencyUpgradeAndLocalTests':'APPROVED_2026-12-05','fuseAndLocalAdhocSigning':'APPROVED_2026-12-05','developerIDNotarizationUpload':'NOT_AUTHORIZED'},'nativeEnabled':False,'mergeEnabled':False,'releaseStatus':'BLOCKED','phase8Activated':False}
(out/'checkpoint.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in j[group].items():assert sha(f)==h,(group,f)
result={'status':'PASS','phase7Status':'IN_PROGRESS','releaseStatus':'BLOCKED','sources':len(source),'artifacts':len(artifacts),'changedFiles':len(changed),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
