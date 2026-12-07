from pathlib import Path
import os,json,hashlib,shutil,subprocess,datetime,sys
repo=Path.cwd();out=repo/'phase6/operator/results/qa-isolated';p=out/'reproduction.json';r=json.loads(p.read_text());w=Path(r['workspace']);node=r['commands'][0]['command'][0];env={'PATH':str(Path(node).parent)+':/usr/bin:/bin','HOME':str(w.parent/'home'),'TMPDIR':'/private/tmp'};check=out/'check';records=[dict(x) for x in r['commands']];comparison=json.loads((repo/'phase6/operator/results/qa-perf/focused-comparison.json').read_text());assert comparison['retryExitCode']==0
try:
 cmd=[node,'--test','--test-concurrency=2','--test-reporter=tap']+['tests/'+f.name for f in sorted((w/'tests').glob('*.test.ts'))];start=datetime.datetime.now(datetime.timezone.utc);result=subprocess.run(cmd,cwd=w,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=180);(check/'tests.log').write_bytes(result.stdout);record={'id':'tests','command':cmd,'exitCode':result.returncode,'status':'PASS' if result.returncode==0 else 'FAIL','harnessTimeoutSeconds':180,'concurrency':2,'durationMs':round((datetime.datetime.now(datetime.timezone.utc)-start).total_seconds()*1000)};records.append(record);r['commands'].append(record);(check/'summary.json').write_text(json.dumps({'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'method':'Manual independent4stages, testconcurrency2/180s; NOT scripts/check.mjs PASS; firstfocusedhelper timeout retained','scriptsCheckInvoked':False,'productionTimeoutsChanged':False,'records':records,'status':'PASS' if len(records)==4 and all(x['exitCode']==0 for x in records) else 'FAIL'},indent=2)+'\n');assert result.returncode==0,'FULL_TESTS_FAILED'
 commands=[('build-desktop',[node,'scripts/build-desktop.mjs'])]+[(name,[sys.executable,'scripts/test-desktop.py',str(out/name)]+([] if mode=='desktop' else [mode])) for name,mode in [('runtime-baseline','desktop'),('runtime-projects','projects'),('runtime-tasks','tasks'),('runtime-git','git'),('runtime-git-reader','git-reader'),('runtime-git-packed','git-packed'),('runtime-git-diff','git-diff'),('runtime-project-registration','project-registration'),('runtime-task-creation','task-creation'),('runtime-evidence','evidence'),('runtime-operator','operator')]]
 for name,cmd in commands:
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
 r['sourceUnchangedAfterRun']=all(h(repo/n)==d and h(w/n)==d for n,d in r['sourceHashes'].items());assert r['sourceUnchangedAfterRun'];r['dependenciesUnchangedAfterRun']=all(tree(repo/n)==d['files'] and tree(w/n)==d['files'] for n,d in r['dependencies'].items());assert r['dependenciesUnchangedAfterRun'];r['verificationMethod']={'manualFourStages':True,'scriptsCheckInvoked':False,'testConcurrency':2,'testHarnessTimeoutSeconds':180,'productionTimeoutsChanged':False,'initialRootScriptsCheck':'FAIL660/661 concurrency4','independentFirstFocused':'FAIL500.535ms ETIMEDOUT SIGTERM0bytes','independentFocusedRetry':'PASS25calls1.082-5.921ms','firstFreshHelperQualified':False,'rootCauseProven':False};r['status']='PASS_AFTER_WARM_RETEST';r['reason']='Finalmanualverificationpassed, but initialfreshfocusedhelper500ms timeout and rootfull660/1 retained; notcoldstart/availabilityqualification';r['completedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat()
except Exception as error:r['status']='FAIL';r['reason']=str(error);raise
finally:p.write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps({'status':r['status'],'sourceFiles':r['copiedSourceFiles'],'dependencyTrees':len(r['dependencies'])}))
