"""ASAR bootstrap candidate, read-only verification and explicit pre-sign fuse plan.
Prepare/verify never modify a binary or sign. Explicit harden applies owner-approved
fuses and local adhoc signing only; no credentials or /Applications installation.
"""
from pathlib import Path
import importlib.util,subprocess,sys,json,os,shutil,plistlib,struct
ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('local_package',ROOT/'scripts/local_package.py');p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
def source_snapshot():
 # Enumerate only fixed host-owned source roots; never follow paths supplied by a package/SBOM.
 names=['package.json','package-lock.json']+[x.name for x in ROOT.glob('tsconfig*.json')]
 for top in ['apps','packages','scripts']:
  for at,dirs,files in os.walk(ROOT/top,followlinks=False):
   dirs[:]=sorted(d for d in dirs if d not in ['dist','node_modules','__pycache__','.git'] and not (Path(at)/d).is_symlink())
   for name in sorted(files):
    f=Path(at)/name
    if not name.endswith('.tsbuildinfo'):names.append(str(f.relative_to(ROOT)))
 if len(names)>1024:raise ValueError('CANDIDATE_SOURCE_LIMIT')
 return {name:p.sha(p.read_regular(ROOT/name,8*1024*1024)) for name in sorted(names)}
def sbom_inputs(sbom):
 allowed=set()
 for top in ['apps/desktop','packages']:
  for at,dirs,files in os.walk(ROOT/top,followlinks=False):
   dirs[:]=[d for d in dirs if d not in ['node_modules','__pycache__','.git'] and not (Path(at)/d).is_symlink()]
   for name in files:
    f=Path(at)/name
    if f.suffix in ['.mjs','.jsx','.js','.css','.html','.c']:allowed.add(str(f.relative_to(ROOT)))
 allowed.update(['scripts/local_package.py','scripts/build-package-payload.mjs','scripts/build-git-reader.mjs'])
 entries=sbom.get('sourceInputs')
 required={'apps/desktop/main.mjs','apps/desktop/preload.mjs','apps/desktop/renderer.jsx','apps/desktop/index.html','apps/desktop/style.css','apps/desktop/package-integrity.mjs','packages/studio/native/git-object-reader.c','scripts/local_package.py','scripts/build-package-payload.mjs','scripts/build-git-reader.mjs'}
 if not isinstance(entries,dict) or not required.issubset(entries) or not 10<=len(entries)<=256 or any(name not in allowed or not p.digest(value) for name,value in entries.items()):raise ValueError('CANDIDATE_SBOM_INPUTS_INVALID')
 # Check membership before any reads: no untrusted SBOM path is traversed.
 if any(p.sha(p.read_regular(ROOT/name,8*1024*1024))!=value for name,value in entries.items()):raise ValueError('CANDIDATE_SBOM_SOURCE_CHANGED')
 return entries
def inspect(app,payload_digest,version,operation='inspect'):
 r=subprocess.run([shutil.which('node'),str(ROOT/'scripts/asar-bootstrap.mjs'),operation,str(app),payload_digest,version],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=30)
 if r.returncode or len(r.stdout)>32768:raise ValueError('ASAR_INSPECTION_FAILED')
 return json.loads(r.stdout)
