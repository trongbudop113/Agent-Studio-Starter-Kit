from pathlib import Path
import os,sys,json,hashlib,tempfile,subprocess,shutil
repo=Path.cwd();out=repo/'phase9/source-gateway/results/developer-final';out.mkdir(parents=True,exist_ok=True)
node=Path('/Applications/ChatGPT.app/Contents/Resources/node')
source={}
for top in ['apps','packages','scripts','tests']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__']]
  for name in files:
   if name.endswith('.tsbuildinfo'):continue
   path=Path(at)/name;source[str(path.relative_to(repo))]=hashlib.sha256(path.read_bytes()).hexdigest()
source['phase9/consistency/app-scan.json']=hashlib.sha256((repo/'phase9/consistency/app-scan.json').read_bytes()).hexdigest()
root=Path(tempfile.mkdtemp(prefix='phase99-source-gateway-check-',dir='/private/tmp'));home=root/'home';home.mkdir(mode=0o700)
env={'HOME':str(home),'TMPDIR':'/private/tmp','PATH':str(node.parent)+':/usr/bin:/bin','DEVELOPER_DIR':'/Library/Developer/CommandLineTools'}
run=subprocess.run([str(node),'scripts/check.mjs',str(out/'check')],cwd=repo,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=240)
(out/'check.log').write_bytes(run.stdout)
stable=all(hashlib.sha256((repo/p).read_bytes()).hexdigest()==digest for p,digest in source.items())
summary={'exitCode':run.returncode,'sourceFiles':len(source),'sourceUnchanged':stable,'sourceHashes':source,'envKeys':list(env),'runtime':'controlled local environment; no real provider','status':'PASS' if run.returncode==0 and stable else 'FAIL'}
(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items() if k!='sourceHashes'}));sys.exit(0 if summary['status']=='PASS' else 1)
