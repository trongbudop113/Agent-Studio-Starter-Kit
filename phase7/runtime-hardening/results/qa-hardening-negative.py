"""Independent focused tests: synthetic source/ZIP fixtures, no network/binary patch/signing."""
from pathlib import Path
import importlib.util,tempfile,unittest,hashlib,json,os,runpy,sys,zipfile,io,contextlib
from unittest.mock import patch
REPO=Path(__file__).resolve().parents[3]
spec=importlib.util.spec_from_file_location('hardening',REPO/'scripts/prepare-hardened-package.py');h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
REQUIRED={'apps/desktop/main.mjs','apps/desktop/preload.mjs','apps/desktop/renderer.jsx','apps/desktop/index.html','apps/desktop/style.css','apps/desktop/package-integrity.mjs','packages/studio/native/git-object-reader.c','scripts/local_package.py','scripts/build-package-payload.mjs','scripts/build-git-reader.mjs'}
class HardeningQA(unittest.TestCase):
 def setUp(self):
  self.root=Path(tempfile.mkdtemp(prefix='agent-studio-cold-qa-source-',dir='/private/tmp'));self.original=h.ROOT;h.ROOT=self.root;self.addCleanup(setattr,h,'ROOT',self.original)
  for rel in REQUIRED|{'package.json','package-lock.json','tsconfig.json','scripts/prepare-hardened-package.py','scripts/asar-bootstrap.mjs','apps/desktop/package.json'}:
   p=self.root/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('synthetic source '+rel)
 def sbom(self):return {'sourceInputs':{n:h.p.sha((self.root/n).read_bytes()) for n in REQUIRED}}
 def test_01_valid_sbom_and_snapshot_drift(self):
  self.assertEqual(h.sbom_inputs(self.sbom()),self.sbom()['sourceInputs']);before=h.source_snapshot();(self.root/'apps/desktop/main.mjs').write_text('changed synthetic');self.assertNotEqual(h.source_snapshot(),before)
  self.assertTrue(all(not name.startswith('/') and '..' not in name.split('/') for name in before))
 def test_02_package_supplied_paths_rejected_before_any_read(self):
  for key in ['/synthetic-unapproved','../synthetic-unapproved','apps/desktop/../../outside','apps/desktop/fixture.data']:
   s=self.sbom();s['sourceInputs'][key]='a'*64
   with patch.object(h.p,'read_regular',side_effect=AssertionError('MUST_NOT_READ')):
    with self.assertRaisesRegex(ValueError,'INPUTS_INVALID'):h.sbom_inputs(s)
 def test_03_missing_required_hash_mismatch_and_limit(self):
  s=self.sbom();s['sourceInputs'].pop('apps/desktop/main.mjs')
  with self.assertRaises(ValueError):h.sbom_inputs(s)
  s=self.sbom();s['sourceInputs']['apps/desktop/main.mjs']='a'*64
  with self.assertRaisesRegex(ValueError,'SOURCE_CHANGED'):h.sbom_inputs(s)
  s=self.sbom();s['sourceInputs'].update({str(i):'a'*64 for i in range(257)})
  with self.assertRaises(ValueError):h.sbom_inputs(s)
 def test_04_source_symlink_and_hardlink_rejected(self):
  target=self.root/'synthetic';target.write_text('synthetic');file=self.root/'apps/desktop/main.mjs';file.unlink();file.symlink_to(target)
  with self.assertRaises(ValueError):h.source_snapshot()
  file.unlink();os.link(target,file)
  with self.assertRaises(ValueError):h.source_snapshot()
 def test_05_snapshot_excludes_build_dependency_and_test_dirs(self):
  before=h.source_snapshot()
  for rel in ['apps/desktop/dist/a.js','packages/example/node_modules/a.js','scripts/__pycache__/a.pyc','tests/synthetic.ts']:
   p=self.root/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('synthetic excluded')
  self.assertEqual(h.source_snapshot(),before)
 def zip_case(self,entries,checksum=True):
  root=Path(tempfile.mkdtemp(prefix='agent-studio-cold-qa-zip-',dir='/private/tmp'));pkg=root/'node_modules/electron';pkg.mkdir(parents=True);(pkg/'package.json').write_text('{"version":"45.6.1"}')
  b=io.BytesIO()
  with zipfile.ZipFile(b,'w') as z:
   for name,content,mode in entries:
    info=zipfile.ZipInfo(name);info.external_attr=mode<<16;z.writestr(info,content)
  data=b.getvalue();(pkg/'checksums.json').write_text(json.dumps({'electron-v45.6.1-darwin-arm64.zip':hashlib.sha256(data).hexdigest() if checksum else 'a'*64}))
  with patch.object(sys,'argv',['install-electron-dist.py',str(root)]),patch('urllib.request.urlopen',return_value=io.BytesIO(data)),contextlib.redirect_stdout(io.StringIO()):
   try:runpy.run_path(str(REPO/'scripts/install-electron-dist.py'),run_name='__main__');return root,None
   except Exception as e:return root,e
 def test_06_zip_checksum_mismatch_no_activation(self):
  root,error=self.zip_case([('synthetic','data',0o100644)],False);self.assertEqual(str(error),'ELECTRON_CHECKSUM_MISMATCH');self.assertFalse((root/'node_modules/electron/dist').exists())
 def test_07_zip_traversal_absolute_and_special_denied(self):
  for name,mode in [('../synthetic',0o100644),('/synthetic',0o100644),('a\\b',0o100644),('fifo',0o010600)]:
   root,error=self.zip_case([(name,'synthetic',mode)]);self.assertIsInstance(error,ValueError);self.assertFalse((root/'node_modules/electron/dist').exists())
 def test_08_zip_symlink_escape_cycle_and_alias_parent_denied(self):
  for entries in [[('a','../../synthetic',0o120777)],[('a','b',0o120777),('b','a',0o120777)],[('real/','',0o040755),('link','real',0o120777),('link/file','synthetic',0o100644)]]:
   root,error=self.zip_case(entries);self.assertIsInstance(error,ValueError);self.assertFalse((root/'node_modules/electron/dist').exists())
 def test_09_zip_valid_format_activation_never_executes_binary(self):
  root,error=self.zip_case([('version','45.6.1',0o100644),('Electron.app/','',0o040755),('Electron.app/Contents/','',0o040755),('Electron.app/Contents/MacOS/','',0o040755),('Electron.app/Contents/MacOS/Electron','synthetic-not-executable-proof',0o100755)]);self.assertIsNone(error);self.assertEqual((root/'node_modules/electron/path.txt').read_text(),'Electron.app/Contents/MacOS/Electron')
 def candidate(self):
  root=self.root/'candidate';root.mkdir();(root/'Agent Studio.app').mkdir()
  source_names=['scripts/asar-bootstrap.mjs','scripts/prepare-hardened-package.py','apps/desktop/package-integrity.mjs','package-lock.json','apps/desktop/package.json']
  m={'schemaVersion':1,'kind':'asar-bootstrap-presign','version':'0.1.0','electronVersion':'45.6.1','baseDigest':'a'*64,'payloadDigest':'b'*64,'asar':{},'entries':{},'distributionReady':False,'nativeEnabled':False,'mergeEnabled':False,'signing':'NOT_PERFORMED','sourceInputs':{n:h.p.sha((self.root/n).read_bytes()) for n in source_names},'sourceSnapshot':h.source_snapshot(),'sbomSourceInputs':self.sbom()['sourceInputs']};return root,m
 def test_10_rehashed_candidate_snapshot_drift_denied(self):
  root,m=self.candidate();(self.root/'apps/desktop/main.mjs').write_text('new synthetic source');raw=h.p.canonical(m);(root/'candidate-manifest.json').write_bytes(raw)
  with self.assertRaisesRegex(ValueError,'SOURCE_SNAPSHOT_CHANGED'):h.verify(root,h.p.sha(raw))
 def test_11_untrusted_candidate_source_path_or_privilege_denied(self):
  root,m=self.candidate();m['sourceInputs']['../synthetic']='a'*64;raw=h.p.canonical(m);(root/'candidate-manifest.json').write_bytes(raw)
  with self.assertRaisesRegex(ValueError,'SOURCE_CHANGED'):h.verify(root,h.p.sha(raw))
  del m['sourceInputs']['../synthetic'];m['nativeEnabled']=True;raw=h.p.canonical(m);(root/'candidate-manifest.json').write_bytes(raw)
  with self.assertRaisesRegex(ValueError,'SCHEMA_INVALID'):h.verify(root,h.p.sha(raw))
 def test_12_verify_fixed_source_symlink_denied_before_snapshot(self):
  root,m=self.candidate();fixed=self.root/'apps/desktop/package-integrity.mjs';target=self.root/'synthetic-source-target';target.write_bytes(fixed.read_bytes());fixed.unlink();fixed.symlink_to(target);raw=h.p.canonical(m);(root/'candidate-manifest.json').write_bytes(raw)
  with patch.object(h,'source_snapshot',side_effect=AssertionError('MUST_NOT_REACH_SNAPSHOT')):
   with self.assertRaisesRegex(ValueError,'PACKAGE_FILE_DENIED'):h.verify(root,h.p.sha(raw))
if __name__=='__main__':unittest.main(verbosity=2)
