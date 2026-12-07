from pathlib import Path
import json,hashlib,datetime,subprocess
out=Path('phase7/closing/results');previous=Path('phase7/managed-install/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert sha(previous)=='642044f0a05da79484b535b069a739805d431435a9f8ae9bc505df3da05968e1';prior=json.loads(previous.read_text())
for f,h in prior['artifactHashes'].items():assert sha(f)==h,('parentArtifact',f)
code={f:h for f,h in prior['sourceHashes'].items() if f.startswith(('apps/','packages/','scripts/','tests/'))}
for f,h in code.items():assert sha(f)==h,('closingCodeDrift',f)
requirements={f:sha(f) for f in prior['requirementsHashes']};delta=[f for f,h in requirements.items() if h!=prior['requirementsHashes'][f]];assert set(delta)=={'DECISIONS.md','docs/15-DEVELOPMENT-ROADMAP.md'}
for f,marker in [('DECISIONS.md','\n## ADR-019'),('docs/15-DEVELOPMENT-ROADMAP.md','\n## Kích hoạt ngày 2026-12-05')]:
 text=Path(f).read_text();assert hashlib.sha256(text[:text.index(marker)].encode()).hexdigest()==prior['requirementsHashes'][f],f
qa=json.loads((out/'qa-verification.json').read_text());assert qa['status']=='PASS'
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa.get(group,{}).items():assert sha(f)==h,(group,f)
assert 'COMPLETE_LOCAL_VERIFIED' in Path('phase7/closing/QA-REPORT.md').read_text()
files=set(prior['sourceHashes']);files.update(str(p) for p in Path('phase7/closing').glob('*.md'));sources={f:sha(f) for f in sorted(files)}
changed=[f for f,h in sources.items() if prior['sourceHashes'].get(f)!=h];(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
artifacts={str(p):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and p.name not in ['checkpoint.json','verification.json'] and p.suffix in ['.json','.py','.txt','.log']}
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-7-security-release'
j={'schemaVersion':1,'phase':7,'status':'COMPLETE_LOCAL_VERIFIED','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':branch,'gitHead':None,'ownerAuthorization':'ADR019 exact owner scope closure 2026-12-05','previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':requirements,'authorizedRequirementChanges':delta,'sourceHashes':sources,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase7/closing/QA-REPORT.md','verification':{'parentArtifactsVerified':len(prior['artifactHashes']),'sourceCodeFilesUnchanged':len(code),'runtimeSuiteRerun':False,'inheritedDeveloperNodeTests':801,'inheritedIndependentNodeTestsAfterRetest':801,'inheritedElectronAssertions':148,'originalFailuresPreserved':True},'releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'deferredBeforeRelease':['DeveloperID/notarization/staple/Gatekeeper','publisher provenance and production release approval'],'deferredBeforeEnablement':['native/provider/OS/credential/production-supervisor qualifications'],'phase8Authorization':'APPROVED_ADR019'}
(out/'checkpoint.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in j[group].items():assert sha(f)==h,(group,f)
r={'status':'PASS','phase7Status':j['status'],'releaseStatus':'BLOCKED','sourceFiles':len(sources),'artifacts':len(artifacts),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
