"""Independent synthetic format/transaction tests; never a runnable app or signing proof."""
import importlib.util, pathlib,tempfile,os,json,plistlib,struct,sqlite3,unittest,sys
ROOT=pathlib.Path(__file__).resolve().parents[3]
spec=importlib.util.spec_from_file_location('local_package',ROOT/'scripts/local_package.py');p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
class PackageQA(unittest.TestCase):
 def setUp(self):self.root=pathlib.Path(tempfile.mkdtemp(prefix='agent-studio-qa-package-',dir='/private/tmp'));self.addCleanup(lambda:None)
 def fixture(self,name='candidate',ver='1.0.0'):
  root=self.root/name;payload=root/'Agent Studio.app/Contents/Resources/app';payload.mkdir(parents=True)
  files=['main.mjs','package-integrity.mjs','SBOM.json','NOTICE.txt','dist/index.html','dist/renderer.js','dist/style.css','dist/preload.cjs']
  for f in files:
   at=payload/f;at.parent.mkdir(exist_ok=True);at.write_text('synthetic')
  (payload/'native').mkdir();helper=struct.pack('<II',0xfeedfacf,0x100000c)+bytes(24);(payload/'native/git-object-reader').write_bytes(helper)
  (payload/'native/git-object-reader.manifest.json').write_bytes(p.canonical({'binarySha256':p.sha(helper),'sourceSha256':'a'*64,'platform':'darwin','arch':'arm64'}))
  (payload/'package.json').write_bytes(p.canonical({'name':'agent-studio','productName':'Agent Studio','version':ver,'type':'module','main':'entry.mjs','private':True}))
  exe=root/'Agent Studio.app/Contents/MacOS';exe.mkdir();(exe/'AgentStudio').write_bytes(struct.pack('<II',0xfeedfacf,0x100000c)+bytes(24))
  (root/'Agent Studio.app/Contents/Info.plist').write_bytes(plistlib.dumps({'CFBundleIdentifier':'dev.agentstudio.preview','CFBundleShortVersionString':ver,'CFBundleExecutable':'AgentStudio'}))
  own=p.inventory(payload);cm={'schemaVersion':1,'version':ver,'files':{f:{k:r[k] for k in ['mode','size','sha256']} for f,r in own.items() if r['kind']=='file'}};raw=p.canonical(cm);(payload/'content-manifest.json').write_bytes(raw);(payload/'entry.mjs').write_text('synthetic entry, not executable')
  m={'schemaVersion':1,'version':ver,'platform':'darwin','arch':'arm64','journalSchema':22,'nativeEnabled':False,'mergeEnabled':False,'distributionReady':False,'payloadDigest':p.sha(raw),'entries':p.inventory(root/'Agent Studio.app')};raw=p.canonical(m);digest=p.sha(raw);(root/'bundle-manifest.json').write_bytes(raw);(root/'release.json').write_bytes(p.canonical({'schemaVersion':1,'version':ver,'packageDigest':digest,'payloadDigest':m['payloadDigest'],'signing':'NOT_DEVELOPER_ID_SIGNED_OR_NOTARIZED','distributionReady':False}));return root,digest
 def test_01_exact_tree_tamper(self):
  root,h=self.fixture();self.assertEqual(p.verify(root,h)['version'],'1.0.0');(root/'Agent Studio.app/extra').write_text('extra')
  with self.assertRaises(ValueError):p.verify(root,h)
 def test_02_links_and_special(self):
  for kind in ['symlink','hardlink','fifo']:
   at=self.root/kind;at.mkdir();outside=self.root/(kind+'-synthetic');outside.write_text('synthetic')
   if kind=='symlink':(at/'x').symlink_to(outside)
   elif kind=='hardlink':os.link(outside,at/'x')
   else:os.mkfifo(at/'x')
   with self.assertRaises(ValueError):p.inventory(at)
 def test_03_internal_cycle(self):
  (self.root/'a').symlink_to('b');(self.root/'b').symlink_to('a')
  with self.assertRaisesRegex(ValueError,'CYCLE'):p.inventory(self.root)
 def test_04_write_scope(self):
  with self.assertRaises(ValueError):p.write_scope('/private/tmp/unapproved-target')
 def test_05_replay_conflict_and_cas(self):
  root,h=self.fixture();install=self.root/'install';a=p.activate(install,root,h,0,'one');self.assertEqual(p.activate(install,root,h,0,'one'),a)
  with self.assertRaisesRegex(ValueError,'CONFLICT'):p.activate(install,root,h,1,'one')
  with self.assertRaisesRegex(ValueError,'GENERATION'):p.activate(install,root,h,0,'two')
 def test_06_update_rollback_and_downgrade(self):
  a,ha=self.fixture('a');b,hb=self.fixture('b','1.0.1');install=self.root/'install';p.activate(install,a,ha,0,'one');p.activate(install,b,hb,1,'two');r=p.activate(install,None,ha,2,'rollback','rollback');self.assertEqual(r['currentDigest'],ha)
  with self.assertRaisesRegex(ValueError,'DOWNGRADE'):p.activate(install,b,hb,3,'three')
 def test_07_atomic_sql_fault(self):
  root,h=self.fixture();install=self.root/'install';install.mkdir();db=p.catalog(install);db.execute("CREATE TRIGGER qa_fault BEFORE INSERT ON installs BEGIN SELECT RAISE(ABORT,'QA_FAULT');END");db.close()
  with self.assertRaises(sqlite3.DatabaseError):p.activate(install,root,h,0,'one')
  with self.assertRaisesRegex(ValueError,'EMPTY'):p.current(install)
 def test_08_rehashed_receipt_version_must_match_bundle(self):
  root,h=self.fixture();install=self.root/'install';p.activate(install,root,h,0,'one');db=sqlite3.connect(install/'install.sqlite');db.execute('DROP TRIGGER installs_no_update');body=json.loads(db.execute('SELECT body_json FROM installs').fetchone()[0]);body['version']=body['maxVersion']='9.0.0';db.execute('UPDATE installs SET body_json=?,body_hash=?',(p.canonical(body).decode(),p.sha(p.canonical(body))));db.commit();db.close()
  with self.assertRaises(ValueError):p.current(install)
 def test_09_parent_alias_rejects_before_creation(self):
  outside=self.root/'outside';outside.mkdir();alias=self.root/'alias';alias.symlink_to(outside,target_is_directory=True)
  with self.assertRaises(ValueError):p.safe_root(alias/'created',True)
  self.assertFalse((outside/'created').exists(),'rejected path must not create through symlink parent')
 def test_10_sidecar_alias_rejected_without_outside_change(self):
  install=self.root/'install';install.mkdir();db=p.catalog(install);db.close();outside=self.root/'outside-sentinel';outside.write_bytes(b'SYNTHETIC_SENTINEL');wal=install/'install.sqlite-wal';wal.unlink(missing_ok=True);wal.symlink_to(outside)
  with self.assertRaises(ValueError):p.catalog(install)
  self.assertEqual(outside.read_bytes(),b'SYNTHETIC_SENTINEL')
 def test_11_copy_alias_parent_no_mutation(self):
  source=self.root/'source';source.mkdir();(source/'data').write_text('synthetic');outside=self.root/'outside';outside.mkdir();alias=self.root/'alias';alias.symlink_to(outside,target_is_directory=True)
  with self.assertRaises(ValueError):p.copy_tree(source,alias/'created')
  self.assertFalse((outside/'created').exists())
 def test_12_bundle_tamper_blocks_replay_and_current(self):
  root,h=self.fixture();install=self.root/'install';p.activate(install,root,h,0,'one');data=install/'versions'/h/'Agent Studio.app/Contents/Resources/app/main.mjs';data.write_text('tampered')
  with self.assertRaises(ValueError):p.current(install)
  with self.assertRaises(ValueError):p.activate(install,root,h,0,'one')
if __name__=='__main__':unittest.main(verbosity=2)
