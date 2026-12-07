from pathlib import Path
import json,hashlib,datetime,re,os,subprocess,difflib
root=Path.cwd();out=Path('phase6/completion/results');previous=Path('phase6/rule-lifecycle-ui/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,value):Path(p).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
prior=json.loads(previous.read_text());assert prior['verification']['requirementsUnchanged']
rep=json.loads((out/'qa-isolated-final/reproduction.json').read_text());assert rep['status']=='PASS'
for f,h in prior['requirementsHashes'].items():assert sha(f)==h,('requirements',f)
for f,h in prior['artifactHashes'].items():assert sha(f)==h,('historical-artifact',f)
implementationPath=Path('phase6/agent-role-ui/results/checkpoint.json');implementation=json.loads(implementationPath.read_text())
planningPath=Path('phase8/results/planning-checkpoint.json');planning=json.loads(planningPath.read_text())
assert sha(planningPath)==prior['planningCheckpointSha256']
accountsPath=Path(prior['previousCheckpoint']);accounts=json.loads(accountsPath.read_text());assert sha(accountsPath)==prior['previousCheckpointSha256']
for f,h in accounts['artifactHashes'].items():assert sha(f)==h,('historical-readonly-artifact',f)
accountsBaselinePath=Path(accounts['previousCheckpoint']);accountsBaseline=json.loads(accountsBaselinePath.read_text());assert sha(accountsBaselinePath)==accounts['previousCheckpointSha256']
for f,h in accountsBaseline['artifactHashes'].items():assert sha(f)==h,('historical-accounts-artifact',f)
assert sha(implementationPath)==prior['historicalAgentRoleCheckpointSha256']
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
for label,path in [('developer',out/'developer/tests.log'),('independent',out/'qa-isolated-final/check/tests.log')]:
 tap=path.read_text();counts={k:int(re.search(r'^# '+k+r' (\d+)$',tap,re.M)[1]) for k in ['tests','pass','fail','cancelled','skipped']};assert counts=={'tests':784,'pass':784,'fail':0,'cancelled':0,'skipped':0};checks[label]={'path':str(path),**counts}
developerSummary=summary
independentSummary=json.loads((out/'qa-isolated-final/check/summary.json').read_text());assert independentSummary['status']=='PASS' and len(independentSummary['records'])==4 and all(v['exitCode']==0 for v in independentSummary['records'])
for records in [developerSummary['records'],independentSummary['records']]:
 assert [r['timeoutMs'] for r in records]==[60000,60000,60000,90000]
 assert all(r['errorCode'] is None and r['signal'] is None for r in records)
checks['harness']={'testConcurrency':4,'testCommandTimeoutMs':90000,'buildCommandTimeoutMs':60000,'productionTimeoutsUnchanged':True,'historicalGitDiffParallelFailureRootCauseConfirmed':False}
for label,relative,count in [('developerDesktop', 'developer-desktop-label-final-regression', 10), ('independentDesktop', 'qa-isolated-final/runtime-baseline', 10), ('developerProjects', 'developer-projects-label-final-regression', 5), ('independentProjects', 'qa-isolated-final/runtime-projects', 5), ('developerTasks', 'developer-tasks-label-final-regression', 6), ('independentTasks', 'qa-isolated-final/runtime-tasks', 6), ('developerGit', 'developer-git-label-final-regression', 5), ('independentGit', 'qa-isolated-final/runtime-git', 5), ('developerReader', 'developer-git-reader-label-final-regression', 6), ('independentReader', 'qa-isolated-final/runtime-git-reader', 6), ('developerPackedLinked', 'developer-git-packed-label-final-regression', 7), ('independentPackedLinked', 'qa-isolated-final/runtime-git-packed', 7), ('developerDiff', 'developer-git-diff-label-final-regression', 7), ('independentDiff', 'qa-isolated-final/runtime-git-diff', 7), ('developerRegistration', 'developer-project-registration-label-final-regression', 8), ('independentRegistration', 'qa-isolated-final/runtime-project-registration', 8), ('developerTaskCreation', 'developer-task-creation-label-final-regression', 8), ('independentTaskCreation', 'qa-isolated-final/runtime-task-creation', 8), ('developerEvidence', 'developer-evidence-label-final-regression', 7), ('independentEvidence', 'qa-isolated-final/runtime-evidence', 7), ('developerOperator', 'developer-operator-label-final-regression', 8), ('independentOperator', 'qa-isolated-final/runtime-operator', 8), ('developerReview', 'developer-review-control-label-final-regression', 8), ('independentReview', 'qa-isolated-final/runtime-review-control', 8), ('developerWorktree', 'developer-worktree-registration-label-final-regression', 8), ('independentWorktree', 'qa-isolated-final/runtime-worktree-registration', 8), ('developerRegistry', 'developer-agent-role-label-final-regression', 13), ('independentRegistry', 'qa-isolated-final/runtime-agent-role', 13), ('developerAccounts', 'developer-accounts-label-final-regression', 8), ('independentAccounts', 'qa-isolated-final/runtime-accounts', 8), ('developerRules','developer-rules-label-final-regression',8), ('independentRules','qa-isolated-final/runtime-rules',8), ('developerLifecycle','developer-rule-lifecycle-label-final-regression',11), ('independentLifecycle','qa-isolated-final/runtime-rule-lifecycle',11), ('developerCompletion','developer-runtime-label-final',15), ('independentCompletion','qa-isolated-final/runtime-completion',15)]:
 path=out/relative/'summary.json';summary=json.loads(path.read_text());assert summary['status']=='PASS' and len(summary['checks'])==count and summary['electron']=='45.5.0';checks[label]={'path':str(path),'status':'PASS','checks':count,'electron':summary['electron'],'node':summary['node']}
assert 'E07 CLOSING PASS' in Path('phase6/completion/QA-REPORT.md').read_text().replace('_',' ')
assert rep['sourceUnchangedAfterRun'] and rep['dependenciesUnchangedAfterRun']
assert rep['verificationMethod']=={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSeconds':90,'productionCapsChanged':False,'explicitCCompiles':1,'probeBeforeFullSuite':False}
manifest=json.loads((out/'qa-isolated-final/helper-after-check.manifest.json').read_text());assert manifest['sourceSha256']==sha('packages/studio/native/git-object-reader.c')
assert manifest['binarySha256']==rep['helperBuilds']['afterDefaultCheck']['binarySha256']==sha(Path(manifest['binary']))
checks['independentHelperBuild']={'manifest':str(out/'qa-isolated-final/helper-after-check.manifest.json'),'sourceSha256':manifest['sourceSha256'],'binarySha256':manifest['binarySha256']}
fixture=json.loads((out/'developer-runtime-initial/summary.json').read_text());assert fixture['status']=='FAIL' and len(fixture['checks'])==7
checks['retainedFixtureFailure']={'path':str(out/'developer-runtime-initial/summary.json'),'scope':'Loading helper waited for its own held response; corrected before15casePASS, production unchanged'}
assert 'TS2339' in (out/'developer-typecheck-initial.log').read_text()
assert (out/'i18n-conversion-before-fix.txt').exists() and (out/'i18n-conversion-correction.json').exists()
checks['retainedSourceCorrection']={'path':str(out/'i18n-conversion-correction.json'),'scope':'Wrong TS transform signature erased expressions, caught by source inspection; hash-verified restore and all desktop regressions passed'}
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-6-development-studio'
verification={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceCopyFilesVerified':len(rep['sourceHashes']),'dependencyTreesVerified':len(rep['dependencies']),'dependencyFilesVerified':regular,'dependencySymlinksVerified':links,'dependencyProvenance':rep['dependencyProvenance'],'coldNpmCiVerified':False,'requirementsUnchanged':True,'requirementsBaselineAuthorization':'ADR-017 via Phase8 planning checkpoint; Phase8 not activated','historicalImplementationArtifactsVerified':len(implementation['artifactHashes']),'historicalPredecessorArtifactsVerified':len(prior['artifactHashes']),'historicalReadOnlyArtifactsVerified':len(accounts['artifactHashes']),'historicalAccountsArtifactsVerified':len(accountsBaseline['artifactHashes']),'historicalPlanningArtifactsVerified':len(planning['artifactHashes']),'checks':checks,'nativeEnabled':False,'mergeEnabled':False}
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
artifacts={str(p):sha(p) for p in sorted(Path('phase6/completion').rglob('*')) if p.is_file() and not any(v in p.parts for v in ['private-profile','empty-state','__pycache__']) and p.name!='checkpoint.json' and p.suffix in ['.json','.log','.png','.py','.mjs','.txt','.diff']}
checkpoint={'schemaVersion':1,'recordedAt':verification['recordedAt'],'timezone':'Asia/Ho_Chi_Minh','phase':6,'milestone':'E07 Development Studio completion under ADR016 native/merge-disabled scope','status':'COMPLETE','branch':branch,'gitHead':None,'gitHeadReason':'Repository unborn; no commit performed','previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'historicalAgentRoleCheckpoint':str(implementationPath),'historicalAgentRoleCheckpointSha256':sha(implementationPath),'planningCheckpoint':str(planningPath),'planningCheckpointSha256':sha(planningPath),'requirementsHashes':prior['requirementsHashes'],'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'sourceDiffFormat':'Changed current snapshots as additions; unborn repository, not incremental predecessor diff','artifactHashes':artifacts,'verification':verification,'independentQAReport':'phase6/completion/QA-REPORT.md','scope':'E07 UI completion: ten destinations, recorded dashboard/logs/settings, VI/EN labels/system states, visual node/edge workflow validation and controlled schema22 publication with immutable receipts/run pins, recovery dialog with honest unknowns/default-disabled confirmation. Native/live account/OS/credential/owner/supervisor/Git/release enablement carry gates remain under ADR013-016; no merge/provider execution/release/Phase8 qualification.'}
write(out/'checkpoint.json',checkpoint)
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in checkpoint[group].items():assert sha(f)==h,(group,f)
assert sha(previous)==checkpoint['previousCheckpointSha256']
print(json.dumps({'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':changed,'checks':checks},ensure_ascii=False,indent=2))
