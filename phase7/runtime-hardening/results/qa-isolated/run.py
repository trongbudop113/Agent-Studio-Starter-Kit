from pathlib import Path
import os,json,hashlib,shutil,tempfile,subprocess,datetime,sys
repo=Path.cwd().resolve();out=repo/'phase7/runtime-hardening/results/qa-isolated';root=Path(tempfile.mkdtemp(prefix='agent-studio-qa-phase7-hardening-',dir='/private/tmp'));workspace=root/'source';workspace.mkdir(mode=0o700);node=Path(shutil.which('node')).resolve();hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sources={}
for name in ['package.json','package-lock.json']+[p.name for p in repo.glob('tsconfig*.json')]:
 p=repo/name;shutil.copy2(p,workspace/name);sources[name]=hashfile(p)
for top in ['apps','packages','scripts','tests']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','.git','__pycache__']]
  for name in sorted(files):
   if name.endswith('.tsbuildinfo'):continue
   p=Path(at)/name;assert p.is_file() and not p.is_symlink();rel=p.relative_to(repo);dst=workspace/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dst);sources[str(rel)]=hashfile(p);assert hashfile(dst)==sources[str(rel)]
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():
    assert p.resolve().is_relative_to(path.resolve()),'EXTERNAL_DEPENDENCY_LINK';result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]={'sha256':hashfile(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(result.items()))
lock=json.loads((repo/'package-lock.json').read_text());deps={};absent=[]
for key,record in lock['packages'].items():
 if not key.startswith('node_modules/') or record.get('link'):continue
 src=repo/key
 if not src.exists():absent.append(key);continue
 assert src.is_dir() and not src.is_symlink();before=tree(src);dst=workspace/key;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(src,dst,symlinks=True);assert before==tree(dst);assert json.loads((src/'package.json').read_text())['version']==record['version'];deps[key]={'version':record['version'],'treeSha256':hashlib.sha256(json.dumps(before,separators=(',',':'),sort_keys=True).encode()).hexdigest(),'files':before}
qa_rel='phase7/runtime-hardening/results/qa-hardening-negative.py'
qa_dst=workspace/qa_rel;qa_dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/qa_rel,qa_dst);sources[qa_rel]=hashfile(repo/qa_rel)
qa_asar='phase7/runtime-hardening/results/qa-asar-e2e.py'
dst=workspace/qa_asar;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/qa_asar,dst);sources[qa_asar]=hashfile(repo/qa_asar)
(workspace/'phase7/local-release/artifacts').mkdir(parents=True,mode=0o700)
links={}
for rel in json.loads((repo/'package.json').read_text())['workspaces']:
 target=workspace/rel;name=json.loads((target/'package.json').read_text())['name'];link=workspace/'node_modules'/name;link.parent.mkdir(parents=True,exist_ok=True);os.symlink(os.path.relpath(target,link.parent),link,target_is_directory=True);links[name]=rel
home=root/'home';home.mkdir(mode=0o700);env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp'}
summary={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase5_gate_review','workspace':str(workspace),'sourceHashes':sources,'copiedSourceFiles':len(sources),'dependencies':deps,'optionalAbsent':absent,'workspaceLinks':links,'dependencyProvenance':'Copied installed pinned dependency trees, before/after source-copy file/mode/link hashes; Electron dist reused official-checksum installation. NOT cold npm ci, independent download or publisher-signature proof.','coldNpmCiVerified':False,'envKeys':sorted(env),'networkUsed':False,'commands':[],'status':'RUNNING'}
try:
 def helper_manifest(label):
  src=workspace/'packages/studio/dist/native/git-object-reader.manifest.json';m=json.loads(src.read_text());assert m['sourceSha256']==hashfile(workspace/'packages/studio/native/git-object-reader.c');assert m['binarySha256']==hashfile(Path(m['binary']));shutil.copy2(src,out/(label+'.manifest.json'));return {'sourceSha256':m['sourceSha256'],'binarySha256':m['binarySha256'],'manifest':str(out/(label+'.manifest.json'))}
 summary['helperBuilds']={}
 for name,cmd in [('check',[str(node),'scripts/check.mjs',str(out/'check')]),('build-desktop',[str(node),'scripts/build-desktop.mjs']),('runtime-baseline',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-baseline')]),('runtime-projects',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-projects'),'projects']),('runtime-tasks',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-tasks'),'tasks']),('runtime-git',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git'),'git']),('runtime-git-reader',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git-reader'),'git-reader']),('runtime-git-packed',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git-packed'),'git-packed']),('runtime-git-diff',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git-diff'),'git-diff']),('runtime-project-registration',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-project-registration'),'project-registration']),('runtime-task-creation',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-task-creation'),'task-creation']),('runtime-evidence',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-evidence'),'evidence']),('runtime-operator',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-operator'),'operator']),('runtime-review-control',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-review-control'),'review-control']),('runtime-worktree-registration',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-worktree-registration'),'worktree-registration']),('runtime-agent-role',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-agent-role'),'agent-role']),('runtime-accounts',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-accounts'),'accounts']),('runtime-rules',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-rules'),'rules']),('runtime-rule-lifecycle',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-rule-lifecycle'),'rule-lifecycle']),('runtime-completion',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-completion'),'completion']),('focused-package',[sys.executable,qa_rel]),('package-e2e',[sys.executable,'scripts/test-local-release.py',str(out/'package-e2e'),'qa-isolated-hardening-fresh']),('asar-e2e',[sys.executable,qa_asar,str(out/'asar-e2e'),str(out/'package-e2e/builds.json')])]:
  p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120);(out/(name+'.log')).write_bytes(p.stdout);summary['commands'].append({'name':name,'command':cmd,'exitCode':p.returncode});assert p.returncode==0,name+'_FAILED'
  if name=='check':summary['helperBuilds']['afterDefaultCheck']=helper_manifest('helper-after-check')
 summary['verificationMethod']={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSeconds':90,'productionCapsChanged':False,'explicitCCompiles':1,'probeBeforeFullSuite':False};summary['sourceUnchangedAfterRun']=all(hashfile(repo/rel)==digest and hashfile(workspace/rel)==digest for rel,digest in sources.items());assert summary['sourceUnchangedAfterRun']
 summary['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in deps.items());assert summary['dependenciesUnchangedAfterRun'];summary['status']='PASS'
except Exception as e:summary['status']='FAIL';summary['reason']=str(e);raise
finally:(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':len(sources),'dependencyTrees':len(deps),'workspace':str(workspace)}))
