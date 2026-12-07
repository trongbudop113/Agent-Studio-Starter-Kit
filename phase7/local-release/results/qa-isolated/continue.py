from pathlib import Path
import os,json,hashlib,subprocess,sys,shutil,datetime
repo=Path.cwd();out=repo/'phase7/local-release/results/qa-isolated';initial=json.loads((out/'reproduction.json').read_text());workspace=Path(initial['workspace']);node=Path(shutil.which('node')).resolve();home=workspace.parent/'home';env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp'};hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]={'sha256':hashfile(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(result.items()))
summary={**initial,'status':'RUNNING_CONTINUATION','initialAttemptStatus':'FAIL','initialFailure':'runtime-git-packed Electron timeout50s/empty log/0 assertions; root cause unproven','continuationCommands':[],'noRecompileOrFullSuiteRerun':True,'capsChanged':False}
try:
 modes=['git-packed','git-diff','project-registration','task-creation','evidence','operator','review-control','worktree-registration','agent-role','accounts','rules','rule-lifecycle','completion']
 commands=[('runtime-'+m+('-retest' if m=='git-packed' else ''),[sys.executable,'scripts/test-desktop.py',str(out/('runtime-'+m+('-retest' if m=='git-packed' else ''))),m]) for m in modes]
 commands += [('focused-package',[sys.executable,'phase7/local-release/results/qa-package-negative.py']),('package-e2e',[sys.executable,'scripts/test-local-release.py',str(out/'package-e2e'),'qa-isolated-fresh'])]
 for name,cmd in commands:
  p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120);(out/(name+'.log')).write_bytes(p.stdout);summary['continuationCommands'].append({'name':name,'command':cmd,'exitCode':p.returncode});assert p.returncode==0,name+'_FAILED'
 summary['sourceUnchangedAfterRun']=all(hashfile(repo/rel)==digest and hashfile(workspace/rel)==digest for rel,digest in initial['sourceHashes'].items());assert summary['sourceUnchangedAfterRun']
 summary['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in initial['dependencies'].items());assert summary['dependenciesUnchangedAfterRun']
 summary['verificationMethod']={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSeconds':90,'electronCapSeconds':50,'productionCapsChanged':False,'explicitCCompiles':1,'sameWorkspaceContinuation':True,'originalAttemptRetained':True}
 summary['status']='PASS_AFTER_RETEST'
except Exception as e:summary['status']='FAIL';summary['continuationFailure']=str(e);raise
finally:(out/'reproduction-final.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':len(summary['sourceHashes']),'dependencyTrees':len(summary['dependencies']),'workspace':str(workspace)}))
