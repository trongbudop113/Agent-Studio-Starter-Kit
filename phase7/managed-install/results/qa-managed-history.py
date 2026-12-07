"""Independent receipt/schema/path unit fixtures; no runnable artifact/signing/network."""
from pathlib import Path
import importlib.util,sqlite3,tempfile,json,unittest,os
ROOT=Path(__file__).resolve().parents[3];spec=importlib.util.spec_from_file_location('managed',ROOT/'scripts/managed_install.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class HistoryQA(unittest.TestCase):
 def fixture(self):
  root=Path(tempfile.mkdtemp(prefix='agent-studio-qa-managed-history-',dir='/private/tmp'));manifest={'version':'1.0.0','asar':{'managedLifecycle':1}};raw=m.p.canonical(manifest);digest=m.p.sha(raw);at=root/'versions'/digest;at.mkdir(parents=True);(at/'candidate-manifest.json').write_bytes(raw)
  db=sqlite3.connect(':memory:');db.row_factory=sqlite3.Row;db.execute('CREATE TABLE receipts(generation INTEGER,operation_id TEXT,request_hash TEXT,body_json TEXT,body_hash TEXT)');receipt={'generation':1,'operationId':'synthetic-install','requestHash':m.p.sha(m.p.canonical({'action':'install','digest':digest,'expectedGeneration':0})),'action':'install','previousDigest':None,'currentDigest':digest,'version':'1.0.0','maxVersion':'1.0.0','journalSchema':22,'nativeEnabled':False,'mergeEnabled':False,'distributionReady':False};self.addCleanup(db.close);return root,db,receipt
 def insert(self,db,b):db.execute('INSERT INTO receipts VALUES(?,?,?,?,?)',(1,b['operationId'],b['requestHash'],m.p.canonical(b).decode(),m.p.sha(m.p.canonical(b))))
 def test_01_valid_receipt_and_manifest_binding(self):
  root,db,b=self.fixture();self.insert(db,b);self.assertEqual(m.history(db,root)[0]['generation'],1)
  path=root/'versions'/b['currentDigest']/'candidate-manifest.json';path.write_text('{"version":"9.0.0","asar":{"managedLifecycle":1}}')
  with self.assertRaises(ValueError):m.history(db,root)
 def test_02_rehashed_receipt_bool_generation_must_not_equal_sql_integer(self):
  root,db,b=self.fixture();b['generation']=True;self.insert(db,b)
  with self.assertRaises(ValueError):m.history(db,root)
 def test_03_sidecar_symlink_and_hardlink_denied(self):
  root,db,b=self.fixture();target=root/'synthetic';target.write_text('synthetic');path=root/'managed.sqlite';path.write_text('synthetic-db');(root/'managed.sqlite-journal').symlink_to(target)
  with self.assertRaises(ValueError):m.checked_db(path)
  (root/'managed.sqlite-journal').unlink();os.link(target,root/'managed.sqlite-wal')
  with self.assertRaises(ValueError):m.checked_db(path)
  self.assertEqual(target.read_text(),'synthetic')
 def test_04_invalid_request_fields_fail_before_any_connection(self):
  from unittest.mock import patch
  with patch.object(m,'connection',side_effect=AssertionError('MUST_NOT_OPEN')):
   for generation in [True,-1,'1']:
    with self.assertRaises(ValueError):m.activate('/private/tmp/agent-studio-synthetic',None,'a'*64,generation,'synthetic')
if __name__=='__main__':unittest.main(verbosity=2)
