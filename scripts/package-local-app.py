"""Owner-requested Agent Studio Phase10 local bundle; no install, upload or DeveloperID."""
from pathlib import Path
import sys,importlib.util,plistlib,shutil,json,tempfile
ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('hardened',ROOT/'scripts/prepare-hardened-package.py')
h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h);p=h.p

def build(output,version='0.10.2'):
 out=p.write_scope(output)
 if not str(out).startswith('/private/tmp/agent-studio-') or out.exists():raise ValueError('LOCAL_APP_OUTPUT_SCOPE')
 out=p.safe_root(out,True)
 base=p.build(out/'base',version,'local-phase10')
 app=Path(base['app']);info=app/'Contents/Info.plist';value=plistlib.loads(info.read_bytes())
 value.update({'CFBundleName':'Agent Studio','CFBundleDisplayName':'Agent Studio','CFBundleIconFile':'AgentStudio.icns','LSApplicationCategoryType':'public.app-category.developer-tools','CFBundleLocalizations':['vi','en']})
 value.pop('CFBundleIconName',None);info.write_bytes(plistlib.dumps(value,sort_keys=True))
 icon=ROOT/'apps/desktop/assets/AgentStudio.icns';p.read_regular(icon,4*1024*1024);shutil.copyfile(icon,app/'Contents/Resources/AgentStudio.icns')
 # Branding happens before the final tree manifest/ASAR/fuse/signature seals.
 m=json.loads((out/'base/bundle-manifest.json').read_bytes());m['entries']=p.inventory(app)
 p.write_new(out/'base/bundle-manifest.json',m);digest=p.sha(p.canonical(m))
 receipt=json.loads((out/'base/release.json').read_bytes());receipt['packageDigest']=digest;p.write_new(out/'base/release.json',receipt)
 p.verify(out/'base',digest)
 prepared=h.prepare(str(out/'base'),digest,str(out/'prepared'))
 final=h.harden(prepared['root'],prepared['packageDigest'],str(out/'hardened'))
 manifest=json.loads((Path(final['root'])/'candidate-manifest.json').read_bytes())
 result={**final,'name':'Agent Studio','phase':10,'personalCodex':'interactive-readonly','iconSha256':p.sha(icon.read_bytes()),'localDataDirectoryName':'Agent Studio Local Phase 10','bootstrap':'standalone-unmanaged','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'brandingSource':'apps/desktop/assets/agent-studio.svg','sourceSnapshotFiles':len(manifest['sourceSnapshot'])}
 p.write_new(out/'build-result.json',result)
 return result

if __name__=='__main__':
 try:print(json.dumps(build(sys.argv[1]),sort_keys=True))
 except Exception as e:print(json.dumps({'status':'FAIL','reason':str(e)}));sys.exit(1)
