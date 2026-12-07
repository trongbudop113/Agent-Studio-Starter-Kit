from pathlib import Path
import os,json,hashlib,subprocess,sys,shutil
repo=Path.cwd();out=repo/'phase7/local-release/results/qa-isolated';prior=json.loads((out/'reproduction-final.json').read_text());workspace=Path(prior['workspace']);node=Path(shutil.which('node')).resolve();home=workspace.parent/'home';env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp'};hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]={'sha256':hashfile(p),'size':p.stat().st_size&0o777 if False else p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(result.items()))
s={**prior,'status':'RUNNING_PACKAGE','packageSetupFailureRetained':'package-e2e.log: isolated empty artifacts parent absent; before any build/app action','finalPackageOutput':'phase7/local-release/results/qa-isolated/package-e2e-qualified'}
try:
 (workspace/'phase7/local-release/artifacts').mkdir(mode=0o700,parents=True,exist_ok=False)
 cmd=[sys.executable,'scripts/test-local-release.py',str(out/'package-e2e-qualified'),'qa-isolated-qualified'];p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120);(out/'package-e2e-qualified.log').write_bytes(p.stdout);s['qualifiedPackageCommand']={'command':cmd,'exitCode':p.returncode};assert p.returncode==0,'PACKAGE_QUALIFIED_FAILED'
 s['sourceUnchangedAfterRun']=all(hashfile(repo/rel)==digest and hashfile(workspace/rel)==digest for rel,digest in s['sourceHashes'].items());assert s['sourceUnchangedAfterRun']
 s['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in s['dependencies'].items());assert s['dependenciesUnchangedAfterRun']
 s['verificationMethod']={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSeconds':90,'electronCapSeconds':50,'productionCapsChanged':False,'explicitCCompiles':1,'sameWorkspaceContinuation':True,'originalAttemptRetained':True}
 s['status']='PASS_AFTER_RETEST'
except Exception as e:s['status']='FAIL';s['qualifiedFailure']=str(e);raise
finally:(out/'reproduction-qualified.json').write_text(json.dumps(s,indent=2)+'\n')
print(json.dumps({'status':s['status'],'sourceFiles':len(s['sourceHashes']),'dependencyTrees':len(s['dependencies']),'workspace':str(workspace)}))
