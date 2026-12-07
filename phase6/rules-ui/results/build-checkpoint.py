from pathlib import Path
import json,hashlib,datetime,re,os,subprocess,difflib
root=Path.cwd();out=Path('phase6/rules-ui/results');previous=Path('phase6/accounts-ui/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,value):Path(p).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
prior=json.loads(previous.read_text());assert prior['verification']['requirementsUnchanged']
rep=json.loads((out/'qa-isolated/reproduction.json').read_text());assert rep['status']=='PASS'
for f,h in prior['requirementsHashes'].items():assert sha(f)==h,('requirements',f)
for f,h in prior['artifactHashes'].items():assert sha(f)==h,('historical-artifact',f)
implementationPath=Path('phase6/agent-role-ui/results/checkpoint.json');implementation=json.loads(implementationPath.read_text())
planningPath=Path('phase8/results/planning-checkpoint.json');planning=json.loads(planningPath.read_text())
assert sha(planningPath)==prior['previousCheckpointSha256'] and str(planningPath)==prior['previousCheckpoint']
assert sha(implementationPath)==prior['previousImplementationCheckpointSha256']
for chain in [planning,implementation]:
 for f,h in chain['artifactHashes'].items():assert sha(f)==h,('historical-chain-artifact',f)
for f in ['packages/database/src/rules.ts','packages/rule-engine/src/index.ts','packages/database/src/registry.ts','packages/account-manager/src/index.ts','scripts/check.mjs','packages/studio/native/git-object-reader.c']:
 assert sha(f)==prior['sourceHashes'][f],('unchanged-core-harness-helper',f)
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
directory=out/'developer';summary=json.loads((directory/'summary.json').read_text());assert summary['status']=='PASS' and len(summary['records'])==4 and all(v['exitCode']==0 for v in summary['records'])
for label,path in [('developer',out/'developer/tests.log'),('independent',out/'qa-isolated/check/tests.log')]:
 tap=path.read_text();counts={k:int(re.search(r'^# '+k+r' (\d+)$',tap,re.M)[1]) for k in ['tests','pass','fail','cancelled','skipped']};assert counts=={'tests':754,'pass':754,'fail':0,'cancelled':0,'skipped':0};checks[label]={'path':str(path),**counts}
developerSummary=summary
independentSummary=json.loads((out/'qa-isolated/check/summary.json').read_text());assert independentSummary['status']=='PASS' and len(independentSummary['records'])==4 and all(v['exitCode']==0 for v in independentSummary['records'])
for records in [developerSummary['records'],independentSummary['records']]:
 assert [r['timeoutMs'] for r in records]==[60000,60000,60000,90000]
 assert all(r['errorCode'] is None and r['signal'] is None for r in records)
checks['harness']={'testConcurrency':4,'testCommandTimeoutMs':90000,'buildCommandTimeoutMs':60000,'productionTimeoutsUnchanged':True,'historicalGitDiffParallelFailureRootCauseConfirmed':False}
for label,relative,count in [('developerDesktop', 'developer-desktop-regression', 10), ('independentDesktop', 'qa-isolated/runtime-baseline', 10), ('developerProjects', 'developer-projects-regression', 5), ('independentProjects', 'qa-isolated/runtime-projects', 5), ('developerTasks', 'developer-tasks-regression', 6), ('independentTasks', 'qa-isolated/runtime-tasks', 6), ('developerGit', 'developer-git-regression', 5), ('independentGit', 'qa-isolated/runtime-git', 5), ('developerReader', 'developer-git-reader-regression', 6), ('independentReader', 'qa-isolated/runtime-git-reader', 6), ('developerPackedLinked', 'developer-git-packed-regression', 7), ('independentPackedLinked', 'qa-isolated/runtime-git-packed', 7), ('developerDiff', 'developer-git-diff-regression', 7), ('independentDiff', 'qa-isolated/runtime-git-diff', 7), ('developerRegistration', 'developer-project-registration-regression', 8), ('independentRegistration', 'qa-isolated/runtime-project-registration', 8), ('developerTaskCreation', 'developer-task-creation-regression', 8), ('independentTaskCreation', 'qa-isolated/runtime-task-creation', 8), ('developerEvidence', 'developer-evidence-regression', 7), ('independentEvidence', 'qa-isolated/runtime-evidence', 7), ('developerOperator', 'developer-operator-regression', 8), ('independentOperator', 'qa-isolated/runtime-operator', 8), ('developerReview', 'developer-review-control-regression', 8), ('independentReview', 'qa-isolated/runtime-review-control', 8), ('developerWorktree', 'developer-worktree-registration-regression', 8), ('independentWorktree', 'qa-isolated/runtime-worktree-registration', 8), ('developerRegistry', 'developer-agent-role-regression', 13), ('independentRegistry', 'qa-isolated/runtime-agent-role', 13), ('developerAccounts', 'developer-accounts-regression', 8), ('independentAccounts', 'qa-isolated/runtime-accounts', 8), ('developerRules','developer-runtime-initial',8), ('independentRules','qa-isolated/runtime-rules',8)]:
 path=out/relative/'summary.json';summary=json.loads(path.read_text());assert summary['status']=='PASS' and len(summary['checks'])==count and summary['electron']=='45.5.0';checks[label]={'path':str(path),'status':'PASS','checks':count,'electron':summary['electron'],'node':summary['node']}
assert 'SCOPED PASS' in Path('phase6/rules-ui/QA-REPORT.md').read_text().replace('_',' ')
assert rep['sourceUnchangedAfterRun'] and rep['dependenciesUnchangedAfterRun']
assert rep['verificationMethod']=={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSeconds':90,'productionCapsChanged':False,'explicitCCompiles':1,'probeBeforeFullSuite':False}
manifest=json.loads((out/'qa-isolated/helper-after-check.manifest.json').read_text());assert manifest['sourceSha256']==sha('packages/studio/native/git-object-reader.c')
assert manifest['binarySha256']==rep['helperBuilds']['afterDefaultCheck']['binarySha256']==sha(Path(manifest['binary']))
checks['independentHelperBuild']={'manifest':str(out/'qa-isolated/helper-after-check.manifest.json'),'sourceSha256':manifest['sourceSha256'],'binarySha256':manifest['binarySha256']}
for label in ['unclassifiable','archive']:
 log=out/('qa-'+label+'-before-fix.log');assert 'AssertionError [ERR_ASSERTION]' in log.read_text()
 expected='Missing expected exception' if label=='unclassifiable' else 'Expected values to be strictly equal'
 assert expected in log.read_text()
 checks['retainedBusinessFailure-'+label]={'path':str(log),'mechanism':'unknown scope or mandatory archive omitted required rule before metadata preflight fix','fixed':True}
fixtureLog=out/'developer-focused-initial.log';assert '# fail 1' in fixtureLog.read_text()
checks['retainedFixtureFailure']={'path':str(fixtureLog),'scope':'Wrong immutable-update trigger name in fixture, corrected; no production bug inferred'}
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-6-development-studio'
verification={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceCopyFilesVerified':len(rep['sourceHashes']),'dependencyTreesVerified':len(rep['dependencies']),'dependencyFilesVerified':regular,'dependencySymlinksVerified':links,'dependencyProvenance':rep['dependencyProvenance'],'coldNpmCiVerified':False,'requirementsUnchanged':True,'requirementsBaselineAuthorization':'ADR-017 via Phase8 planning checkpoint; Phase8 not activated','historicalImplementationArtifactsVerified':len(implementation['artifactHashes']),'historicalPredecessorArtifactsVerified':len(prior['artifactHashes']),'checks':checks,'nativeEnabled':False,'mergeEnabled':False}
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
checkpoint={'schemaVersion':1,'recordedAt':verification['recordedAt'],'timezone':'Asia/Ho_Chi_Minh','phase':6,'milestone':'Read-only scoped Rules versions, current parent-context preview and immutable historical child execution pins','branch':branch,'gitHead':None,'gitHeadReason':'Repository unborn; no commit performed','previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'historicalAgentRoleCheckpoint':str(implementationPath),'historicalAgentRoleCheckpointSha256':sha(implementationPath),'planningCheckpoint':str(planningPath),'planningCheckpointSha256':sha(planningPath),'requirementsHashes':prior['requirementsHashes'],'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'sourceDiffFormat':'Changed current snapshots as additions; unborn repository, not incremental predecessor diff','artifactHashes':artifacts,'verification':verification,'independentQAReport':'phase6/rules-ui/QA-REPORT.md','scope':'SCOPED PASS readonly Rules catalog/history/hash detail, current owner/root parent-context preview and separate immutable historical child pin; strict scoped SQL/DTO/current grant and renderer generation fences; unknown-scope/mandatory-archive omissions fixed with evidence retained; no lifecycle/context/admission/provider/file mutation, native/merge or whole Phase6 qualification'}
write(out/'checkpoint.json',checkpoint)
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in checkpoint[group].items():assert sha(f)==h,(group,f)
assert sha(previous)==checkpoint['previousCheckpointSha256']
print(json.dumps({'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':changed,'checks':checks},ensure_ascii=False,indent=2))
