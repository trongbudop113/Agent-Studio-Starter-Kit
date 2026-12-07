from pathlib import Path
import json,hashlib,datetime,subprocess
root=Path.cwd();out=Path('phase8/results');priorPath=Path('phase6/agent-role-ui/results/checkpoint.json')
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
prior=json.loads(priorPath.read_text())
allowed={'DECISIONS.md','docs/15-DEVELOPMENT-ROADMAP.md','backlog/EPICS.md','backlog/SPRINT-PLAN.md','backlog/USER-STORIES.md','backlog/POST-PHASE-EXTENSIONS.md','README.md','CHANGELOG.md','phase6/STATUS.md','phase6/COMPLETION-GATES.md'}
changed={f for f,h in prior['sourceHashes'].items() if sha(f)!=h};assert changed==allowed,('unexpected-source-changes',changed^allowed)
for f,h in prior['artifactHashes'].items():assert sha(f)==h,('historical-artifact',f)
assert sha(prior['previousCheckpoint'])==prior['previousCheckpointSha256']
for f,h in prior['sourceHashes'].items():
 if f.startswith(('apps/','packages/','scripts/','tests/')):assert sha(f)==h,('product-or-tests',f)
req={f:sha(f) for f in prior['requirementsHashes']};changedReq={f for f,h in req.items() if prior['requirementsHashes'][f]!=h}
assert changedReq=={'DECISIONS.md','docs/15-DEVELOPMENT-ROADMAP.md','backlog/EPICS.md','backlog/SPRINT-PLAN.md','backlog/USER-STORIES.md'}
decisions=Path('DECISIONS.md').read_text();prefix=decisions.split('\n\n## ADR-017')[0];assert hashlib.sha256(prefix.encode()).hexdigest()==prior['requirementsHashes']['DECISIONS.md'],'ADR001-016 changed'
qaPath=out/'qa-final/source-hashes.json';qa=json.loads(qaPath.read_text())
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa.get(group,{}).items():assert sha(f)==h,('qa-binding',f)
assert 'SCOPED PASS' in Path('phase8/QA-REPORT.md').read_text()
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-6-development-studio'
files=set(prior['sourceHashes'])|{str(p) for p in Path('phase8').rglob('*.md')};source={f:sha(f) for f in sorted(files)}
changedFiles=[f for f,h in source.items() if prior['sourceHashes'].get(f)!=h];(out/'changed-files.txt').write_text('\n'.join(changedFiles)+'\n')
verification={'status':'PASS','documentsOnly':True,'runtimeTestsExecuted':False,'productAndTestSourcesUnchanged':True,'historicalArtifactsVerified':len(prior['artifactHashes']),'priorRequirementsCount':len(req),'authorizedRequirementChanges':[{'path':f,'beforeSha256':prior['requirementsHashes'][f],'afterSha256':req[f]} for f in sorted(changedReq)],'adr001To016Unchanged':True,'nativeEnabled':False,'mergeEnabled':False}
(out/'verification.json').write_text(json.dumps(verification,ensure_ascii=False,indent=2)+'\n')
artifacts={str(p):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and '__pycache__' not in p.parts and p.name!='planning-checkpoint.json' and p.suffix in ['.json','.py','.txt','.log']}
checkpoint={'schemaVersion':1,'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','phase':8,'status':'PLANNED_IMPLEMENTATION_NOT_STARTED','milestone':'Owner-approved Phase8 roadmap allocation only','branch':branch,'gitHead':None,'previousCheckpoint':str(priorPath),'previousCheckpointSha256':sha(priorPath),'authorization':{'decision':'ADR-017','date':'2026-12-02','ownerInstruction':'đưa vào phase 8 luôn','scope':'Roadmap allocation only; no phase activation'},'previousRequirementsHashes':prior['requirementsHashes'],'requirementsHashes':req,'authorizedRequirementChanges':verification['authorizedRequirementChanges'],'plannedPhase8DocumentHashes':{f:sha(f) for f in ['phase8/PLAN.md','backlog/POST-PHASE-EXTENSIONS.md']},'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changedFiles,'artifactHashes':artifacts,'verification':verification,'independentQAReport':'phase8/QA-REPORT.md','scope':'PLANNING ONLY; EXT01 skills/evaluation/level, EXT03 solo role/agent, EXT02 office dashboard assigned to Phase8 afterPhase7; implementation and detailed design not approved as complete; Phase6 continues, native/merge off; historical implementation checkpoints unchanged'}
p=out/'planning-checkpoint.json';p.write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
for group in ['requirementsHashes','sourceHashes','artifactHashes']:
 for f,h in checkpoint[group].items():assert sha(f)==h,(group,f)
assert sha(priorPath)==checkpoint['previousCheckpointSha256']
print(json.dumps({'status':'PASS','requirements':len(req),'authorizedRequirementChanges':sorted(changedReq),'sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':changedFiles},ensure_ascii=False,indent=2))
