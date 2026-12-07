from pathlib import Path
import json,hashlib,subprocess,datetime
root=Path.cwd();out=Path('phase7/results');previous=Path('phase6/completion/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
prior=json.loads(previous.read_text());assert prior['status']=='COMPLETE'
assert sha(previous)=='afb8bba4596fd140b325a542cbb218c012c71f48b8b71c2b03e0d174275c66f0'
for f,h in prior['artifactHashes'].items():assert sha(f)==h,('parent-artifact',f)
requirements={f:sha(f) for f in prior['requirementsHashes']};changedRequirements=[f for f,h in requirements.items() if h!=prior['requirementsHashes'][f]]
assert changedRequirements==['DECISIONS.md'];assert '## ADR-018' in Path('DECISIONS.md').read_text()
qa=json.loads((out/'qa-final/source-hashes.json').read_text())
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa[group].items():assert sha(f)==h,(group,f)
assert 'INITIAL READINESS PASS' in Path('phase7/QA-REPORT.md').read_text()
developer=json.loads((out/'developer-preflight-final.json').read_text());independent=json.loads((out/'qa-preflight-final.json').read_text())
for report in [developer,independent]:
 assert report['auditStatus']=='PASS' and report['releaseStatus']=='BLOCKED' and report['expectedExitCode']==2
 assert report['inheritedEvidence']=={'tests':784,'electronChecks':148}
 assert report['verifiedArtifacts']==527 and report['verifiedRuntimeSources']==346
 assert len(report['sourceDeclarations'])==10 and all(report['sourceDeclarations'].values())
 assert report['gitignore']['passed'] and not report['gitignore']['profileContentsRead']
 assert not report['nativeEnabled'] and not report['mergeEnabled'] and not report['releaseReady']
 assert report['phase6CheckpointSha256']==sha(previous)
 assert len(report['requirementChanges'])==1 and report['requirementChanges'][0]['path']=='DECISIONS.md'
files=set(prior['sourceHashes'])
files.update(str(p) for p in Path('phase7').rglob('*.md'))
files.add('scripts/phase7-preflight.mjs')
source={f:sha(f) for f in sorted(files)};changed=[f for f,h in source.items() if prior['sourceHashes'].get(f)!=h]
(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-7-security-release'
artifacts={str(p):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and p.name!='checkpoint.json' and p.suffix in ['.json','.log','.txt','.py']}
checkpoint={'schemaVersion':1,'phase':7,'status':'IN_PROGRESS','milestone':'Initial release readiness audit and profile-ignore hardening complete','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':branch,'gitHead':None,'previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':requirements,'authorizedRequirementChanges':{'DECISIONS.md':{'before':prior['requirementsHashes']['DECISIONS.md'],'after':requirements['DECISIONS.md'],'authorization':'Owner requested Phase6 completion then Phase7; ADR018 records conditional activation after closing PASS'}},'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase7/QA-REPORT.md','verification':{'developerPreflight':'PASS','independentPreflight':'PASS','expectedExitCode':2,'parentArtifactsVerified':527,'runtimeSourcesUnchanged':346,'inheritedNodeTests':784,'inheritedElectronChecks':148,'newPhase7NodeElectronSuiteRerun':False,'auditIsStaticNotOSProof':True},'releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'phase8Activated':False}
(out/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in checkpoint[group].items():assert sha(f)==h,(group,f)
print(json.dumps({'status':'PASS','phase7Status':checkpoint['status'],'releaseStatus':'BLOCKED','sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':changed,'checkpointSha256':sha(out/'checkpoint.json')},ensure_ascii=False,indent=2))