def _verify(root,expected,current_source):
 root=p.safe_root(root)
 if not p.digest(expected):raise ValueError('CANDIDATE_DIGEST_REQUIRED')
 if set(x.name for x in root.iterdir())!={'Agent Studio.app','candidate-manifest.json'}:raise ValueError('CANDIDATE_EXTRA_ROOT')
 raw=p.read_regular(root/'candidate-manifest.json',8*1024*1024)
 if p.sha(raw)!=expected:raise ValueError('CANDIDATE_MANIFEST_CHANGED')
 m=json.loads(raw)
 keys={'schemaVersion','kind','version','electronVersion','baseDigest','payloadDigest','asar','entries','distributionReady','nativeEnabled','mergeEnabled','signing','sourceInputs','sourceSnapshot','sbomSourceInputs'}
 if set(m)!=keys or m['schemaVersion']!=1 or m['kind'] not in ['asar-bootstrap-presign','asar-bootstrap-local-adhoc'] or not all(m[k] is False for k in ['distributionReady','nativeEnabled','mergeEnabled']) or m['signing']!=('LOCAL_ADHOC_ONLY' if m['kind']=='asar-bootstrap-local-adhoc' else 'NOT_PERFORMED') or not p.digest(m['baseDigest']) or not p.digest(m['payloadDigest']):raise ValueError('CANDIDATE_SCHEMA_INVALID')
 if current_source:
  source_names=['scripts/asar-bootstrap.mjs','scripts/prepare-hardened-package.py','apps/desktop/package-integrity.mjs','package-lock.json','apps/desktop/package.json']
  if m['sourceInputs']!={name:p.sha(p.read_regular(ROOT/name,8*1024*1024)) for name in source_names}:raise ValueError('CANDIDATE_SOURCE_CHANGED')
  if m['sourceSnapshot']!=source_snapshot():raise ValueError('CANDIDATE_SOURCE_SNAPSHOT_CHANGED')
 p.version(m['version']);p.version(m['electronVersion']);app=root/'Agent Studio.app'
 if p.inventory(app)!=m['entries']:raise ValueError('CANDIDATE_TREE_CHANGED')
 resources=app/'Contents/Resources';payload=resources/'app-payload'
 if os.path.lexists(resources/'app'):raise ValueError('CANDIDATE_FALLBACK_APP')
 if p.sha(p.read_regular(payload/'content-manifest.json',1048576))!=m['payloadDigest']:raise ValueError('CANDIDATE_PAYLOAD_CHANGED')
 if p.sha(p.read_regular(resources/'app.asar',1048576))!=m['asar']['asarSha256']:raise ValueError('CANDIDATE_ASAR_CHANGED')
 helper=p.read_regular(payload/'native/git-object-reader',1048576);hm=json.loads(p.read_regular(payload/'native/git-object-reader.manifest.json',4096))
 if len(helper)<32 or struct.unpack('<II',helper[:8])!=(0xfeedfacf,0x100000c) or hm.get('binarySha256')!=p.sha(helper) or hm.get('sourceSha256')!=m['sbomSourceInputs'].get('packages/studio/native/git-object-reader.c') or hm.get('platform')!='darwin' or hm.get('arch')!='arm64':raise ValueError('CANDIDATE_HELPER_CHANGED')
 sbom=json.loads(p.read_regular(payload/'SBOM.json',1048576))
 if sbom['electronVersion']!=m['electronVersion'] or sbom['lockSha256']!=(p.sha(p.read_regular(ROOT/'package-lock.json',4*1024*1024)) if current_source else m['sourceInputs'].get('package-lock.json')):raise ValueError('CANDIDATE_RUNTIME_CHANGED')
 if (sbom_inputs(sbom) if current_source else sbom.get('sourceInputs'))!=m['sbomSourceInputs']:raise ValueError('CANDIDATE_SBOM_RECEIPT_CHANGED')
 actual=inspect(app,m['payloadDigest'],m['version'])
 if actual!=m['asar']:raise ValueError('CANDIDATE_POLICY_CHANGED')
 if actual.get('managedLifecycle')==1 and actual.get('managedSourceSha256')!=m['sbomSourceInputs'].get('apps/desktop/managed-lifecycle.mjs'):raise ValueError('CANDIDATE_MANAGED_SOURCE_CHANGED')
 if m['kind']=='asar-bootstrap-local-adhoc':
  if not actual['fusePolicySatisfied']:raise ValueError('CANDIDATE_FUSES_NOT_APPLIED')
  r=subprocess.run(['/usr/bin/codesign','--verify','--deep','--strict',str(app)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=15)
  if r.returncode:raise ValueError('CANDIDATE_ADHOC_VERIFY_FAILED')
 info=plistlib.loads(p.read_regular(app/'Contents/Info.plist',1048576))
 if info.get('CFBundleIdentifier')!='dev.agentstudio.preview' or info.get('CFBundleExecutable')!='AgentStudio' or info.get('CFBundleShortVersionString')!=m['version']:raise ValueError('CANDIDATE_IDENTITY_CHANGED')
 if info.get('ElectronAsarIntegrity')!={'Resources/app.asar':{'algorithm':'SHA256','hash':actual['asarHeaderSha256']}}:raise ValueError('CANDIDATE_HEADER_PIN_CHANGED')
 # Invoke the production secondary verifier on the real payload, never on virtual ASAR stat metadata.
 code="import {verifyPackagedResources} from './apps/desktop/package-integrity.mjs';verifyPackagedResources(process.argv[1],process.argv[2]);"
 r=subprocess.run([shutil.which('node'),'--input-type=module','-e',code,str(payload),m['payloadDigest']],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=5)
 if r.returncode:raise ValueError('CANDIDATE_CONTENT_CHANGED')
 if p.inventory(app)!=m['entries']:raise ValueError('CANDIDATE_CHANGED_DURING_INSPECT')
 return m
def verify(root,expected):return _verify(root,expected,True)
def verify_artifact(root,expected):
 # Historical artifact qualification: external trusted digest; never read recorded source paths.
 m=_verify(root,expected,False)
 for key in ['sourceInputs','sourceSnapshot','sbomSourceInputs']:
  refs=m[key]
  if not isinstance(refs,dict) or not 1<=len(refs)<=1024 or any(not isinstance(name,str) or len(name)>512 or name.startswith('/') or '\\' in name or any(part in ['', '.', '..'] for part in name.split('/')) or not p.digest(value) for name,value in refs.items()):raise ValueError('CANDIDATE_PROVENANCE_FORMAT_INVALID')
 return m
def prepare(base,expected,output,managed=False):
 baseline=p.verify(base,expected);out=p.safe_root(p.write_scope(output),True);app=out/'Agent Studio.app';p.copy_tree(Path(base)/'Agent Studio.app',app)
 resources=app/'Contents/Resources';os.rename(resources/'app',resources/'app-payload')
 proof=inspect(app,baseline['payloadDigest'],baseline['version'],'prepare-managed' if managed else 'prepare')
 info=app/'Contents/Info.plist';data=plistlib.loads(info.read_bytes());data['ElectronAsarIntegrity']={'Resources/app.asar':{'algorithm':'SHA256','hash':proof['asarHeaderSha256']}};info.write_bytes(plistlib.dumps(data,sort_keys=True))
 sbom=json.loads(p.read_regular(resources/'app-payload/SBOM.json',1048576))
 m={'schemaVersion':1,'kind':'asar-bootstrap-presign','version':baseline['version'],'electronVersion':sbom['electronVersion'],'baseDigest':expected,'payloadDigest':baseline['payloadDigest'],'asar':proof,'entries':p.inventory(app),'distributionReady':False,'nativeEnabled':False,'mergeEnabled':False,'signing':'NOT_PERFORMED','sourceSnapshot':source_snapshot(),'sbomSourceInputs':sbom_inputs(sbom),'sourceInputs':{name:p.sha(p.read_regular(ROOT/name,8*1024*1024)) for name in ['scripts/asar-bootstrap.mjs','scripts/prepare-hardened-package.py','apps/desktop/package-integrity.mjs','package-lock.json','apps/desktop/package.json']}}
 raw=p.canonical(m);p.write_new(out/'candidate-manifest.json',m);digest=p.sha(raw);verify(out,digest)
 return {'root':str(out),'app':str(app),'packageDigest':digest,'payloadDigest':baseline['payloadDigest'],'version':baseline['version'],'fusePolicySatisfied':proof['fusePolicySatisfied'],'fusesModified':False,'signingPerformed':False,'releaseStatus':'BLOCKED'}
def harden(base,expected,output):
 # This operation is never called by prepare/build. It requires explicit owner-approved local signing.
 original=verify(base,expected)
 if original['kind']!='asar-bootstrap-presign':raise ValueError('CANDIDATE_ALREADY_HARDENED')
 out=p.safe_root(p.write_scope(output),True);app=out/'Agent Studio.app';p.copy_tree(Path(base)/'Agent Studio.app',app)
 # The plan lives outside the application; signing cannot modify its bytes.
 plan=out/'fuse-plan.json';p.write_new(plan,original['asar']['desiredFuses'])
 env={'PATH':str(Path(shutil.which('node')).parent)+':/usr/bin:/bin','HOME':str(out),'TMPDIR':'/private/tmp'}
 r=subprocess.run([shutil.which('node'),str(ROOT/'scripts/apply-local-fuses.mjs'),str(app),str(plan)],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=60)
 if r.returncode:raise ValueError('CANDIDATE_LOCAL_SIGN_FAILED')
 plan.unlink() # Only the script-created, fixed temporary plan; never remove bundle/state/user data.
 updated={**original,'kind':'asar-bootstrap-local-adhoc','signing':'LOCAL_ADHOC_ONLY','asar':inspect(app,original['payloadDigest'],original['version']),'entries':p.inventory(app)}
 p.write_new(out/'candidate-manifest.json',updated);digest=p.sha(p.canonical(updated));verify(out,digest)
 return {'root':str(out),'app':str(app),'packageDigest':digest,'payloadDigest':updated['payloadDigest'],'version':updated['version'],'fusePolicySatisfied':True,'fusesModified':True,'signingPerformed':'LOCAL_ADHOC_ONLY','releaseStatus':'BLOCKED'}
if __name__=='__main__':
 try:
  if sys.argv[1]=='prepare':result=prepare(*sys.argv[2:5])
  elif sys.argv[1]=='prepare-managed':result=prepare(*sys.argv[2:5],managed=True)
  elif sys.argv[1]=='harden':result=harden(*sys.argv[2:5])
  elif sys.argv[1]=='verify':m=verify(*sys.argv[2:4]);result={'status':'PASS','version':m['version'],'fusePolicySatisfied':m['asar']['fusePolicySatisfied'],'releaseStatus':'BLOCKED'}
  else:raise ValueError('CANDIDATE_OPERATION_INVALID')
  print(json.dumps(result,sort_keys=True))
 except Exception as e:print(json.dumps({'status':'FAIL','reason':str(e)}));sys.exit(1)
