from pathlib import Path
import json,subprocess,os,sys,hashlib,datetime,shutil
out=Path(__file__).resolve().parent;repo=Path.cwd().resolve();original=out/'reproduction-before-visual-runtime.json';shutil.copy2(out/'reproduction.json',original);r=json.loads(original.read_text());workspace=Path(r['workspace']);home=workspace.parent/'home';node=Path(r['commands'][0]['command'][0]);env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp'}
cmd=[sys.executable,'scripts/test-desktop.py',str(out/'runtime')];p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=80);(out/'runtime-retry.log').write_bytes(p.stdout);r['commands'].append({'name':'runtime-retry-actual-python','command':cmd,'exitCode':p.returncode});assert p.returncode==0
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():assert p.resolve().is_relative_to(path.resolve());result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]={'sha256':h(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(result.items()))
r['sourceUnchangedAfterRun']=all(h(repo/rel)==digest and h(workspace/rel)==digest for rel,digest in r['sourceHashes'].items());assert r['sourceUnchangedAfterRun'];r['dependenciesUnchangedAfterRun']=all(tree(repo/key)==d['files'] and tree(workspace/key)==d['files'] for key,d in r['dependencies'].items());assert r['dependenciesUnchangedAfterRun'];r['status']='PASS';r['reason']='Initial /usr/bin/python3 shim failed before Electron launch; same frozen workspace runtime-only retry with resolved interpreter PASS';r['completedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat();(out/'reproduction.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({'status':r['status'],'sourceFiles':r['copiedSourceFiles'],'dependencyTrees':len(r['dependencies'])}))
