from pathlib import Path
import os,json,hashlib,shutil,tempfile,subprocess,datetime
repo=Path.cwd().resolve();evidence=repo/'phase5/completion/results/qa-isolated-final';root=Path(tempfile.mkdtemp(prefix='agent-studio-qa-workflow-completion-isolated-',dir='/private/tmp')).resolve();workspace=root/'source';workspace.mkdir(mode=0o700);node=Path(shutil.which('node')).resolve()
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sourcefiles={}
def regular(p):
 if p.is_symlink() or not p.is_file():raise RuntimeError('NONREGULAR_INPUT:'+str(p))
def copyfile(src):
 regular(src);rel=src.relative_to(repo);dst=workspace/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst);assert h(src)==h(dst);sourcefiles[str(rel)]=h(src)
for name in ['package.json','package-lock.json']+[p.name for p in repo.glob('tsconfig*.json')]:copyfile(repo/name)
for top in ['packages','tests','scripts']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','.git']]
  for name in sorted(files):
   if not name.endswith('.tsbuildinfo'):copyfile(Path(at)/name)
lock=json.loads((repo/'package-lock.json').read_text());dependencies={}
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for d in dirs:
   if (Path(at)/d).is_symlink():raise RuntimeError('DEPENDENCY_SYMLINK_DENIED')
  for name in sorted(files):
   f=Path(at)/name;regular(f);result[str(f.relative_to(path))]={'sha256':h(f),'size':f.stat().st_size,'mode':f.stat().st_mode&0o777}
 return dict(sorted(result.items()))
for name in ['typescript','@types/node','undici-types','xstate']:
 src=repo/'node_modules'/name;dst=workspace/'node_modules'/name;assert src.resolve().is_relative_to(repo/'node_modules');expected=lock['packages']['node_modules/'+name]['version'];assert json.loads((src/'package.json').read_text())['version']==expected
 before=tree(src);dst.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(src,dst);after=tree(dst);assert before==after
 dependencies[name]={'version':expected,'fileCount':len(before),'treeSha256':hashlib.sha256(json.dumps(before,separators=(',',':'),sort_keys=True).encode()).hexdigest(),'files':before}
links={}
for rel in json.loads((repo/'package.json').read_text())['workspaces']:
 target=workspace/rel;name=json.loads((target/'package.json').read_text())['name'];link=workspace/'node_modules'/name;link.parent.mkdir(parents=True,exist_ok=True);os.symlink(os.path.relpath(target,link.parent),link,target_is_directory=True);assert link.resolve()==target.resolve();links[name]=rel
home=root/'home';home.mkdir(mode=0o700);env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp'}
summary={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase5_gate_review','sameReviewer':True,'workspace':str(workspace),'sourceHashes':sourcefiles,'copiedSourceFiles':len(sourcefiles),'dependencyProvenance':'Reused installed pinned dependency trees, hash-verified source/copy; no npm reference/cache available; NOT cold npm ci or registry authenticity proof','dependencies':dependencies,'freshWorkspaceLinks':links,'excluded':['dist','node_modules except 4 verified dependency trees','*.tsbuildinfo','.git','auth/profile/control stores'],'envKeys':sorted(env),'TMPDIR':'/private/tmp','coldNpmCiVerified':False,'networkUsed':False,'status':'RUNNING'}
try:
 command=[str(node),'scripts/check.mjs',str(evidence/'check')];p=subprocess.run(command,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120);(evidence/'runner.log').write_bytes(p.stdout);summary['command']=command;summary['exitCode']=p.returncode
 if p.returncode:raise RuntimeError('CHECK_FAILED')
 summary['sourceUnchangedAfterRun']=all(h(repo/rel)==digest and h(workspace/rel)==digest for rel,digest in sourcefiles.items());assert summary['sourceUnchangedAfterRun']
 summary['dependenciesUnchangedAfterRun']=all(tree(workspace/'node_modules'/name)==data['files'] and tree(repo/'node_modules'/name)==data['files'] for name,data in dependencies.items());assert summary['dependenciesUnchangedAfterRun'];summary['status']='PASS'
except Exception as e:
 summary['status']='FAIL';summary['reason']=str(e);raise
finally:(evidence/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':len(sourcefiles),'dependencyTrees':len(dependencies),'coldNpmCiVerified':False,'workspace':str(workspace)}))
