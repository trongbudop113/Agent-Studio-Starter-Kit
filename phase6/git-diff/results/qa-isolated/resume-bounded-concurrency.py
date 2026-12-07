from pathlib import Path
import json,os,subprocess,sys,hashlib,shutil,datetime
repo=Path.cwd();out=repo/'phase6/git-diff/results/qa-isolated';p=out/'reproduction.json';r=json.loads(p.read_text());shutil.copy2(p,out/'reproduction-parallel-candidate.json');shutil.copytree(out/'check',out/'check-parallel-candidate');w=Path(r['workspace']);node=r['commands'][0]['command'][0];env={'PATH':str(Path(node).parent)+':/usr/bin:/bin','HOME':str(w.parent/'home'),'TMPDIR':'/private/tmp'}
try:
 cmd=[node,'--test','--test-concurrency=4','--test-reporter=tap']+['tests/'+f.name for f in sorted((w/'tests').glob('*.test.ts'))];result=subprocess.run(cmd,cwd=w,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=180);(out/'check/tests-bounded-concurrency.log').write_bytes(result.stdout);r['commands'].append({'name':'tests-bounded-concurrency','command':cmd,'exitCode':result.returncode});assert result.returncode==0,'BOUNDED_TESTS_FAILED'
 for name,cmd in [('build-desktop',[node,'scripts/build-desktop.mjs'])]+[(name,[sys.executable,'scripts/test-desktop.py',str(out/name)]+([] if mode=='desktop' else [mode])) for name,mode in [('runtime-baseline','desktop'),('runtime-projects','projects'),('runtime-tasks','tasks'),('runtime-git','git'),('runtime-git-reader','git-reader'),('runtime-git-packed','git-packed'),('runtime-git-diff','git-diff')]]:
  result=subprocess.run(cmd,cwd=w,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=90);(out/(name+'.log')).write_bytes(result.stdout);r['commands'].append({'name':name,'command':cmd,'exitCode':result.returncode});assert result.returncode==0,name+'_FAILED'
 h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
 def tree(path):
  result={}
  for at,dirs,files in os.walk(path):
   for name in sorted(dirs+files):
    f=Path(at)/name;rel=str(f.relative_to(path))
    if f.is_symlink():assert f.resolve().is_relative_to(path.resolve());result[rel]={'link':os.readlink(f)}
    elif f.is_file():result[rel]={'sha256':h(f),'size':f.stat().st_size,'mode':f.stat().st_mode&0o777}
  return dict(sorted(result.items()))
 r['sourceUnchangedAfterRun']=all(h(repo/n)==d and h(w/n)==d for n,d in r['sourceHashes'].items());assert r['sourceUnchangedAfterRun'];r['dependenciesUnchangedAfterRun']=all(tree(repo/n)==d['files'] and tree(w/n)==d['files'] for n,d in r['dependencies'].items());assert r['dependenciesUnchangedAfterRun'];r['status']='PASS_AFTER_BOUNDED_CONCURRENCY_RETEST';r['reason']='Initial full parallel597pass1fail, unchangedfocusedhelper1pass; all598pass withtestconcurrency4, no productiontimeout changes';r['completedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat()
except Exception as e:r['status']='FAIL';r['reason']=str(e);raise
finally:p.write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps({'status':r['status'],'workspace':str(w),'sourceFiles':len(r['sourceHashes'])}))
