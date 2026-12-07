from pathlib import Path
import subprocess,sys,time,json,re,shutil
root=Path.cwd();out=root/'phase6/operator/results';node=shutil.which('node');records=[]
commands=[('focused-git-retry',[node,'--test','--test-reporter=tap','--test-name-pattern=real packed and linked descriptor diff reconstructs exact before/after bytes and added/deleted sides','tests/git-diff.test.ts'],30),('tests-concurrency2',[node,'--test','--test-concurrency=2','--test-reporter=tap']+['tests/'+p.name for p in sorted((root/'tests').glob('*.test.ts'))],180)]
for name,command,timeout in commands:
 start=time.monotonic();p=subprocess.run(command,cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout);(out/'developer'/(name+'.log')).write_bytes(p.stdout)
 text=p.stdout.decode(errors='replace');counts={k:int(re.search(r'^# '+k+r' (\d+)$',text,re.M)[1]) for k in ['tests','pass','fail','cancelled','skipped']};records.append({'name':name,'command':command,'exitCode':p.returncode,'harnessTimeoutSeconds':timeout,'durationMs':round((time.monotonic()-start)*1000),'counts':counts});print(name,p.returncode,counts,flush=True)
 if p.returncode:break
(out/'developer/bounded-retest.json').write_text(json.dumps({'status':'PASS' if len(records)==2 and all(r['exitCode']==0 for r in records) else 'FAIL','method':'Unchanged source/tests, focused Git retry then manual concurrency2 fullsuite; original scripts/check summary remains FAIL660/661; production deadlines unchanged; root cause not proven','records':records},indent=2)+'\n')
sys.exit(0 if len(records)==2 and all(r['exitCode']==0 for r in records) else 1)
