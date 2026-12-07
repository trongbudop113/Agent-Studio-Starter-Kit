from pathlib import Path
import os,json,hashlib,shutil,tempfile,subprocess,datetime,sys
repo=Path.cwd().resolve();out=repo/'phase6/operator/results/qa-isolated';root=Path(tempfile.mkdtemp(prefix='agent-studio-qa-operator-',dir='/private/tmp'));workspace=root/'source';workspace.mkdir(mode=0o700);node=Path(shutil.which('node')).resolve();hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sources={}
for name in ['package.json','package-lock.json']+[p.name for p in repo.glob('tsconfig*.json')]:
 p=repo/name;shutil.copy2(p,workspace/name);sources[name]=hashfile(p)
for top in ['apps','packages','scripts','tests']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','.git']]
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
links={}
for rel in json.loads((repo/'package.json').read_text())['workspaces']:
 target=workspace/rel;name=json.loads((target/'package.json').read_text())['name'];link=workspace/'node_modules'/name;link.parent.mkdir(parents=True,exist_ok=True);os.symlink(os.path.relpath(target,link.parent),link,target_is_directory=True);links[name]=rel
home=root/'home';home.mkdir(mode=0o700);env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp'}
summary={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase5_gate_review','workspace':str(workspace),'sourceHashes':sources,'copiedSourceFiles':len(sources),'dependencies':deps,'optionalAbsent':absent,'workspaceLinks':links,'dependencyProvenance':'Copied installed pinned dependency trees, before/after source-copy file/mode/link hashes; Electron dist reused official-checksum installation. NOT cold npm ci, independent download or publisher-signature proof.','coldNpmCiVerified':False,'envKeys':sorted(env),'networkUsed':False,'commands':[],'status':'RUNNING'}
try:
 check=out/'check';check.mkdir(exist_ok=True);records=[]
 stages=[('build',[str(node),'node_modules/typescript/lib/tsc.js','-b','--pretty','false'],60),('git-reader-build',[str(node),'scripts/build-git-reader.mjs'],60),('typecheck',[str(node),'node_modules/typescript/lib/tsc.js','-p','tsconfig.tests.json','--noEmit','--pretty','false'],60)]
 for name,cmd,cap in stages:
  start=datetime.datetime.now(datetime.timezone.utc);p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=cap);(check/(name+'.log')).write_bytes(p.stdout);record={'id':name,'command':cmd,'exitCode':p.returncode,'status':'PASS' if p.returncode==0 else 'FAIL','harnessTimeoutSeconds':cap,'durationMs':round((datetime.datetime.now(datetime.timezone.utc)-start).total_seconds()*1000)};records.append(record);summary['commands'].append(record);assert p.returncode==0,name+'_FAILED'
 perf=repo/'phase6/operator/results/qa-perf';trace=perf/'independent-helper-timings.json';perfenv={**env,'STUDIO_QA_PERF_LOG':str(trace)}
 cmd=[str(node),'--import',str(perf/'helper-timings.mjs'),'--test','--test-name-pattern=real packed and linked descriptor diff reconstructs exact','--test-reporter=tap','tests/git-diff.test.ts'];p=subprocess.run(cmd,cwd=workspace,env=perfenv,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=30);(perf/'independent-focused.log').write_bytes(p.stdout);summary['focusedTimingAudit']={'exitCode':p.returncode,'command':cmd,'harnessTimeoutSeconds':30,'instrumentation':'QA-only builtin wrapper; no args/paths/output contents emitted; may affect scheduling','trace':str(trace)};assert p.returncode==0,'FOCUSED_TIMING_TEST_FAILED'
 cmd=[str(node),'--test','--test-concurrency=2','--test-reporter=tap']+['tests/'+p.name for p in sorted((workspace/'tests').glob('*.test.ts'))];start=datetime.datetime.now(datetime.timezone.utc);p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=180);(check/'tests.log').write_bytes(p.stdout);record={'id':'tests','command':cmd,'exitCode':p.returncode,'status':'PASS' if p.returncode==0 else 'FAIL','harnessTimeoutSeconds':180,'concurrency':2,'durationMs':round((datetime.datetime.now(datetime.timezone.utc)-start).total_seconds()*1000)};records.append(record);summary['commands'].append(record)
 (check/'summary.json').write_text(json.dumps({'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'method':'Manual independent4stages, testconcurrency2/180s; NOT scripts/check.mjs PASS','scriptsCheckInvoked':False,'productionTimeoutsChanged':False,'records':records,'status':'PASS' if len(records)==4 and all(x['exitCode']==0 for x in records) else 'FAIL'},indent=2)+'\n');assert p.returncode==0,'TESTS_FAILED'
 summary['verificationMethod']={'manualFourStages':True,'scriptsCheckInvoked':False,'testConcurrency':2,'testHarnessTimeoutSeconds':180,'productionTimeoutsChanged':False,'initialRootScriptsCheck':'FAIL660/661 atconcurrency4, preserved; rootcauseunproven'}
 for name,cmd in [('build-desktop',[str(node),'scripts/build-desktop.mjs']),('runtime-baseline',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-baseline')]),('runtime-projects',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-projects'),'projects']),('runtime-tasks',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-tasks'),'tasks']),('runtime-git',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git'),'git']),('runtime-git-reader',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git-reader'),'git-reader']),('runtime-git-packed',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git-packed'),'git-packed']),('runtime-git-diff',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-git-diff'),'git-diff']),('runtime-project-registration',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-project-registration'),'project-registration']),('runtime-task-creation',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-task-creation'),'task-creation']),('runtime-evidence',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-evidence'),'evidence']),('runtime-operator',[sys.executable,'scripts/test-desktop.py',str(out/'runtime-operator'),'operator'])]:
  p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120);(out/(name+'.log')).write_bytes(p.stdout);summary['commands'].append({'name':name,'command':cmd,'exitCode':p.returncode});assert p.returncode==0,name+'_FAILED'
 summary['sourceUnchangedAfterRun']=all(hashfile(repo/rel)==digest and hashfile(workspace/rel)==digest for rel,digest in sources.items());assert summary['sourceUnchangedAfterRun']
 summary['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in deps.items());assert summary['dependenciesUnchangedAfterRun'];summary['status']='PASS'
except Exception as e:summary['status']='FAIL';summary['reason']=str(e);raise
finally:(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':len(sources),'dependencyTrees':len(deps),'workspace':str(workspace)}))
