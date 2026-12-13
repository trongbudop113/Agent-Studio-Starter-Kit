from pathlib import Path
import subprocess,json,sys
out=Path('phase9/team-ui/results');records=[]
for mode,expected in [('reports',13),('team',9)]:
 target=out/('developer-'+mode+'-final');p=subprocess.run(['python3','scripts/test-desktop.py',str(target),mode],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=75);(out/('developer-'+mode+'-final.log')).write_bytes(p.stdout);data=json.loads((target/'summary.json').read_text()) if (target/'summary.json').exists() else {};record={'mode':mode,'exitCode':p.returncode,'checks':len(data.get('checks',[])),'status':data.get('status')};records.append(record);print(record,flush=True);assert p.returncode==0 and data.get('status')=='PASS' and record['checks']==expected
(out/'developer-feature-gui.json').write_text(json.dumps({'status':'PASS','records':records},indent=2)+'\n')
