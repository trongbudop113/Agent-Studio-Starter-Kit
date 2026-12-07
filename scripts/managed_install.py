"""Local managed UI installation. Never kills workers, migrates state or enables native/merge.
Private scratch roots only; SQLite shared/exclusive locks are mandatory for managed apps.
"""
from pathlib import Path
import importlib.util,sqlite3,json,os,sys,re,uuid,stat,subprocess,shutil
ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('hardened',ROOT/'scripts/prepare-hardened-package.py');h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h);p=h.p
ID=re.compile(r'[A-Za-z0-9][A-Za-z0-9._-]{0,127}')
def checked_db(path):
 path=Path(path)
 for at in [path,Path(str(path)+'-wal'),Path(str(path)+'-shm'),Path(str(path)+'-journal')]:
  if os.path.lexists(at):
   s=at.lstat()
   if not stat.S_ISREG(s.st_mode) or s.st_nlink!=1 or s.st_uid!=os.getuid() or s.st_mode&0o022:raise ValueError('MANAGED_DB_DENIED')
 return path

def state_identity(directory,quiescent=False):
 directory=p.safe_root(directory);s=directory.stat()
 if s.st_mode&0o077:raise ValueError('MANAGED_STATE_DENIED')
 file=checked_db(directory/'execution.sqlite')
 if not file.is_file():raise ValueError('MANAGED_STATE_NOT_INITIALIZED')
 result=subprocess.run([shutil.which('node'),str(ROOT/'scripts/managed-state.mjs'),str(directory),'quiescent' if quiescent else 'read'],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=5)
 if result.returncode or len(result.stdout)>8192:raise ValueError('MANAGED_STATE_PREFLIGHT_DENIED')
 observed=json.loads(result.stdout)
 expected={'state_path':str(directory),'state_dev':str(s.st_dev),'state_ino':str(s.st_ino),'journal_schema':22}
 if observed!=expected:raise ValueError('MANAGED_STATE_CHANGED')
 if directory.stat().st_ino!=s.st_ino or directory.stat().st_dev!=s.st_dev:raise ValueError('MANAGED_STATE_CHANGED')
 return {'state_path':str(directory),'state_dev':str(s.st_dev),'state_ino':str(s.st_ino),'journal_schema':22}

def initialize(root,state):
 identity=state_identity(state,True);root=p.write_scope(root)
 if not root.exists():p.safe_root(root,True)
 root=p.safe_root(root)
 if root.stat().st_mode&0o077:raise ValueError('MANAGED_ROOT_DENIED')
 file=root/'managed.sqlite';checked_db(file)
 fd=os.open(file,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600);os.close(fd)
 db=sqlite3.connect(file,timeout=0)
 try:
  db.executescript("""PRAGMA journal_mode=DELETE;PRAGMA synchronous=FULL;PRAGMA fullfsync=ON;BEGIN EXCLUSIVE;
  CREATE TABLE settings(singleton INTEGER PRIMARY KEY CHECK(singleton=1),state_path TEXT NOT NULL,state_dev TEXT NOT NULL,state_ino TEXT NOT NULL,journal_schema INTEGER NOT NULL CHECK(journal_schema=22));
  CREATE TABLE receipts(generation INTEGER PRIMARY KEY,operation_id TEXT UNIQUE NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL);
  CREATE TRIGGER settings_no_update BEFORE UPDATE ON settings BEGIN SELECT RAISE(ABORT,'IMMUTABLE_SETTINGS');END;
  CREATE TRIGGER settings_no_delete BEFORE DELETE ON settings BEGIN SELECT RAISE(ABORT,'IMMUTABLE_SETTINGS');END;
  CREATE TRIGGER receipts_no_update BEFORE UPDATE ON receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RECEIPT');END;
  CREATE TRIGGER receipts_no_delete BEFORE DELETE ON receipts BEGIN SELECT RAISE(ABORT,'IMMUTABLE_RECEIPT');END;
  PRAGMA user_version=1;""")
  db.execute('INSERT INTO settings VALUES(1,?,?,?,?)',tuple(identity[k] for k in ['state_path','state_dev','state_ino','journal_schema']));db.commit()
 finally:db.close()
 (root/'versions').mkdir(mode=0o700);return {'status':'PASS','schema':1,'journalSchema':22,'nativeEnabled':False,'mergeEnabled':False,'releaseReady':False}

