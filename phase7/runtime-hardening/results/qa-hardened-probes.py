from pathlib import Path
import json,subprocess,tempfile,shutil,sys,os,time,signal,socket,re,importlib.util
repo=Path.cwd();out=Path(sys.argv[1]);out.mkdir(exist_ok=False)
spec=importlib.util.spec_from_file_location('package',repo/'scripts/local_package.py');p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
spec_h=importlib.util.spec_from_file_location('harden',repo/'scripts/prepare-hardened-package.py');h=importlib.util.module_from_spec(spec_h);spec_h.loader.exec_module(h)
presign=json.loads(Path(sys.argv[2]).read_text());candidate=h.harden(presign['root'],presign['packageDigest'],repo/'phase7/local-release/artifacts/qa-own-local-adhoc');(out/'candidate.json').write_text(json.dumps(candidate,indent=2)+'\n');proof=h.verify(candidate['root'],candidate['packageDigest']);assert proof['asar']['fusePolicySatisfied'];assert candidate['signingPerformed']=='LOCAL_ADHOC_ONLY'
app=Path(candidate['app']);binary=app/'Contents/MacOS/AgentStudio';sandbox=Path(tempfile.mkdtemp(prefix='agent-studio-hardened-probes-',dir='/private/tmp'));fixture=sandbox/'fixture.json'
r=subprocess.run([shutil.which('node'),'scripts/packaged-desktop-seed.mjs',str(fixture),str(sandbox)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT);(out/'seed.log').write_bytes(r.stdout);assert r.returncode==0
config=json.loads(fixture.read_text());config.update({'version':candidate['version'],'payloadDigest':candidate['payloadDigest']});fixture.write_text(json.dumps(config));checks=[]
env={'PATH':'/usr/bin:/bin','HOME':config['home'],'TMPDIR':config['tmp'],'APP_STUDIO_PROJECT_ID':config['projectId'],'APP_STUDIO_STATE_DIR':config['directory'],'APP_STUDIO_ALLOWED_ROOTS':json.dumps([config['root']])}
before=p.inventory(app)
r=subprocess.run(['/usr/bin/codesign','--verify','--deep','--strict',str(app)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=15);(out/'codesign-verify.log').write_bytes(r.stdout);assert r.returncode==0;checks.append('local adhoc deep strict signature verification (not Developer ID)')
r=subprocess.run([shutil.which('node'),'scripts/test-packaged-app.mjs',str(binary),str(fixture),str(out/'runtime')],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=50);(out/'runtime.log').write_bytes(r.stdout);assert r.returncode==0;checks.append('hardened real packaged app completes six UI/IPC/network/persistence assertions')
def probe(name,exe,args=(),extra=None,boot=False,live_check=None):
 log=out/(name+'.log');merged={**env,**(extra or {})}
 with log.open('wb') as stream:
  child=subprocess.Popen([str(exe),*args],cwd=config['emptyCwd'],env=merged,stdout=stream,stderr=subprocess.STDOUT,start_new_session=True)
  deadline=time.monotonic()+10;saw=False;timed=False
  try:
   while time.monotonic()<deadline:
    data=log.read_bytes();assert len(data)<=1048576
    if b'packaged-bootstrap-verified' in data:saw=True
    if child.poll() is not None:break
    if boot and saw:
     if live_check:live_check()
     break
    time.sleep(.05)
   else:timed=True
  finally:
   if child.poll() is None:
    try:os.killpg(child.pid,signal.SIGTERM)
    except ProcessLookupError:pass
    try:child.wait(2)
    except subprocess.TimeoutExpired:
     try:os.killpg(child.pid,signal.SIGKILL)
     except ProcessLookupError:pass
     child.wait(2)
 data=log.read_bytes()
 if boot:assert saw and not timed,(name,'NO_VERIFIED_BOOT')
 else:assert child.returncode!=0 and not saw and not timed,(name,'NO_ENFORCED_FAILURE',child.returncode)
 return data
# Each injection must demonstrably boot the actual product, not merely fail before the injected code.
sentinel=Path(config['home'])/'node-injection-executed';inject=sandbox/'inject.cjs';inject.write_text("require('node:fs').writeFileSync("+json.dumps(str(sentinel))+",'unexpected')")
probe('run-as-node',binary,['-e',inject.read_text()],{'ELECTRON_RUN_AS_NODE':'1'},True);assert not sentinel.exists();checks.append('RunAsNode fuse ignores injected Node execution and product still boots')
probe('node-options',binary,extra={'NODE_OPTIONS':'--require='+str(inject)},boot=True);assert not sentinel.exists();checks.append('NODE_OPTIONS injection ignored while product boots')
sock=socket.socket();sock.bind(('127.0.0.1',0));port=sock.getsockname()[1];sock.close()
live_observation={}
def inspect_closed():
 live_observation['checkedWhileAlive']=True
 try:connection=socket.create_connection(('127.0.0.1',port),timeout=.25)
 except OSError:live_observation['connectionRefused']=True;return
 connection.close();raise AssertionError('NODE_INSPECT_PORT_OPEN')
data=probe('node-inspect',binary,['--inspect=127.0.0.1:'+str(port)],boot=True,live_check=inspect_closed);assert b'Debugger listening on' not in data
checks.append('Node --inspect listener unavailable (separate from Chromium test CDP)')
def copy_app(name):
 target=sandbox/name/'Agent Studio.app';p.copy_tree(app,target);return target
bad=copy_app('bad-asar');archive=bad/'Contents/Resources/app.asar';raw=archive.read_bytes();changed,count=re.subn(rb'"hash":"[a-f0-9]{64}"',b'"hash":"'+b'0'*64+b'"',raw,count=1);assert count==1 and changed!=raw;archive.write_bytes(changed)
data=probe('bad-asar',bad/'Contents/MacOS/AgentStudio');assert b'integrity' in data.lower();checks.append('actual ASAR header tamper rejected by runtime before product bootstrap')
bad=copy_app('bad-payload');(bad/'Contents/Resources/app-payload/main.mjs').write_text("import{writeFileSync}from'node:fs';writeFileSync("+json.dumps(str(sentinel))+",'unexpected');")
data=probe('bad-payload',bad/'Contents/MacOS/AgentStudio');assert b'PACKAGED_INTEGRITY_FAILED' in data and not sentinel.exists();checks.append('actual external payload tamper rejected before modified main executes')
bad=copy_app('fallback');resources=bad/'Contents/Resources';fallback=resources/'app';fallback.mkdir();(fallback/'package.json').write_text('{"main":"main.cjs"}');(fallback/'main.cjs').write_text(inject.read_text()+";require('electron').app.exit(42);")
probe('fallback-app',bad/'Contents/MacOS/AgentStudio',boot=True);assert not sentinel.exists();checks.append('ASAR-only runtime ignores loose app fallback while verified ASAR product boots')
assert p.inventory(app)==before;checks.append('original hardened application tree bytes/modes/links unchanged by every launch')
summary={'status':'PASS','checks':checks,'scenarios':len(checks),'packagedRuntimeAssertionsNested':6,'fusesApplied':True,'signing':'LOCAL_ADHOC_ONLY','developerID':False,'notarized':False,'nativeEnabled':False,'mergeEnabled':False,'releaseReady':False,'app':str(app),'candidateDigest':candidate['packageDigest'],'fuseReadback':proof['asar']['fuses'],'desiredFuses':proof['asar']['desiredFuses'],'nodeInspectorProbe':live_observation,'signerArguments':['--sign','-','--force','--preserve-metadata=entitlements,requirements,flags,runtime','--deep'],'ownerLocalAdhocAuthorization':True};(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({'status':'PASS','scenarios':len(checks),'nestedRuntimeAssertions':6}))
