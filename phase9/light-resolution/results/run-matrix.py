from pathlib import Path
import json,os,subprocess,sys,tempfile,shutil
repo=Path.cwd();out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=True);node=Path('/Applications/ChatGPT.app/Contents/Resources/node')
targets=[{'id':v+'-light-'+locale,'width':w,'height':h,'locale':locale,'theme':'light'} for v,w,h in [('desktop',1280,900),('compact',820,680)] for locale in ['vi','en']]
records=[]
for target in targets:
 folder=out/target['id'];folder.mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory(prefix='consumer-matrix-home-',dir='/private/tmp') as home:
  env={'HOME':home,'TMPDIR':home,'PATH':str(node.parent)+':/usr/bin:/bin'};config=Path(home)/'fixture.json'
  seed=subprocess.run([str(node),'scripts/agent-progress-desktop-seed.mjs',str(config)],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=30);(folder/'seed.log').write_bytes(seed.stdout)
  assert seed.returncode==0,'MATRIX_SEED_FAILED'
  c=json.loads(config.read_text());c['target']=target;config.write_text(json.dumps(c))
  run=subprocess.run([str(repo/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'tests/consumer-matrix-desktop-launch.mjs',str(config),str(folder)],env={'HOME':home,'TMPDIR':home,'PATH':'/usr/bin:/bin','ELECTRON_ENABLE_LOGGING':'1'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=50)
  (folder/'runtime.log').write_bytes(run.stdout);summary=json.loads((folder/'summary.json').read_text());records.append({'target':target,'exitCode':run.returncode,'summary':summary})
  (out/'summary.json').write_text(json.dumps({'status':'PASS' if len(records)==4 and all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in records) else 'IN_PROGRESS','records':records},indent=2)+'\n')
  print(target['id'],run.returncode,flush=True)
  if run.returncode:sys.exit(1)
