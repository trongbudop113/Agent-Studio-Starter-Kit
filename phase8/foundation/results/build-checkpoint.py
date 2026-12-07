from pathlib import Path
import json,hashlib,datetime,subprocess,os
out=Path('phase8/foundation/results');previous=Path('phase7/closing/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
assert sha(previous)=='e5a32c793246140326386189c64b05b21dd79beb04f18f483002c5f09f734ede';prior=read(previous);assert prior['status']=='COMPLETE_LOCAL_VERIFIED'
for group in ['artifactHashes','requirementsHashes']:
 for f,h in prior[group].items():assert sha(f)==h,(group,f)
qa=read(out/'qa-final/source-hashes.json')
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa[group].items():assert sha(f)==h,(group,f)
assert 'SKILL FOUNDATION PASS' in Path('phase8/foundation/QA-REPORT.md').read_text()
for directory in [out/'developer',out/'qa-isolated/check']:
 assert read(directory/'summary.json')['status']=='PASS'
 tap=(directory/'tests.log').read_text();assert '# tests 815' in tap and '# fail 0' in tap and '# skipped 0' in tap
reproduction=read(out/'qa-isolated/reproduction.json');assert reproduction['status']=='PASS' and reproduction['sourceUnchangedAfterRun'] and reproduction['dependenciesUnchangedAfterRun']
for f,h in reproduction['sourceHashes'].items():assert sha(f)==h,('isolatedSource',f)
provenance=read(out/'qa-runtime-provenance.json');assert provenance['status']=='PASS' and provenance['existingCodeDelta']==['packages/agent-core/package.json'] and provenance['agentCorePackageMinusNewSkillsExportExactPriorBytes'] and provenance['legacyIndexDesktopSourceUnchanged'] and not provenance['electronSuiteRerun']
old=read('packages/agent-core/package.json');del old['exports']['./skills'];assert hashlib.sha256((json.dumps(old,indent=2)+'\n').encode()).hexdigest()==prior['sourceHashes']['packages/agent-core/package.json']
assert '# tests 8' in (out/'qa-fixed-final.log').read_text() and '# fail 0' in (out/'qa-fixed-final.log').read_text()
assert 'not ok' in (out/'qa-initial.log').read_text() or 'fail 1' in (out/'qa-initial.log').read_text()
files=set(prior['sourceHashes']);files.update(['packages/agent-core/src/skills.ts','tests/skill-foundation.test.ts','tests/qa-skill-foundation.test.ts','phase8/STATUS.md']);files.update(str(p) for p in Path('phase8/foundation').glob('*.md'));source={f:sha(f) for f in sorted(files)};changed=[f for f,h in source.items() if prior['sourceHashes'].get(f)!=h];(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
artifacts={}
for at,dirs,names in os.walk(out):
 dirs[:]=sorted(d for d in dirs if d not in ['__pycache__','node_modules','private-profile','empty-state','home'])
 for name in sorted(names):
  p=Path(at)/name
  if p.is_file() and not p.is_symlink() and name not in ['checkpoint.json','verification.json'] and p.suffix in ['.json','.log','.txt','.py','.md']:artifacts[str(p)]=sha(p)
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-8-agent-capabilities'
j={'schemaVersion':1,'phase':8,'status':'IN_PROGRESS','milestone':'8.1A instruction-only skill data foundation','milestoneStatus':'SCOPED_COMPLETE','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':branch,'gitHead':None,'ownerAuthorization':'ADR019 Phase8 activation after explicit Phase7localclosure','previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':prior['requirementsHashes'],'requirementsChanged':[],'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'artifactHashes':artifacts,'independentQAReport':'phase8/foundation/QA-REPORT.md','verification':{'developerNodeTests':815,'independentNodeTests':815,'independentDefaultFirstAttempt':'PASS','developerFocusedCases':6,'independentFocusedCases':8,'focusedCasesIncludedInFullSuite':True,'sourceFilesCopied':reproduction['copiedSourceFiles'],'dependencyTreesCopied':len(reproduction['dependencies']),'initialProxyFailurePreserved':True,'existingRuntimeCodeFilesVerified':364,'runtimePackageChange':'onlynew./skills subpath','electronSuiteRerun':False,'inheritedElectronAssertions':148,'newDependencies':False,'journalSchemaChanged':False,'skillPersistenceQualified':False,'executionAdmissionIntegrated':False,'trainingLevelImplemented':False,'skillInstallationOrExecutionImplemented':False,'instructionOnly':True,'testCapsChanged':False},'phase7Status':'COMPLETE_LOCAL_VERIFIED','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'phase8Remaining':['persistence/host approval and durable run pinning with schema compatibility','evaluation/evidence/level policy','solo-role workflow','office dashboard','integration/E2E and owner review']}
(out/'checkpoint.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in j[group].items():assert sha(f)==h,(group,f)
r={'status':'PASS','phase8Status':'IN_PROGRESS','milestoneStatus':'SCOPED_COMPLETE','releaseStatus':'BLOCKED','sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':len(changed),'checkpointSha256':sha(out/'checkpoint.json')};(out/'verification.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
