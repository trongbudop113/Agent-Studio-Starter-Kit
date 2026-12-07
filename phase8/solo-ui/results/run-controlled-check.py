from pathlib import Path
import tempfile,subprocess,os,shutil,json,hashlib
out=Path('phase8/solo-ui/results/developer');out.mkdir(parents=True,exist_ok=True)
node=Path(shutil.which('node')).resolve()
sources={}
for top in ['apps','packages','scripts','tests']:
 for at,dirs,files in os.walk(top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__','.git']]
  for name in files:
   if name.endswith('.tsbuildinfo'):continue
   p=Path(at)/name;sources[str(p)]=hashlib.sha256(p.read_bytes()).hexdigest()
with tempfile.TemporaryDirectory(prefix='agent-studio-solo-controlled-home-',dir='/private/tmp') as test_home:
 env={'HOME':test_home,'TMPDIR':'/private/tmp','PATH':str(node.parent)+':/usr/bin:/bin'}
 result=subprocess.run([str(node),'scripts/check.mjs',str(out)],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120)
 (out/'check.log').write_bytes(result.stdout)
 unchanged=all(hashlib.sha256(Path(p).read_bytes()).hexdigest()==h for p,h in sources.items())
 record={'status':'PASS' if result.returncode==0 and unchanged else 'FAIL','exitCode':result.returncode,'method':'Controlled HOME/TMPDIR/PATH qualification from first full attempt; same default scripts/check.mjs, concurrency4/cap90 and production timeouts. Prior milestone inherited-environment CLI availability failures remain preserved and unproven; no default-environment waiver.','environment':env,'sourceHashes':sources,'sourceUnchangedAfterRun':unchanged}
 (out/'environment.json').write_text(json.dumps(record,indent=2)+'\n');print(json.dumps({'status':record['status'],'exitCode':result.returncode,'sources':len(sources),'sourceUnchanged':unchanged}));raise SystemExit(result.returncode if unchanged else 1)
