from pathlib import Path
import json,hashlib,datetime,re,os,subprocess,difflib
root=Path.cwd();out=Path('phase6/git-packed/results');previous=Path('phase6/git-reader/results/checkpoint.json')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,value):Path(p).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
prior=json.loads(previous.read_text());rep=json.loads((out/'qa-isolated/reproduction.json').read_text());assert rep['status']=='PASS'
for f,h in prior['requirementsHashes'].items():assert sha(f)==h,('requirements',f)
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
for label,directory in [('developer',out/'developer'),('independent',out/'qa-isolated/check')]:
 summary=json.loads((directory/'summary.json').read_text());assert summary['status']=='PASS' and len(summary['records'])==4 and all(v['exitCode']==0 for v in summary['records']);tap=(directory/'tests.log').read_text();counts={k:int(re.search(r'^# '+k+r' (\d+)$',tap,re.M)[1]) for k in ['tests','pass','fail','cancelled','skipped']};assert counts=={'tests':583,'pass':583,'fail':0,'cancelled':0,'skipped':0};checks[label]={'path':str(directory),**counts}
for label,path,count in [('developerDesktop',out/'developer-desktop-regression/summary.json',10),('developerProjects',out/'developer-project-regression/summary.json',5),('developerTasks',out/'developer-task-regression/summary.json',6),('developerGit',out/'developer-git-regression/summary.json',5),('developerReader',out/'developer-reader-regression/summary.json',6),('developerPackedLinked',out/'developer-runtime/summary.json',7),('independentDesktop',out/'qa-isolated/runtime-baseline/summary.json',10),('independentProjects',out/'qa-isolated/runtime-projects/summary.json',5),('independentTasks',out/'qa-isolated/runtime-tasks/summary.json',6),('independentGit',out/'qa-isolated/runtime-git/summary.json',5),('independentReader',out/'qa-isolated/runtime-git-reader/summary.json',6),('independentPackedLinked',out/'qa-isolated/runtime-git-packed/summary.json',7)]:
 summary=json.loads(path.read_text());assert summary['status']=='PASS' and len(summary['checks'])==count and summary['electron']=='45.5.0';checks[label]={'path':str(path),'status':'PASS','checks':count,'electron':summary['electron'],'node':summary['node']}
assert 'SCOPED PASS' in Path('phase6/git-packed/QA-REPORT.md').read_text()
branch=subprocess.check_output(['git','branch','--show-current'],text=True).strip();assert branch=='codex/phase-6-development-studio'
verification={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceCopyFilesVerified':len(rep['sourceHashes']),'dependencyTreesVerified':len(rep['dependencies']),'dependencyFilesVerified':regular,'dependencySymlinksVerified':links,'dependencyProvenance':rep['dependencyProvenance'],'coldNpmCiVerified':False,'requirementsUnchanged':True,'checks':checks,'nativeEnabled':False,'mergeEnabled':False}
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
artifacts={str(p):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and not any(v in p.parts for v in ['private-profile','empty-state','__pycache__']) and p.name!='checkpoint.json' and p.suffix in ['.json','.log','.png','.py','.txt','.diff']}
checkpoint={'schemaVersion':1,'recordedAt':verification['recordedAt'],'timezone':'Asia/Ho_Chi_Minh','phase':6,'milestone':'Bounded packed Git acquisition and nested registered linked-worktree relationship','branch':branch,'gitHead':None,'gitHeadReason':'Repository unborn; no commit performed','previousCheckpoint':str(previous),'previousCheckpointSha256':sha(previous),'requirementsHashes':prior['requirementsHashes'],'sourceHashes':source,'changedFilesSincePreviousCheckpoint':changed,'sourceDiffFormat':'Changed current snapshots as additions; unborn repository, not incremental predecessor diff','artifactHashes':artifacts,'verification':verification,'independentQAReport':'phase6/git-packed/QA-REPORT.md','scope':'SCOPED PASS bounded pack-v2/index-v2 and nested registered linked-worktree metadata; content/HEAD/workingtree/artifact/owner/merge verification not performed; whole Phase6 incomplete; native/merge disabled'}
write(out/'checkpoint.json',checkpoint)
for group in ['sourceHashes','artifactHashes','requirementsHashes']:
 for f,h in checkpoint[group].items():assert sha(f)==h,(group,f)
assert sha(previous)==checkpoint['previousCheckpointSha256']
print(json.dumps({'status':'PASS','sourceFiles':len(source),'artifacts':len(artifacts),'changedFiles':changed,'checks':checks},ensure_ascii=False,indent=2))