def connection(root,exclusive=False):
 root=p.safe_root(root)
 if root.stat().st_mode&0o077:raise ValueError('MANAGED_ROOT_DENIED')
 file=checked_db(root/'managed.sqlite')
 if not file.is_file() or file.stat().st_size>16*1024*1024:raise ValueError('MANAGED_NOT_INITIALIZED')
 db=sqlite3.connect(file,timeout=0);db.row_factory=sqlite3.Row
 try:
  if db.execute('PRAGMA user_version').fetchone()[0]!=1 or db.execute('PRAGMA journal_mode').fetchone()[0]!='delete':raise ValueError('MANAGED_CATALOG_UNSUPPORTED')
  db.execute('PRAGMA synchronous=FULL');db.execute('PRAGMA fullfsync=ON');db.execute('BEGIN EXCLUSIVE' if exclusive else 'BEGIN')
  return root,db
 except BaseException:db.close();raise

def settings(db):
 rows=db.execute('SELECT * FROM settings LIMIT 2').fetchall()
 if len(rows)!=1 or rows[0]['singleton']!=1:raise ValueError('MANAGED_SETTINGS_CORRUPT')
 return {k:rows[0][k] for k in ['state_path','state_dev','state_ino','journal_schema']}

def artifact(root,digest):
 m=h.verify_artifact(root,digest)
 if m['kind']!='asar-bootstrap-local-adhoc' or m['asar'].get('managedLifecycle')!=1:raise ValueError('MANAGED_BOOTSTRAP_REQUIRED')
 return m

def history(db,root):
 records=[];previous=None;keys={'generation','operationId','requestHash','action','previousDigest','currentDigest','version','maxVersion','journalSchema','nativeEnabled','mergeEnabled','distributionReady'}
 for row in db.execute('SELECT * FROM receipts ORDER BY generation LIMIT 1001'):
  if not isinstance(row['body_json'],str) or len(row['body_json'].encode())>8192:raise ValueError('MANAGED_RECEIPT_SIZE_LIMIT')
  b=json.loads(row['body_json'])
  if len(records)>=1000 or set(b)!=keys or type(b['generation'])!=int or b['generation']!=len(records)+1 or row['generation']!=b['generation'] or row['operation_id']!=b['operationId'] or row['request_hash']!=b['requestHash'] or p.sha(p.canonical(b))!=row['body_hash'] or b['journalSchema']!=22 or any(b[k] is not False for k in ['nativeEnabled','mergeEnabled','distributionReady']) or not ID.fullmatch(b['operationId']) or not p.digest(b['currentDigest']) or b['previousDigest']!=(previous['currentDigest'] if previous else None):raise ValueError('MANAGED_HISTORY_CORRUPT')
  p.version(b['version']);p.version(b['maxVersion'])
  if p.sha(p.canonical({'action':b['action'],'digest':b['currentDigest'],'expectedGeneration':b['generation']-1}))!=b['requestHash']:raise ValueError('MANAGED_REQUEST_CORRUPT')
  if b['action']=='install':
   if b['version']!=b['maxVersion'] or previous and p.version(b['version'])<=p.version(previous['maxVersion']):raise ValueError('MANAGED_DOWNGRADE_DENIED')
  elif b['action']=='rollback':
   if not previous or b['currentDigest']!=previous['previousDigest'] or b['maxVersion']!=previous['maxVersion']:raise ValueError('MANAGED_ROLLBACK_INVALID')
  else:raise ValueError('MANAGED_ACTION_INVALID')
  raw=p.read_regular(root/'versions'/b['currentDigest']/'candidate-manifest.json',8*1024*1024);m=json.loads(raw)
  if p.sha(raw)!=b['currentDigest'] or m.get('version')!=b['version'] or m.get('asar',{}).get('managedLifecycle')!=1:raise ValueError('MANAGED_RECEIPT_PACKAGE_MISMATCH')
  records.append(b);previous=b
 return records

