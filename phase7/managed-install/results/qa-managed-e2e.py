from pathlib import Path
import json,subprocess,sys,os,tempfile,shutil,time,signal,sqlite3,hashlib,importlib.util
repo=Path.cwd();out=Path(sys.argv[1]);out.mkdir(exist_ok=False);artifacts=repo/'phase7/local-release/artifacts/qa-managed-qualified';artifacts.mkdir(mode=0o700,exist_ok=False)
spec=importlib.util.spec_from_file_location('m',repo/'scripts/managed_install.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);h=m.h;p=m.p;node=shutil.which('node');checks=[]
def run(name,args,expected=0,timeout=60,env=None):
 r=subprocess.run(args,cwd=repo,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout,env=env);(out/(name+'.log')).write_bytes(r.stdout);assert r.returncode==expected,(name,r.returncode);return r
builds={}
for label,ver in [('v1','0.1.0'),('v2','0.1.1')]:
 base=p.build(artifacts/(label+'-base'),ver);ready=h.prepare(base['root'],base['packageDigest'],artifacts/(label+'-prepared'),managed=True);signed=h.harden(ready['root'],ready['packageDigest'],artifacts/(label+'-signed'));builds[label]=signed
(out/'builds.json').write_text(json.dumps(builds,indent=2)+'\n');checks.append('two independently verified managed ASAR/local-adhoc versions built with nine-fuse policy')
sandbox=Path(tempfile.mkdtemp(prefix='agent-studio-managed-e2e-',dir='/private/tmp'));fixture=sandbox/'fixture.json';run('seed',[node,'scripts/packaged-desktop-seed.mjs',str(fixture),str(sandbox)]);config=json.loads(fixture.read_text());install=sandbox/'installation';m.initialize(install,config['directory'])
record=m.activate(install,builds['v1']['root'],builds['v1']['packageDigest'],0,'fresh-install');assert record['generation']==1;checks.append('fresh managed install atomically binds external schema22 state and generation1')
snapshot_code="import{SQLiteExecutionJournal}from'@agent-studio/database';const j=new SQLiteExecutionJournal(process.argv[1]);console.log(JSON.stringify({run:j.workflows.get(process.argv[2]),pin:j.rules.execution(process.argv[3])}));j.close();"
def facts(name):return run(name,[node,'--input-type=module','-e',snapshot_code,config['directory'],config['runId'],config['executionId']]).stdout.strip()
before=facts('facts-initial')
def launch(name,build):
 current=m.current(install);cfg=sandbox/(name+'.json');cfg.write_text(json.dumps({**config,'version':build['version'],'payloadDigest':build['payloadDigest']}));run(name,[node,'scripts/test-packaged-app.mjs',str(Path(current['app'])/'Contents/MacOS/AgentStudio'),str(cfg),str(out/name)],timeout=50);summary=json.loads((out/name/'summary.json').read_text());assert summary['status']=='PASS' and len(summary['checks'])==6
launch('installed-v1',builds['v1']);checks.append('managed installed v1 executes six real packaged UI/security assertions')
# Actual recorded unknown state blocks install independently of a GUI lock; synthetic state restored.
state_code="import{DatabaseSync}from'node:sqlite';const d=new DatabaseSync(process.argv[1]);const row=d.prepare('SELECT state FROM executions WHERE execution_id=?').get(process.argv[2]);console.log(JSON.stringify(row));d.prepare('UPDATE executions SET state=? WHERE execution_id=?').run(process.argv[3],process.argv[2]);d.close();"
previous=json.loads(run('set-unknown-record',[node,'--input-type=module','-e',state_code,str(Path(config['directory'])/'execution.sqlite'),config['executionId'],'interrupted']).stdout)['state']
try:
 try:m.activate(install,builds['v2']['root'],builds['v2']['packageDigest'],1,'unknown-worker');raise AssertionError('RECORDED_UNKNOWN_ACCEPTED')
 except ValueError as e:assert str(e)=='MANAGED_STATE_PREFLIGHT_DENIED'
 assert m.current(install)['receipt']['generation']==1
finally:run('restore-recorded-state',[node,'--input-type=module','-e',state_code,str(Path(config['directory'])/'execution.sqlite'),config['executionId'],previous])
checks.append('recorded interrupted execution blocks promotion without pretending external worker-stop proof')

# Actual app-held transaction blocks update; killing only the test process group releases kernel locks.
binary=Path(m.current(install)['app'])/'Contents/MacOS/AgentStudio';environment={'PATH':'/usr/bin:/bin','HOME':config['home'],'TMPDIR':config['tmp'],'APP_STUDIO_PROJECT_ID':config['projectId'],'APP_STUDIO_STATE_DIR':config['directory'],'APP_STUDIO_ALLOWED_ROOTS':json.dumps([config['root']])}
log=out/'held-app.log'
with log.open('wb') as stream:
 child=subprocess.Popen([str(binary)],env=environment,cwd=config['emptyCwd'],stdout=stream,stderr=subprocess.STDOUT,start_new_session=True)
 try:
  deadline=time.monotonic()+10
  while b'packaged-bootstrap-verified' not in log.read_bytes():
   assert child.poll() is None and time.monotonic()<deadline;time.sleep(.05)
  try:m.activate(install,builds['v2']['root'],builds['v2']['packageDigest'],1,'busy-upgrade');raise AssertionError('UPDATE_DURING_APP_ACCEPTED')
  except sqlite3.OperationalError as e:assert 'locked' in str(e)
  assert child.poll() is None and m.current(install)['receipt']['generation']==1
 finally:
  try:os.killpg(child.pid,signal.SIGKILL)
  except ProcessLookupError:pass
  child.wait(5)
checks.append('actual managed app shared lock blocks updater; SIGKILL closes only fixture process group')
# Hold updater lock and attempt a direct app launch: no context/environment omission bypasses it.
control=sqlite3.connect(install/'managed.sqlite',timeout=0);control.execute('BEGIN EXCLUSIVE')
try:
 r=subprocess.run([str(binary)],env=environment,cwd=config['emptyCwd'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=10);(out/'exclusive-startup.log').write_bytes(r.stdout);assert r.returncode!=0 and b'packaged-bootstrap-verified' not in r.stdout
finally:control.rollback();control.close()
checks.append('exclusive updater transaction prevents actual direct managed startup before journal main opens')
# Crash points use a connection subclass only in this external test process, never a product hook.
crash_code="""import importlib.util,sqlite3,os,sys
spec=importlib.util.spec_from_file_location('managed',sys.argv[1]);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
original=m.sqlite3.connect
class Crash(sqlite3.Connection):
 def commit(self):
  if sys.argv[6]=='after':super().commit()
  os._exit(77 if sys.argv[6]=='before' else 78)
def connect(*a,**k):k['factory']=Crash;return original(*a,**k)
m.sqlite3.connect=connect
m.activate(sys.argv[2],sys.argv[3],sys.argv[4],1,'crash-upgrade')
"""
for point,exit_code in [('before',77),('after',78)]:
 run('crash-'+point,[sys.executable,'-c',crash_code,str(repo/'scripts/managed_install.py'),str(install),builds['v2']['root'],builds['v2']['packageDigest'],'unused',point],expected=exit_code)
 assert m.current(install)['receipt']['generation']==(1 if point=='before' else 2)
 assert facts('facts-crash-'+point)==before
checks.append('process interruption before commit preserves old pointer; after commit durable replay returns exact generation2')
replay=m.activate(install,builds['v2']['root'],builds['v2']['packageDigest'],1,'crash-upgrade');assert replay['generation']==2;launch('updated-v2',builds['v2']);checks.append('same request replay avoids duplicate promotion and updated v2 executes six packaged assertions')
try:m.activate(install,builds['v1']['root'],builds['v1']['packageDigest'],2,'implicit-down');raise AssertionError('DOWNGRADE_ACCEPTED')
except ValueError as e:assert str(e)=='MANAGED_DOWNGRADE_DENIED'
style=repo/'apps/desktop/style.css';old_style=style.read_bytes();style.write_bytes(old_style+b'\n/* synthetic QA source drift for historical artifact rollback */\n')
try:
 try:h.verify(builds['v1']['root'],builds['v1']['packageDigest']);raise AssertionError('CURRENT_SOURCE_DRIFT_IGNORED')
 except ValueError as e:assert str(e)=='CANDIDATE_SOURCE_SNAPSHOT_CHANGED'
 rolled=m.activate(install,None,builds['v1']['packageDigest'],2,'explicit-rollback','rollback');assert rolled['generation']==3
finally:style.write_bytes(old_style)
launch('rolled-back-v1',builds['v1']);assert facts('facts-rolled-back')==before;checks.append('implicit downgrade denied; explicit historical artifact rollback preserves run/context/rule pins with six packaged assertions')
# Unsupported future schema is refused before any journal mutation; restore is fixture setup only.
path=Path(config['directory'])/'execution.sqlite';run('set-future',[node,'--input-type=module','-e',"import{DatabaseSync}from'node:sqlite';const d=new DatabaseSync(process.argv[1]);d.exec('PRAGMA journal_mode=DELETE;PRAGMA user_version=23');d.close()",str(path)]);future_hash=hashlib.sha256(path.read_bytes()).hexdigest()
try:m.activate(install,builds['v2']['root'],builds['v2']['packageDigest'],3,'future-schema');raise AssertionError('FUTURE_SCHEMA_ACCEPTED')
except ValueError as e:assert str(e)=='MANAGED_STATE_PREFLIGHT_DENIED'
assert hashlib.sha256(path.read_bytes()).hexdigest()==future_hash
run('restore-fixture-schema',[node,'--input-type=module','-e',"import{DatabaseSync}from'node:sqlite';const d=new DatabaseSync(process.argv[1]);d.exec('PRAGMA user_version=22;PRAGMA journal_mode=WAL');d.close()",str(path)]);assert m.current(install)['receipt']['generation']==3 and facts('facts-final')==before;checks.append('future schema23 refused with byte-identical state; fixture-only restoration leaves generation/pins unchanged')
summary={'status':'PASS','checks':checks,'scenarios':len(checks),'packagedRuntimeAssertionsNested':18,'nativeEnabled':False,'mergeEnabled':False,'schemaMigrationPerformed':False,'workerStopAttested':False,'historicalRollbackDuringSyntheticSourceDrift':True,'signing':'LOCAL_ADHOC_ONLY','releaseReady':False,'builds':builds,'installRoot':str(install)};(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({'status':'PASS','scenarios':len(checks),'nestedRuntimeAssertions':18}))
