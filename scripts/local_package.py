"""Local macOS preview package/catalog. Never installs to /Applications or signs/uploads."""
from pathlib import Path,PurePosixPath
import os,sys,json,hashlib,stat,shutil,subprocess,plistlib,sqlite3,tempfile,uuid,re,posixpath,struct
ROOT=Path(__file__).resolve().parent.parent
def canonical(v):return (json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(s):return isinstance(s,str) and re.fullmatch('[a-f0-9]{64}',s)!=None
def version(v):
 if not isinstance(v,str) or not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+',v) or len(v)>32:raise ValueError('PACKAGE_VERSION_INVALID')
 return tuple(map(int,v.split('.')))
def write_scope(path):
 p=Path(os.path.abspath(path));local=ROOT/'phase7/local-release/artifacts'
 if not (p.is_relative_to(local) or str(p).startswith('/private/tmp/agent-studio-')):raise ValueError('LOCAL_PREVIEW_SCOPE_REQUIRED')
 return p
def open_root(path,create=False):
 p=Path(os.path.abspath(path));fd=os.open('/',os.O_RDONLY|os.O_DIRECTORY)
 try:
  parts=p.parts[1:]
  if not parts and create:raise ValueError('PACKAGE_ROOT_DENIED')
  for i,name in enumerate(parts):
   last=i==len(parts)-1
   try:
    if create and last:
     os.mkdir(name,0o700,dir_fd=fd)
    child=os.open(name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=fd)
   except FileNotFoundError:
    if not create:raise
    os.mkdir(name,0o700,dir_fd=fd);child=os.open(name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=fd)
   except OSError as e:
    if isinstance(e,FileExistsError):raise
    raise ValueError('PACKAGE_ROOT_DENIED') from e
   os.close(fd);fd=child;st=os.fstat(fd);prefix=Path('/').joinpath(*parts[:i+1])
   if st.st_uid not in [0,os.getuid()] or st.st_mode&0o022 and str(prefix)!='/private/tmp':raise ValueError('PACKAGE_ROOT_DENIED')
  actual=p.lstat();held=os.fstat(fd)
  if stat.S_ISLNK(actual.st_mode) or (actual.st_dev,actual.st_ino)!=(held.st_dev,held.st_ino):raise ValueError('PACKAGE_ROOT_CHANGED')
  return p,fd
 except BaseException:os.close(fd);raise
def safe_root(path,create=False):
 p,fd=open_root(path,create);os.close(fd);return p
def read_regular(path,maximum):
 p=Path(path);parent,dirfd=open_root(p.parent);fd=None
 try:
  before=os.stat(p.name,dir_fd=dirfd,follow_symlinks=False)
  if not stat.S_ISREG(before.st_mode) or before.st_nlink!=1 or before.st_uid!=os.getuid() or before.st_mode&0o022 or before.st_size>maximum:raise ValueError('PACKAGE_FILE_DENIED')
  fd=os.open(p.name,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=dirfd);a=os.fstat(fd)
  if (a.st_dev,a.st_ino)!=(before.st_dev,before.st_ino):raise ValueError('PACKAGE_FILE_CHANGED')
  with os.fdopen(os.dup(fd),'rb') as f:b=f.read(maximum+1)
  z=os.fstat(fd);after=os.stat(p.name,dir_fd=dirfd,follow_symlinks=False)
  if len(b)>maximum or (a.st_dev,a.st_ino,a.st_size,a.st_ctime_ns)!=(z.st_dev,z.st_ino,z.st_size,z.st_ctime_ns) or (z.st_dev,z.st_ino)!=(after.st_dev,after.st_ino):raise ValueError('PACKAGE_FILE_CHANGED')
  return b
 finally:
  if fd is not None:os.close(fd)
  os.close(dirfd)
def relative_parent(rootfd,path):
 parts=PurePosixPath(path).parts
 if not parts or path.startswith('/') or any(p in ['.','..'] for p in parts) or '\\' in path:raise ValueError('PACKAGE_PATH_INVALID')
 fd=os.dup(rootfd)
 try:
  for part in parts[:-1]:
   child=os.open(part,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=fd);os.close(fd);fd=child
  return fd,parts[-1]
 except BaseException:os.close(fd);raise
def copy_tree(source,destination):
 entries=inventory(source);source,srcfd=open_root(source);destination=safe_root(destination,True);destination,dstfd=open_root(destination)
 try:
  for rel,r in entries.items():
   a,name=relative_parent(srcfd,rel);b,target=relative_parent(dstfd,rel)
   try:
    if r['kind']=='directory':os.mkdir(target,r['mode'],dir_fd=b)
    elif r['kind']=='link':os.symlink(r['target'],target,dir_fd=b)
    else:
     src=os.open(name,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=a);dst=None
     try:
      before=os.fstat(src)
      if not stat.S_ISREG(before.st_mode) or before.st_nlink!=1 or before.st_size!=r['size'] or before.st_uid!=os.getuid():raise ValueError('PACKAGE_SOURCE_CHANGED')
      dst=os.open(target,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,r['mode'],dir_fd=b);h=hashlib.sha256()
      while True:
       block=os.read(src,1048576)
       if not block:break
       h.update(block);offset=0
       while offset<len(block):offset+=os.write(dst,block[offset:])
      os.fchmod(dst,r['mode']);after=os.fstat(src)
      if h.hexdigest()!=r['sha256'] or (before.st_size,before.st_ctime_ns)!=(after.st_size,after.st_ctime_ns):raise ValueError('PACKAGE_SOURCE_CHANGED')
     finally:
      os.close(src)
      if dst is not None:os.close(dst)
   finally:os.close(a);os.close(b)
 finally:os.close(srcfd);os.close(dstfd)
 if inventory(destination)!=entries:raise ValueError('PACKAGE_COPY_CHANGED')
def inventory(root):
 root=safe_root(root);rows={};total=0;root_fd=os.open(root,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW)
 def walk(fd,prefix):
  nonlocal total
  before=os.fstat(fd)
  if before.st_uid!=os.getuid() or before.st_mode&0o022:raise ValueError('PACKAGE_DIRECTORY_DENIED')
  for name in sorted(os.listdir(fd)):
   if name in ['.','..'] or '/' in name or '\\' in name:raise ValueError('PACKAGE_PATH_INVALID')
   rel=prefix+'/'+name if prefix else name;s=os.stat(name,dir_fd=fd,follow_symlinks=False);mode=stat.S_IMODE(s.st_mode)
   if len(rows)>20000:raise ValueError('PACKAGE_COUNT_LIMIT')
   if stat.S_ISLNK(s.st_mode):
    target=os.readlink(name,dir_fd=fd)
    if target.startswith('/') or '\\' in target or posixpath.normpath(posixpath.join(posixpath.dirname(rel),target)).startswith('../'):raise ValueError('PACKAGE_LINK_ESCAPE')
    rows[rel]={'kind':'link','target':target}
   elif stat.S_ISDIR(s.st_mode):
    child=os.open(name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=fd)
    try:
     if os.fstat(child).st_ino!=s.st_ino:raise ValueError('PACKAGE_DIRECTORY_CHANGED')
     rows[rel]={'kind':'directory','mode':mode};walk(child,rel)
    finally:os.close(child)
   elif stat.S_ISREG(s.st_mode):
    if s.st_nlink!=1 or s.st_uid!=os.getuid() or mode&0o022:raise ValueError('PACKAGE_FILE_DENIED')
    total+=s.st_size
    if total>768*1024*1024:raise ValueError('PACKAGE_SIZE_LIMIT')
    f=os.open(name,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=fd)
    try:
     a=os.fstat(f);h=hashlib.sha256()
     if (a.st_dev,a.st_ino)!=(s.st_dev,s.st_ino):raise ValueError('PACKAGE_FILE_CHANGED')
     while True:
      b=os.read(f,1024*1024)
      if not b:break
      h.update(b)
     z=os.fstat(f);after=os.stat(name,dir_fd=fd,follow_symlinks=False)
     if (a.st_dev,a.st_ino,a.st_size,a.st_ctime_ns)!=(z.st_dev,z.st_ino,z.st_size,z.st_ctime_ns) or (z.st_dev,z.st_ino)!=(after.st_dev,after.st_ino):raise ValueError('PACKAGE_FILE_CHANGED')
     rows[rel]={'kind':'file','mode':mode,'size':s.st_size,'sha256':h.hexdigest()}
    finally:os.close(f)
   else:raise ValueError('PACKAGE_SPECIAL_FILE')
  after=os.fstat(fd)
  if (before.st_dev,before.st_ino,before.st_mtime_ns,before.st_ctime_ns)!=(after.st_dev,after.st_ino,after.st_mtime_ns,after.st_ctime_ns):raise ValueError('PACKAGE_DIRECTORY_CHANGED')
 try:walk(root_fd,'')
 finally:os.close(root_fd)
 # Resolve declared link chains purely in inventory; never read targets outside the tree.
 for rel,row in rows.items():
  if row['kind']!='link':continue
  current=rel
  for _ in range(40):
   parts=current.split('/');changed=False
   for i in range(len(parts)):
    prefix='/'.join(parts[:i+1]);entry=rows.get(prefix)
    if not entry:raise ValueError('PACKAGE_BROKEN_LINK')
    if entry['kind']=='link':
     current=posixpath.normpath(posixpath.join(posixpath.dirname(prefix),entry['target'],*parts[i+1:]))
     if current=='..' or current.startswith('../'):raise ValueError('PACKAGE_LINK_ESCAPE')
     changed=True;break
   if not changed:break
  else:raise ValueError('PACKAGE_LINK_CYCLE')
 return dict(sorted(rows.items()))
def write_new(path,value):Path(path).write_bytes(canonical(value));os.chmod(path,0o600)
def build(output,ver,variant='standard'):
 if variant not in ['standard','local-phase10']:raise ValueError('PACKAGE_VARIANT_INVALID')
 version(ver);write_scope(output)
 if sys.platform!='darwin' or os.uname().machine!='arm64':raise ValueError('PACKAGE_PLATFORM_UNSUPPORTED')
 out=safe_root(output,True);app=out/'Agent Studio.app'
 try:
  copy_tree(ROOT/'node_modules/electron/dist/Electron.app',app)
  os.rename(app/'Contents/MacOS/Electron',app/'Contents/MacOS/AgentStudio')
  info=app/'Contents/Info.plist';data=plistlib.loads(info.read_bytes());data.update({'CFBundleName':'Agent Studio Preview','CFBundleDisplayName':'Agent Studio Preview','CFBundleIdentifier':'dev.agentstudio.preview','CFBundleShortVersionString':ver,'CFBundleVersion':ver,'CFBundleExecutable':'AgentStudio'});info.write_bytes(plistlib.dumps(data,sort_keys=True))
  payload=app/'Contents/Resources/app'
  if payload.exists():raise ValueError('PACKAGE_VENDOR_APP_CONFLICT')
  payload.mkdir(mode=0o755)
  subprocess.run([shutil.which('node'),'scripts/build-package-payload.mjs',str(payload),ver,variant],cwd=ROOT,check=True,timeout=60)
  own=inventory(payload);files={p:{'mode':r['mode'],'size':r['size'],'sha256':r['sha256']} for p,r in own.items() if r['kind']=='file'}
  if any(r['kind']=='link' for r in own.values()):raise ValueError('PACKAGE_PAYLOAD_LINK')
  content={'schemaVersion':1,'version':ver,'files':files};raw=canonical(content);(payload/'content-manifest.json').write_bytes(raw);payload_digest=sha(raw)
  entry="import {app} from 'electron';\nimport {fileURLToPath} from 'node:url';\nimport {verifyPackagedResources} from './package-integrity.mjs';\ntry{const proof=verifyPackagedResources(fileURLToPath(new URL('.',import.meta.url)),"+json.dumps(payload_digest)+");console.log(JSON.stringify({event:'packaged-bootstrap-verified',appVersion:proof.version,isPackaged:app.isPackaged,payloadDigest:proof.manifestHash}));await import('./main.mjs');}catch{console.error('PACKAGED_INTEGRITY_FAILED');app.exit(1);}\n"
  (payload/'entry.mjs').write_text(entry)
  tree=inventory(app);manifest={'schemaVersion':1,'version':ver,'platform':'darwin','arch':'arm64','journalSchema':22,'nativeEnabled':False,'mergeEnabled':False,'distributionReady':False,'payloadDigest':payload_digest,'entries':tree}
  manifest_raw=canonical(manifest);(out/'bundle-manifest.json').write_bytes(manifest_raw);package_digest=sha(manifest_raw)
  release={'schemaVersion':1,'version':ver,'packageDigest':package_digest,'payloadDigest':payload_digest,'signing':'NOT_DEVELOPER_ID_SIGNED_OR_NOTARIZED','distributionReady':False};write_new(out/'release.json',release)
  verify(out,package_digest);return {'root':str(out),'app':str(app),'version':ver,'packageDigest':package_digest,'payloadDigest':payload_digest,'entries':len(tree)}
 except Exception:
  # Preserve incomplete output for audit; no automatic overwrite/cleanup.
  raise
def verify(root,expected):
 root=safe_root(root)
 if not digest(expected):raise ValueError('PACKAGE_DIGEST_REQUIRED')
 if set(p.name for p in root.iterdir())!={'Agent Studio.app','bundle-manifest.json','release.json'}:raise ValueError('PACKAGE_EXTRA_ROOT')
 raw=read_regular(root/'bundle-manifest.json',8*1024*1024)
 if sha(raw)!=expected:raise ValueError('PACKAGE_MANIFEST_CHANGED')
 m=json.loads(raw)
 if set(m)!={'schemaVersion','version','platform','arch','journalSchema','nativeEnabled','mergeEnabled','distributionReady','payloadDigest','entries'} or m['schemaVersion']!=1 or m['platform']!='darwin' or m['arch']!='arm64' or m['journalSchema']!=22 or any(m[k] is not False for k in ['nativeEnabled','mergeEnabled','distributionReady']) or not digest(m['payloadDigest']):raise ValueError('PACKAGE_MANIFEST_INVALID')
 version(m['version'])
 if not isinstance(m['entries'],dict) or inventory(root/'Agent Studio.app')!=m['entries']:raise ValueError('PACKAGE_TREE_CHANGED')
 r=json.loads(read_regular(root/'release.json',4096))
 expected_receipt={'schemaVersion':1,'version':m['version'],'packageDigest':expected,'payloadDigest':m['payloadDigest'],'signing':'NOT_DEVELOPER_ID_SIGNED_OR_NOTARIZED','distributionReady':False}
 if r!=expected_receipt:raise ValueError('PACKAGE_RECEIPT_CHANGED')
 payload=root/'Agent Studio.app/Contents/Resources/app';content=read_regular(payload/'content-manifest.json',1048576)
 if sha(content)!=m['payloadDigest']:raise ValueError('PACKAGE_PAYLOAD_CHANGED')
 required=['entry.mjs','main.mjs','package-integrity.mjs','package.json','content-manifest.json','SBOM.json','NOTICE.txt','dist/index.html','dist/renderer.js','dist/style.css','dist/preload.cjs','native/git-object-reader','native/git-object-reader.manifest.json']
 prefix='Contents/Resources/app/'
 if any(prefix+p not in m['entries'] or m['entries'][prefix+p]['kind']!='file' for p in required):raise ValueError('PACKAGE_REQUIRED_FILE_MISSING')
 own={p[len(prefix):]:r for p,r in m['entries'].items() if p.startswith(prefix)}
 if any(r['kind']=='link' for r in own.values()):raise ValueError('PACKAGE_PAYLOAD_LINK')
 cm=json.loads(content)
 if set(cm)!={'schemaVersion','version','files'} or cm['schemaVersion']!=1 or cm['version']!=m['version'] or not isinstance(cm['files'],dict):raise ValueError('PACKAGE_CONTENT_SCHEMA')
 if set(p for p,r in own.items() if r['kind']=='file')!=set(cm['files'])|{'entry.mjs','content-manifest.json'}:raise ValueError('PACKAGE_CONTENT_SET')
 for name,r in cm['files'].items():
  actual=own[name]
  if r!={k:actual[k] for k in ['mode','size','sha256']}:raise ValueError('PACKAGE_CONTENT_HASH')
 pkg=json.loads(read_regular(payload/'package.json',4096))
 if pkg!={'name':'agent-studio','productName':'Agent Studio','version':m['version'],'type':'module','main':'entry.mjs','private':True}:raise ValueError('PACKAGE_ENTRY_INVALID')
 info=plistlib.loads(read_regular(root/'Agent Studio.app/Contents/Info.plist',1048576))
 if info.get('CFBundleIdentifier')!='dev.agentstudio.preview' or info.get('CFBundleShortVersionString')!=m['version'] or info.get('CFBundleExecutable')!='AgentStudio':raise ValueError('PACKAGE_BUNDLE_IDENTITY')
 executable=read_regular(root/'Agent Studio.app/Contents/MacOS/AgentStudio',1048576)
 if len(executable)<32 or struct.unpack('<II',executable[:8])!=(0xfeedfacf,0x100000c):raise ValueError('PACKAGE_EXECUTABLE_INVALID')
 helper=read_regular(payload/'native/git-object-reader',1048576);hm=json.loads(read_regular(payload/'native/git-object-reader.manifest.json',4096))
 if len(helper)<32 or struct.unpack('<I',helper[:4])[0]!=0xfeedfacf or struct.unpack('<I',helper[4:8])[0]!=0x100000c or hm.get('binarySha256')!=sha(helper) or hm.get('arch')!='arm64' or hm.get('platform')!='darwin' or not digest(hm.get('sourceSha256')):raise ValueError('PACKAGE_HELPER_INVALID')

 return m
def catalog(root,readonly=False):
 root=safe_root(root);db_path=root/'install.sqlite'
 for candidate in [db_path,Path(str(db_path)+'-wal'),Path(str(db_path)+'-shm'),Path(str(db_path)+'-journal')]:
  if candidate.exists() or candidate.is_symlink():
   s=candidate.lstat()
   if not stat.S_ISREG(s.st_mode) or s.st_nlink!=1 or s.st_uid!=os.getuid() or s.st_mode&0o077:raise ValueError('INSTALL_DB_DENIED')
 if readonly:return sqlite3.connect(db_path.as_uri()+'?mode=ro',uri=True)
 db=sqlite3.connect(db_path);os.chmod(db_path,0o600);db.execute('PRAGMA journal_mode=WAL');db.execute('PRAGMA synchronous=FULL');db.execute('PRAGMA fullfsync=ON')
 db.executescript("""CREATE TABLE IF NOT EXISTS installs(generation INTEGER PRIMARY KEY,operation_id TEXT UNIQUE NOT NULL,request_hash TEXT NOT NULL,body_json TEXT NOT NULL,body_hash TEXT NOT NULL);CREATE TRIGGER IF NOT EXISTS installs_no_update BEFORE UPDATE ON installs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_INSTALL'); END;CREATE TRIGGER IF NOT EXISTS installs_no_delete BEFORE DELETE ON installs BEGIN SELECT RAISE(ABORT,'IMMUTABLE_INSTALL'); END;""")
 return db
def history(db,versions=None):
 records=[];previous=None
 for generation,operation_id,request_hash,body_json,body_hash in db.execute('SELECT * FROM installs ORDER BY generation LIMIT 1001'):
  b=json.loads(body_json)
  if len(records)>=1000 or sha(canonical(b))!=body_hash or b['generation']!=len(records)+1 or b['generation']!=generation or b['operationId']!=operation_id or b['requestHash']!=request_hash or b['previousDigest']!=(previous['currentDigest'] if previous else None) or not digest(b['currentDigest']):raise ValueError('INSTALL_HISTORY_CORRUPT')
  expected_keys={'generation','operationId','requestHash','action','previousDigest','currentDigest','version','maxVersion','journalSchema','distributionReady'}
  if set(b)!=expected_keys or b['action'] not in ['install','rollback'] or b['journalSchema']!=22 or b['distributionReady'] is not False or not re.fullmatch('[A-Za-z0-9][A-Za-z0-9._-]{0,127}',b['operationId']):raise ValueError('INSTALL_HISTORY_CORRUPT')
  if sha(canonical({'action':b['action'],'digest':b['currentDigest'],'expectedGeneration':generation-1}))!=request_hash:raise ValueError('INSTALL_HISTORY_CORRUPT')
  version(b['version']);version(b['maxVersion'])
  if b['action']=='install':
   if b['maxVersion']!=b['version'] or previous and version(b['version'])<=version(previous['maxVersion']):raise ValueError('INSTALL_HISTORY_CORRUPT')
  elif not previous or b['currentDigest']!=previous['previousDigest'] or b['maxVersion']!=previous['maxVersion'] or not any(r['currentDigest']==b['currentDigest'] and r['version']==b['version'] for r in records):raise ValueError('INSTALL_HISTORY_CORRUPT')
  if versions is not None:
   raw=read_regular(versions/b['currentDigest']/'bundle-manifest.json',8*1024*1024)
   m=json.loads(raw)
   if sha(raw)!=b['currentDigest'] or m.get('version')!=b['version'] or m.get('journalSchema')!=b['journalSchema']:raise ValueError('INSTALL_HISTORY_PACKAGE_MISMATCH')
  records.append(b);previous=b
 return records
def activate(install_root,package_root,expected,expected_generation,operation_id,action='install'):
 if action not in ['install','rollback'] or not re.fullmatch('[A-Za-z0-9][A-Za-z0-9._-]{0,127}',operation_id):raise ValueError('INSTALL_REQUEST_INVALID')
 root=Path(install_root)
 write_scope(root)
 if not root.exists():safe_root(root,True)
 root=safe_root(root);versions=root/'versions'
 versions.mkdir(mode=0o700,exist_ok=True);safe_root(versions);db=catalog(root);request={'action':action,'digest':expected,'expectedGeneration':expected_generation};request_hash=sha(canonical(request))
 try:
  records=history(db,versions);existing=next((r for r in records if r['operationId']==operation_id),None)
  if existing:
   if existing['requestHash']!=request_hash:raise ValueError('INSTALL_REQUEST_CONFLICT')
   verify(versions/existing['currentDigest'],existing['currentDigest']);return existing
  current=records[-1] if records else None
  if (current['generation'] if current else 0)!=expected_generation:raise ValueError('INSTALL_GENERATION_CONFLICT')
  if action=='rollback':
   if not current or expected!=current['previousDigest']:raise ValueError('ROLLBACK_TARGET_INVALID')
   candidate=versions/expected;m=verify(candidate,expected)
  else:
   m=verify(package_root,expected)
   if current and version(m['version'])<=version(current['maxVersion']):raise ValueError('INSTALL_DOWNGRADE_DENIED')
   candidate=versions/expected
   if not candidate.exists():
    staging=versions/('.stage-'+uuid.uuid4().hex);copy_tree(package_root,staging);verify(staging,expected);os.rename(staging,candidate)
   verify(candidate,expected)
  db.execute('BEGIN IMMEDIATE');fresh=history(db,versions);latest=fresh[-1] if fresh else None
  if latest!=current:raise ValueError('INSTALL_GENERATION_CONFLICT')
  verify(candidate,expected)
  b={'generation':expected_generation+1,'operationId':operation_id,'requestHash':request_hash,'action':action,'previousDigest':current['currentDigest'] if current else None,'currentDigest':expected,'version':m['version'],'maxVersion':current['maxVersion'] if action=='rollback' else m['version'],'journalSchema':22,'distributionReady':False}
  db.execute('INSERT INTO installs VALUES (?,?,?,?,?)',(b['generation'],operation_id,request_hash,canonical(b).decode(),sha(canonical(b))));db.commit();return b
 except BaseException:db.rollback();raise
 finally:db.close()
def current(install_root):
 root=safe_root(install_root)
 if not (root/'install.sqlite').is_file():raise ValueError('INSTALL_EMPTY')
 db=catalog(root,readonly=True)
 try:
  rows=history(db,root/'versions')
  if not rows:raise ValueError('INSTALL_EMPTY')
  r=rows[-1];verify(root/'versions'/r['currentDigest'],r['currentDigest']);return {'receipt':r,'app':str(root/'versions'/r['currentDigest']/'Agent Studio.app')}
 finally:db.close()
if __name__=='__main__':
 try:
  command=sys.argv[1]
  if command=='build':result=build(sys.argv[2],sys.argv[3])
  elif command=='verify':m=verify(sys.argv[2],sys.argv[3]);result={'status':'PASS','version':m['version'],'entries':len(m['entries'])}
  elif command=='install':result=activate(sys.argv[2],sys.argv[3],sys.argv[4],int(sys.argv[5]),sys.argv[6])
  elif command=='rollback':result=activate(sys.argv[2],None,sys.argv[3],int(sys.argv[4]),sys.argv[5],'rollback')
  elif command=='current':result=current(sys.argv[2])
  else:raise ValueError('PACKAGE_COMMAND_INVALID')
  print(json.dumps(result,sort_keys=True))
 except Exception as e:print(json.dumps({'status':'FAIL','reason':str(e)}));sys.exit(1)