def activate(root,package,expected,generation,operation_id,action='install'):
 if action not in ['install','rollback'] or not ID.fullmatch(operation_id) or type(generation)!=int or generation<0 or not p.digest(expected):raise ValueError('MANAGED_REQUEST_INVALID')
 p.write_scope(root);root,db=connection(root,True)
 try:
  context=settings(db)
  if state_identity(context['state_path'],True)!=context:raise ValueError('MANAGED_STATE_BINDING_CHANGED')
  rows=history(db,root);old=rows[-1] if rows else None
  request=p.sha(p.canonical({'action':action,'digest':expected,'expectedGeneration':generation}));replayed=next((x for x in rows if x['operationId']==operation_id),None)
  if replayed:
   if replayed['requestHash']!=request:raise ValueError('MANAGED_REQUEST_CONFLICT')
   artifact(root/'versions'/replayed['currentDigest'],expected);return replayed
  if generation!=(old['generation'] if old else 0):raise ValueError('MANAGED_GENERATION_CONFLICT')
  if action=='rollback':
   if not old or expected!=old['previousDigest']:raise ValueError('MANAGED_ROLLBACK_INVALID')
   target=root/'versions'/expected;m=artifact(target,expected)
  else:
   m=artifact(package,expected)
   if old and p.version(m['version'])<=p.version(old['maxVersion']):raise ValueError('MANAGED_DOWNGRADE_DENIED')
   target=root/'versions'/expected
   if not target.exists():
    stage=root/'versions'/('.stage-'+uuid.uuid4().hex);p.copy_tree(package,stage);artifact(stage,expected);os.rename(stage,target)
   artifact(target,expected)
  if state_identity(context['state_path'],True)!=context:raise ValueError('MANAGED_STATE_BINDING_CHANGED')
  receipt={'generation':generation+1,'operationId':operation_id,'requestHash':request,'action':action,'previousDigest':old['currentDigest'] if old else None,'currentDigest':expected,'version':m['version'],'maxVersion':old['maxVersion'] if action=='rollback' else m['version'],'journalSchema':22,'nativeEnabled':False,'mergeEnabled':False,'distributionReady':False}
  db.execute('INSERT INTO receipts VALUES(?,?,?,?,?)',(receipt['generation'],operation_id,request,p.canonical(receipt).decode(),p.sha(p.canonical(receipt))));db.commit();return receipt
 except BaseException:db.rollback();raise
 finally:db.close()

def current(root):
 root,db=connection(root)
 try:
  context=settings(db)
  if state_identity(context['state_path'])!=context:raise ValueError('MANAGED_STATE_BINDING_CHANGED')
  rows=history(db,root)
  if not rows:raise ValueError('MANAGED_EMPTY')
  receipt=rows[-1];candidate=root/'versions'/receipt['currentDigest'];artifact(candidate,receipt['currentDigest']);return {'receipt':receipt,'app':str(candidate/'Agent Studio.app'),'stateDirectory':context['state_path']}
 finally:db.close()
if __name__=='__main__':
 try:
  if sys.argv[1]=='init':result=initialize(*sys.argv[2:4])
  elif sys.argv[1]=='install':result=activate(sys.argv[2],sys.argv[3],sys.argv[4],int(sys.argv[5]),sys.argv[6])
  elif sys.argv[1]=='rollback':result=activate(sys.argv[2],None,sys.argv[3],int(sys.argv[4]),sys.argv[5],'rollback')
  elif sys.argv[1]=='current':result=current(sys.argv[2])
  else:raise ValueError('MANAGED_COMMAND_INVALID')
  print(json.dumps(result,sort_keys=True))
 except Exception:print(json.dumps({'status':'BLOCKED','reason':'MANAGED_OPERATION_REFUSED'}));sys.exit(2)
