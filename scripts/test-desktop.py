"""Actual Electron integration; separate HOME/profile, bounded runtime, retained logs."""
import json,os,subprocess,sys,tempfile
from pathlib import Path
repository=Path(__file__).resolve().parent.parent
output=(repository/(sys.argv[1] if len(sys.argv)>1 else 'phase6/desktop/results/developer-runtime')).resolve();output.mkdir(parents=True,exist_ok=True)
import shutil
node=shutil.which('node')
toolchain={'DEVELOPER_DIR':'/Library/Developer/CommandLineTools'} if os.environ.get('DEVELOPER_DIR')=='/Library/Developer/CommandLineTools' else {}
mode=sys.argv[2] if len(sys.argv)>2 else 'desktop'
if mode not in ['team-config','source-import','source-files','sources','resolution','team','reports','agent-progress','office','solo-ui','desktop','projects','tasks','git','git-reader','git-packed','git-diff','project-registration','task-creation','evidence','operator','review-control','worktree-registration','agent-role','accounts','rules','rule-lifecycle','completion']:raise RuntimeError('Unknown desktop test mode')
prefix='' if mode=='desktop' else mode+'-'
seed='scripts/'+prefix+'desktop-seed.mjs'
launcher='tests/'+prefix+'desktop-launch.mjs'
with tempfile.TemporaryDirectory(prefix='agent-studio-desktop-home-',dir='/private/tmp') as home:
 config=Path(home)/'fixture.json'
 subprocess.run([node,seed,str(config)],cwd=repository,check=True,env={**toolchain,'HOME':home,'PATH':str(Path(node).parent)+':/usr/bin:/bin','TMPDIR':home})
 try:
  result=subprocess.run([str(repository/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),launcher,str(config),str(output)],cwd=repository,env={**toolchain,'PATH':'/usr/bin:/bin','HOME':home,'TMPDIR':home,'ELECTRON_ENABLE_LOGGING':'1'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=50)
  (output/'runtime.log').write_text(result.stdout);print(result.stdout[-6000:]);
  summary=output/'summary.json'
  sys.exit(0 if result.returncode==0 and summary.exists() and json.loads(summary.read_text()).get('status')=='PASS' else 1)
 except subprocess.TimeoutExpired as error:
  log=(error.stdout or b'');log=log.decode(errors='replace') if isinstance(log,bytes) else log
  (output/'runtime.log').write_text(log+'\nTIMEOUT 50s\n')
  (output/'summary.json').write_text(json.dumps({'status':'BLOCKED','reason':'Electron timed out after 50s'},indent=2)+'\n');print(log[-6000:]);sys.exit(1)
