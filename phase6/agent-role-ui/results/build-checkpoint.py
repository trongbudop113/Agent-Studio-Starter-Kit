from pathlib import Path
import json,hashlib,datetime,re,os,subprocess,difflib
root=Path.cwd();out=Path('phase6/agent-role-ui/results');previous=Path('phase6/worktree-registration-ui/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,value):Path(p).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
prior=json.loads(previous.read_text());rep=json.loads((out/'qa-isolated-final/reproduction.json').read_text());assert rep['status']=='PASS'
for f,h in prior['requirementsHashes'].items():assert sha(f)==h,('requirements',f)
for f,h in prior['artifactHashes'].items():assert sha(f)==h,('historical-artifact',f)
assert sha(prior['previousCheckpoint'])==prior['previousCheckpointSha256']
assert sha('packages/studio/native/git-object-reader.c')==prior['sourceHashes']['packages/studio/native/git-object-reader.c']
assert sha('scripts/check.mjs')!=prior['sourceHashes']['scripts/check.mjs']
assert "id==='tests'?90000:60000" in Path('scripts/check.mjs').read_text()
qa=json.loads((out/'qa-final/source-hashes.json').read_text())
for group in ['sourceFiles','evidenceFiles']:
 for f,h in qa[group].items():assert sha(f)==h,(group,f)
for f,h in rep['sourceHashes'].items():assert sha(f)==sha(Path(rep['workspace'])/f)==h,('source',f)
regular=links=0
for name,data in rep['dependencies'].items():
 for base in [root/name,Path(rep['workspace'])/name]:
  tree={}
  for at,dirs,files in os.walk(base):
   for name2 in sorted(dirs+files):
    p=Path(at)/name2;relative=str(p.relative_to(base))
    if p.is_symlink():assert p.resolve().is_relative_to(base.resolve());tree[relative]={'link':os.readlink(p)}
    elif p.is_file():tree[relative]={'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
  assert tree==data['files'],('dependency',name)
 regular+=sum('sha256' in value for value in data['files'].values());links+=sum('link' in value for value in data['files'].values())
checks={}
directory=out/'developer-final';developerSummary=json.loads((directory/'summary.json').read_text());assert developerSummary['status']=='PASS' and len(developerSummary['records'])==4 and all(v['exitCode']==0 for v in developerSummary['records'])
for label,path in [('developer',out/'developer-final/tests.log'),('independent',out/'qa-isolated-final/check/tests.log')]:
 tap=path.read_text();counts={k:int(re.search(r'^# '+k+r' (\d+)$',tap,re.M)[1]) for k in ['tests','pass','fail','cancelled','skipped']};assert counts=={'tests':722,'pass':722,'fail':0,'cancelled':0,'skipped':0};checks[label]={'path':str(path),**counts}
independentSummary=json.loads((out/'qa-isolated-final/check/summary.json').read_text());assert independentSummary['status']=='PASS' and len(independentSummary['records'])==4 and all(v['exitCode']==0 for v in independentSummary['records'])
checks['harness']={'testConcurrency':4,'testCommandTimeoutMs':90000,'buildCommandTimeoutMs':60000,'previousTestCommandTimeoutMs':60000,'testOnlyHarnessChange':True,'productionTimeoutsUnchanged':True,'historicalGitDiffParallelFailureRootCauseConfirmed':False}
for label,relative,count in [('developerDesktop', 'developer-desktop-regression', 10), ('independentDesktop', 'qa-isolated-final/runtime-baseline', 10), ('developerProjects', 'developer-projects-regression', 5), ('independentProjects', 'qa-isolated-final/runtime-projects', 5), ('developerTasks', 'developer-tasks-regression-retest', 6), ('independentTasks', 'qa-isolated-final/runtime-tasks', 6), ('developerGit', 'developer-git-regression', 5), ('independentGit', 'qa-isolated-final/runtime-git', 5), ('developerReader', 'developer-git-reader-regression', 6), ('independentReader', 'qa-isolated-final/runtime-git-reader', 6), ('developerPackedLinked', 'developer-git-packed-regression', 7), ('independentPackedLinked', 'qa-isolated-final/runtime-git-packed', 7), ('developerDiff', 'developer-git-diff-regression', 7), ('independentDiff', 'qa-isolated-final/runtime-git-diff', 7), ('developerRegistration', 'developer-project-registration-regression', 8), ('independentRegistration', 'qa-isolated-final/runtime-project-registration', 8), ('developerTaskCreation', 'developer-task-creation-regression', 8), ('independentTaskCreation', 'qa-isolated-final/runtime-task-creation', 8), ('developerEvidence', 'developer-evidence-regression', 7), ('independentEvidence', 'qa-isolated-final/runtime-evidence', 7), ('developerOperator', 'developer-operator-regression', 8), ('independentOperator', 'qa-isolated-final/runtime-operator', 8), ('developerReview', 'developer-review-control-regression', 8), ('independentReview', 'qa-isolated-final/runtime-review-control', 8), ('developerWorktree', 'developer-worktree-registration-regression', 8), ('independentWorktree', 'qa-isolated-final/runtime-worktree-registration', 8), ('developerRegistry', 'developer-runtime-final', 13), ('independentRegistry', 'qa-isolated-final/runtime-agent-role', 13)]:
 path=out/relative/'summary.json';summary=json.loads(path.read_text());assert summary['status']=='PASS' and len(summary['checks'])==count and summary['electron']=='45.5.0';checks[label]={'path':str(path),'status':'PASS','checks':count,'electron':summary['electron'],'node':summary['node']}
assert 'SCOPED PASS' in Path('phase6/agent-role-ui/QA-REPORT.md').read_text().replace('_',' ')
assert rep['sourceUnchangedAfterRun'] and rep['dependenciesUnchangedAfterRun']
assert rep['verificationMethod']=={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSeconds':90,'productionCapsChanged':False,'explicitCCompiles':1,'probeBeforeFullSuite':False}
manifest=json.loads((out/'qa-isolated-final/helper-after-check.manifest.json').read_text());assert manifest['sourceSha256']==sha('packages/studio/native/git-object-reader.c')
assert manifest['binarySha256']==rep['helperBuilds']['afterDefaultCheck']['binarySha256']==sha(Path(manifest['binary']))
checks['independentHelperBuild']={'manifest':str(out/'qa-isolated-final/helper-after-check.manifest.json'),'sourceSha256':manifest['sourceSha256'],'binarySha256':manifest['binarySha256']}
initialRep=json.loads((out/'qa-isolated/reproduction.json').read_text());assert initialRep['status']=='FAIL'
initialCheck=json.loads((out/'qa-isolated/check/summary.json').read_text());assert initialCheck['status']=='FAIL' and initialCheck['records'][-1]['durationMs']>=60000
initialTap=(out/'qa-isolated/check/tests.log').read_text();assert not re.search(r'^# tests ',initialTap,re.M) and not re.search(r'^not ok ',initialTap,re.M)
for f,h in initialRep['sourceHashes'].items():
 if f!='scripts/check.mjs':assert sha(f)==h,('unchanged-product-tests-since-60s-attempt',f)
assert len(initialRep['sourceHashes'])==len(rep['sourceHashes'])
assert developerSummary['records'][-1]['timeoutMs']==90000 and independentSummary['records'][-1]['timeoutMs']==90000
assert all(r['errorCode'] is None and r['signal'] is None for r in developerSummary['records']+independentSummary['records'])
checks['retainedInitialIndependentCheck']={'path':str(out/'qa-isolated/check/summary.json'),'status':'FAIL','testCapMs':60000,'partialPass':677,'finalCounts':False,'finalDefaultTestCapMs':90000,'productAndTestSourcesUnchanged':True,'runtimeCapMs':50000,'productionGitPerCallMs':500,'productionGitTotalMs':2000}
sparseLog=(out/'qa-sparse-before-fix.log').read_text();assert 'Missing expected exception' in sparseLog
sqlLog=(out/'developer-focused-initial.log').read_text();assert 'no such column: s.agent_id' in sqlLog
initialRuntime=json.loads((out/'developer-tasks-regression/summary.json').read_text());assert initialRuntime['status']=='BLOCKED' and '50s' in initialRuntime['reason']
checks['retainedInitialTaskRuntime']={'path':str(out/'developer-tasks-regression/summary.json'),'status':'BLOCKED','sameSourceSameCapRetestPath':str(out/'developer-tasks-regression-retest/summary.json'),'rootCauseVerified':False}
checks['retainedBusinessFailures']={'paths':[str(out/'qa-sparse-before-fix.log'),str(out/'developer-focused-initial.log')],'fixed':True,'scope':'Sparse detail transport accepted before dense array fix; guard SQL referenced missing workflow_steps column before JSON projection fix; current full suite verifies both.'}
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-6-development-studio'
verification={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceCopyFilesVerified':len(rep['sourceHashes']),'dependencyTreesVerified':len(rep['dependencies']),'dependencyFilesVerified':regular,'dependencySymlinksVerified':links,'dependencyProvenance':rep['dependencyProvenance'],'coldNpmCiVerified':False,'requirementsUnchanged':True,'historicalPredecessorArtifactsVerified':len(prior['artifactHashes']),'checks':checks,'nativeEnabled':False,'mergeEnabled':False}
write(out/'verification.json',verification)
files=set(prior['sourceHashes'])
for top in ['apps','packages','scripts','tests']:
 files.update(str(p) for p in Path(top).rglob('*') if p.is_file() and not any(v in p.parts for v in ['node_modules','dist','__pycache__']) and not p.name.endswith('.tsbuildinfo'))
for top in ['docs','prompts','rules','backlog','phase1','phase2','phase3','phase4','phase5','phase6']:files.update(str(p) for p in Path(top).rglob('*.md'))
files.update(p.name for p in root.iterdir() if p.is_file() and (p.suffix in ['.md','.json'] or p.name=='.gitignore'))
source={f:sha(f) for f in sorted(files) if Path(f).is_file()};changed=[f for f,h in source.items() if prior['sourceHashes'].get(f)!=h]
(out/'changed-files.txt').write_text('\n'.join(changed)+'\n')
with (out/'source.diff').open('w') as dest:
 for f in changed:dest.writelines(difflib.unified_diff([],Path(f).read_text().splitlines(keepends=True),fromfile='/dev/null',tofile='b/'+f))
artifacts={str(p):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and not any(v in p.parts for v in ['private-profile','empty-state','__pycache__']) and p.name!='checkpoint.json' and p.suffix in ['.json','.log','.png','.py','.mjs','.txt','.diff']}
checkpoint={'schemaVersion':1,'recordedAt':verification['recordedAt'],'timezone':'Asia/Ho_Chi_Minh','phase':6,'milestone':'Global Agent/Role metadata UI with separate authorization, atomic receipts and project-scoped detail refs','branch':branch,'gitHead':None,'gitHeadReason':'Repository unborn; no commit performed','previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':prior['requirementsHashes'],'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'sourceDiffFormat':'Changed current snapshots as additions; unborn repository, not incremental predecessor diff','artifactHashes':artifacts,'verification':verification,'independentQAReport':'phase6/agent-role-ui/QA-REPORT.md','scope':'SCOPED PASS global role/agent metadata CRUD with separate default-unavailable trusted main authorization, schema20 atomic receipts/revision and plan CAS, conservative all-project busy guards, bounded catalog and project-scoped recorded detail refs; sparse DTO/SQL failures retained and fixed; no auth/binding/provider/permission/worker/owner/content verification or native/merge/whole Phase6 enablement'}
write(out/'checkpoint.json',checkpoint)
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in checkpoint[group].items():assert sha(f)==h,(group,f)
assert sha(previous)==checkpoint['previousCheckpointSha256']
print(json.dumps({'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':changed,'checks':checks},ensure_ascii=False,indent=2))
