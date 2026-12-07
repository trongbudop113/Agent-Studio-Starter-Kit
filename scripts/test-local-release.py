"""One-shot local production-package reproducibility/install/update/rollback E2E."""
from pathlib import Path
import tempfile,subprocess,sys,json,shutil,importlib.util,os,hashlib
ROOT=Path(__file__).resolve().parent.parent;spec=importlib.util.spec_from_file_location('package',ROOT/'scripts/local_package.py');p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=False);artifacts=ROOT/'phase7/local-release/artifacts'/sys.argv[2];artifacts.mkdir(mode=0o700,exist_ok=False)
node=shutil.which('node');records=[]
def run(name,args,expected=0,timeout=60):
 result=subprocess.run(args,cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout);(out/(name+'.log')).write_bytes(result.stdout);assert result.returncode==expected,(name,result.returncode);return result
a=p.build(artifacts/'v1-a','0.1.0');b=p.build(artifacts/'v1-b','0.1.0');assert a['packageDigest']==b['packageDigest'] and a['payloadDigest']==b['payloadDigest'];records.append('same-source/toolchain double build byte/mode/link manifest reproducibility')
v2=p.build(artifacts/'v2','0.1.1');(out/'builds.json').write_text(json.dumps({'a':a,'b':b,'v2':v2},indent=2)+'\n')
sandbox=Path(tempfile.mkdtemp(prefix='agent-studio-install-e2e-',dir='/private/tmp'));fixture=sandbox/'fixture.json';run('seed',[node,'scripts/packaged-desktop-seed.mjs',str(fixture),str(sandbox)])
config=json.loads(fixture.read_text());install=sandbox/'installation'
# Snapshot externally scoped journal facts through existing runtime, not raw file bytes/WAL.
snapshot_code="import {SQLiteExecutionJournal} from '@agent-studio/database';const j=new SQLiteExecutionJournal(process.argv[1]);console.log(JSON.stringify({run:j.workflows.get(process.argv[2]),pin:j.rules.execution(process.argv[3])}));j.close();"
def facts():return run('state-snapshot-'+str(len(records)),[node,'--input-type=module','-e',snapshot_code,config['directory'],config['runId'],config['executionId']]).stdout.strip()
before=facts();installed=p.activate(install,a['root'],a['packageDigest'],0,'fresh-install');assert p.current(install)['receipt']==installed;records.append('fresh local install selects exact verified package with CAS generation1')
def launch(name,build):
 selected=p.current(install);c={**config,'version':build['version'],'payloadDigest':build['payloadDigest']};cfg=sandbox/(name+'.json');cfg.write_text(json.dumps(c));runtime=out/name;run(name,[node,'scripts/test-packaged-app.mjs',str(Path(selected['app'])/'Contents/MacOS/AgentStudio'),str(cfg),str(runtime)],timeout=50);summary=json.loads((runtime/'summary.json').read_text());assert summary['status']=='PASS' and len(summary['checks'])==6
launch('installed-v1',a);records.append('six actual packaged v1 main/renderer/security checks from installed bundle')
assert facts()==before
upgraded=p.activate(install,v2['root'],v2['packageDigest'],1,'upgrade');assert upgraded['generation']==2;launch('updated-v2',v2);assert facts()==before;records.append('update to v2 and six actual packaged checks preserve external task/context/rule pins')
try:p.activate(install,a['root'],a['packageDigest'],2,'silent-downgrade');raise AssertionError('DOWNGRADE_ACCEPTED')
except ValueError as e:assert str(e)=='INSTALL_DOWNGRADE_DENIED'
assert p.current(install)['receipt']['generation']==2;records.append('implicit downgrade denied without changing active generation')
rolled=p.activate(install,None,a['packageDigest'],2,'explicit-rollback','rollback');assert rolled['generation']==3;launch('rolled-back-v1',a);assert facts()==before;records.append('explicit prior-version rollback and six packaged checks preserve external state')
assert p.activate(install,v2['root'],v2['packageDigest'],1,'upgrade')==upgraded and p.current(install)['receipt']['generation']==3;records.append('historical idempotent replay never changes current rollback pointer')
# Verify helper is a real executable from the installed bundle; invalid argv cannot access any project.
helper=Path(p.current(install)['app'])/'Contents/Resources/app/native/git-object-reader';probe=subprocess.run([str(helper)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=2);assert probe.returncode!=0 and not probe.stdout;records.append('packaged Mach-O helper executes and rejects invalid argv without output')
for build in [a,b,v2]:
 m=p.verify(build['root'],build['packageDigest']);assert not any(name.endswith(('.sqlite','.sqlite-wal','.sqlite-shm','.env','auth.json')) or 'private-profile' in name for name in m['entries']);assert m['distributionReady'] is False
records.append('final exact tree checks keep bundle free of app state/credentials and release disabled')
tamper=sandbox/'tampered-app';p.copy_tree(Path(a['app']),tamper)
main_file=tamper/'Contents/Resources/app/main.mjs';main_file.write_text("import {writeFileSync} from 'node:fs';writeFileSync(process.env.HOME+'/tampered-main-executed','unexpected');")
environment={'PATH':'/usr/bin:/bin','HOME':config['home'],'TMPDIR':config['tmp']}
reject=subprocess.run([str(tamper/'Contents/MacOS/AgentStudio')],env=environment,cwd=config['emptyCwd'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=10)
(out/'tampered-boot.log').write_bytes(reject.stdout)
assert reject.returncode==1 and b'PACKAGED_INTEGRITY_FAILED' in reject.stdout and b'packaged-bootstrap-verified' not in reject.stdout and not (Path(config['home'])/'tampered-main-executed').exists()
records.append('actual tampered bundle refuses startup before modified product main can execute')
summary={'status':'PASS','checks':records,'packageChecks':len(records),'packagedRuntimeChecks':18,'sameHostToolchainReproducible':True,'networkExternalUsed':False,'testOnlyLoopbackCDP':True,'realSigningNotarizationPerformed':False,'nativeEnabled':False,'mergeEnabled':False,'distributionReady':False,'builds':{'a':a,'b':b,'v2':v2},'sandbox':str(sandbox),'stateFactsSha256':hashlib.sha256(before).hexdigest()}
(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({'status':'PASS','packageChecks':len(records),'packagedRuntimeChecks':18,'app':a['app']}))
