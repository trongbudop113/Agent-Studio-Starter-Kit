from pathlib import Path
import subprocess,json,sys
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
modes=['source-import','source-files','sources','team','reports','resolution','agent-progress','office','solo-ui','desktop','projects','tasks','git','git-reader','git-packed','git-diff','project-registration','task-creation','evidence','operator','review-control','worktree-registration','agent-role','accounts','rules','rule-lifecycle','completion']
records=[]
for mode in modes:
 target=out/mode
 result=subprocess.run(['python3','scripts/test-desktop.py',str(target),mode],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=75)
 (out/(mode+'.log')).write_bytes(result.stdout)
 summary=json.loads((target/'summary.json').read_text()) if (target/'summary.json').exists() else {}
 records.append({'mode':mode,'exitCode':result.returncode,'summary':summary})
 print(mode,result.returncode,flush=True)
 (out/'summary.json').write_text(json.dumps({'status':'PASS' if len(records)==len(modes) and all(r['exitCode']==0 and r['summary'].get('status')=='PASS' for r in records) else 'IN_PROGRESS','records':records},indent=2)+'\n')
 if result.returncode:sys.exit(1)
