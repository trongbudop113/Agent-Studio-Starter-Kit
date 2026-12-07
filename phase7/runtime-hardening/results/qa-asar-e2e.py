"""Fresh ASAR pre-sign only: never calls harden/flipFuses/codesign signing."""
from pathlib import Path
import sys,json,subprocess,tempfile,importlib.util,plistlib
ROOT=Path(__file__).resolve().parents[3];out=Path(sys.argv[1]);out.mkdir(exist_ok=False)
spec=importlib.util.spec_from_file_location('h',ROOT/'scripts/prepare-hardened-package.py');h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
build=json.loads(Path(sys.argv[2]).read_text())['a'];candidate=h.prepare(build['root'],build['packageDigest'],ROOT/'phase7/local-release/artifacts/qa-hardening-asar-presign');(out/'candidate.json').write_text(json.dumps(candidate,indent=2)+'\n')
m=h.verify(candidate['root'],candidate['packageDigest']);assert not candidate['fusesModified'] and not candidate['signingPerformed'] and not m['asar']['fusePolicySatisfied']
fixture=Path(tempfile.mkdtemp(prefix='agent-studio-qa-asar-runtime-',dir='/private/tmp'));config=fixture/'fixture.json';node='node'
p=subprocess.run([node,'scripts/packaged-desktop-seed.mjs',str(config),str(fixture)],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=20);(out/'seed.log').write_bytes(p.stdout);assert p.returncode==0
c=json.loads(config.read_text());c.update({'version':candidate['version'],'payloadDigest':candidate['payloadDigest']});config.write_text(json.dumps(c));app=Path(candidate['app']);p=subprocess.run([node,'scripts/test-packaged-app.mjs',str(app/'Contents/MacOS/AgentStudio'),str(config),str(out/'runtime')],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=50);(out/'runtime.log').write_bytes(p.stdout);assert p.returncode==0
runtime=json.loads((out/'runtime/summary.json').read_text());assert runtime['status']=='PASS' and len(runtime['checks'])==6
negatives=[]
def mutation(name,mutate,expect):
 target=ROOT/'phase7/local-release/artifacts'/('qa-asar-negative-'+name);h.p.copy_tree(candidate['root'],target);manifest=json.loads((target/'candidate-manifest.json').read_text());mutate(target,manifest);manifest['entries']=h.p.inventory(target/'Agent Studio.app');raw=h.p.canonical(manifest);(target/'candidate-manifest.json').write_bytes(raw)
 try:h.verify(target,h.p.sha(raw));raise AssertionError('UNSAFE_CANDIDATE_ACCEPTED')
 except ValueError as e:
  assert str(e)==expect,(name,str(e));negatives.append({'name':name,'reason':str(e)})
def header(root,m):
 path=root/'Agent Studio.app/Contents/Info.plist';info=plistlib.loads(path.read_bytes());info['ElectronAsarIntegrity']['Resources/app.asar']['hash']='a'*64;path.write_bytes(plistlib.dumps(info,sort_keys=True))
mutation('header',header,'CANDIDATE_HEADER_PIN_CHANGED')
mutation('fallback',lambda root,m:(root/'Agent Studio.app/Contents/Resources/app').mkdir(),'CANDIDATE_FALLBACK_APP')
mutation('asar',lambda root,m:(root/'Agent Studio.app/Contents/Resources/app.asar').write_bytes(b'synthetic corrupt archive'),'CANDIDATE_ASAR_CHANGED')
h.verify(candidate['root'],candidate['packageDigest']);summary={'status':'PASS','candidate':candidate,'runtimeChecks':6,'actualCandidateNegatives':negatives,'negativeCount':len(negatives),'electronVersion':m['electronVersion'],'sourceSnapshotRefs':len(m['sourceSnapshot']),'sbomSourceRefs':len(m['sbomSourceInputs']),'fusesModified':False,'signingPerformed':False,'networkExternalUsed':False,'testOnlyLoopbackCDP':True,'releaseStatus':'BLOCKED'};(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({'status':'PASS','runtimeChecks':6,'negativeCount':3}))
