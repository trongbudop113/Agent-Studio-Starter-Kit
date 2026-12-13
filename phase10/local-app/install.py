"""Explicit owner-requested install to /Applications/Agent Studio.app. No overwrite."""
from pathlib import Path
import os,sys,json,hashlib,stat,subprocess,uuid,ctypes,importlib.util
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('hardened',ROOT/'scripts/prepare-hardened-package.py')
h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)

def inventory(app):
 # Deliberately scoped to this exact installed bundle. The general candidate
 # verifier still rejects group-writable ancestors; /Applications is OS admin-owned.
 result={}
 for at,dirs,files in os.walk(app,followlinks=False):
  for name in sorted(dirs+files):
   path=Path(at)/name;rel=str(path.relative_to(app));s=path.lstat()
   if len(result)>20000:raise ValueError('INSTALL_COUNT_LIMIT')
   if stat.S_ISLNK(s.st_mode):
    result[rel]={'kind':'link','target':os.readlink(path)}
    if name in dirs:dirs.remove(name)
   elif stat.S_ISDIR(s.st_mode):
    if s.st_uid!=os.getuid() or s.st_mode&0o022:raise ValueError('INSTALL_DIRECTORY_DENIED')
    result[rel]={'kind':'directory','mode':stat.S_IMODE(s.st_mode)}
   elif stat.S_ISREG(s.st_mode):
    if s.st_uid!=os.getuid() or s.st_nlink!=1 or s.st_mode&0o022:raise ValueError('INSTALL_FILE_DENIED')
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW);digest=hashlib.sha256()
    try:
     before=os.fstat(fd)
     if (before.st_dev,before.st_ino)!=(s.st_dev,s.st_ino):raise ValueError('INSTALL_CHANGED')
     while True:
      b=os.read(fd,1048576)
      if not b:break
      digest.update(b)
     after=os.fstat(fd)
     if (before.st_size,before.st_ctime_ns)!=(after.st_size,after.st_ctime_ns):raise ValueError('INSTALL_CHANGED')
    finally:os.close(fd)
    result[rel]={'kind':'file','mode':stat.S_IMODE(s.st_mode),'size':s.st_size,'sha256':digest.hexdigest()}
   else:raise ValueError('INSTALL_SPECIAL_FILE')
 return dict(sorted(result.items()))

def install(candidate,digest,receipt):
 receipt=Path(os.path.abspath(receipt))
 if not receipt.is_relative_to(ROOT/'phase10/local-app/results') or os.path.lexists(receipt):raise ValueError('INSTALL_RECEIPT_SCOPE')
 m=h.verify(candidate,digest)
 if m['kind']!='asar-bootstrap-local-adhoc' or not m['asar']['fusePolicySatisfied']:raise ValueError('INSTALL_UNQUALIFIED')
 parent=Path('/Applications');target=parent/'Agent Studio.app';s=parent.lstat()
 if not stat.S_ISDIR(s.st_mode) or s.st_uid!=0 or s.st_mode&0o002:raise ValueError('INSTALL_PARENT_DENIED')
 if os.path.lexists(target):raise ValueError('INSTALL_TARGET_EXISTS_NO_OVERWRITE')
 stage=parent/('.Agent-Studio-local-'+uuid.uuid4().hex+'.app')
 fd=os.open(parent,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW)
 try:
  held=os.fstat(fd)
  if (held.st_dev,held.st_ino)!=(s.st_dev,s.st_ino):raise ValueError('INSTALL_PARENT_CHANGED')
  os.mkdir(stage.name,0o755,dir_fd=fd)
  subprocess.run(['/usr/bin/ditto',str(Path(candidate)/'Agent Studio.app'),str(stage)],check=True,timeout=90)
  if inventory(stage)!=m['entries']:raise ValueError('INSTALL_COPY_CHANGED')
  subprocess.run(['/usr/bin/codesign','--verify','--deep','--strict',str(stage)],check=True,capture_output=True,timeout=20)
  # Darwin RENAME_EXCL is read from the platform SDK contract (stdio.h): 0x4.
  # Kernel refuses a destination created concurrently; never replaces an old app.
  library=ctypes.CDLL('/usr/lib/libSystem.B.dylib',use_errno=True)
  rename=library.renameatx_np;rename.argtypes=[ctypes.c_int,ctypes.c_char_p,ctypes.c_int,ctypes.c_char_p,ctypes.c_uint];rename.restype=ctypes.c_int
  if rename(fd,stage.name.encode(),fd,target.name.encode(),4)!=0:raise OSError(ctypes.get_errno(),'INSTALL_EXCLUSIVE_RENAME_FAILED')
  if inventory(target)!=m['entries']:raise ValueError('INSTALL_FINAL_CHANGED')
  subprocess.run(['/usr/bin/codesign','--verify','--deep','--strict',str(target)],check=True,capture_output=True,timeout=20)
 finally:os.close(fd)
 data={'status':'PASS','installedApp':str(target),'version':m['version'],'candidateDigest':digest,'entries':len(m['entries']),'copyInventoryMatched':True,'signature':'LOCAL_ADHOC_ONLY','overwritePerformed':False,'release':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
 parent,receipt_parent_fd=h.p.open_root(receipt.parent)
 try:
  receipt_fd=os.open(receipt.name,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600,dir_fd=receipt_parent_fd)
  with os.fdopen(receipt_fd,'w') as f:
   f.write(json.dumps(data,indent=2)+'\n');f.flush();os.fsync(f.fileno())
 finally:os.close(receipt_parent_fd)
 return data

if __name__=='__main__':
 try:print(json.dumps(install(*sys.argv[1:4]),sort_keys=True))
 except Exception as e:print(json.dumps({'status':'FAIL','reason':str(e)}));sys.exit(1)
