"""Checksum-verified official Electron zip installation without native extract-zip.
Only used when the pinned official installer cannot load its extraction binding.
No signing, package scripts, credentials, or arbitrary download URL accepted.
"""
from pathlib import Path,PurePosixPath
import json,sys,urllib.request,hashlib,tempfile,zipfile,stat,os,posixpath,time,importlib.util
spec=importlib.util.spec_from_file_location('local_package',Path(__file__).resolve().parent/'local_package.py');safe=importlib.util.module_from_spec(spec);spec.loader.exec_module(safe)
root=safe.safe_root(sys.argv[1])
if root!=safe.ROOT and not str(root).startswith('/private/tmp/agent-studio-cold-'):raise ValueError('INSTALL_ROOT_DENIED')
package=safe.safe_root(root/'node_modules/electron');version=json.loads((package/'package.json').read_text())['version']
if version!='45.6.1' or sys.platform!='darwin' or os.uname().machine!='arm64':raise ValueError('INSTALL_TARGET_UNSUPPORTED')
if (package/'dist').exists():raise ValueError('INSTALL_ALREADY_PRESENT')
name=f'electron-v{version}-darwin-arm64.zip';expected=json.loads((package/'checksums.json').read_text())[name];url=f'https://github.com/electron/electron/releases/download/v{version}/{name}'
work=Path(tempfile.mkdtemp(prefix='agent-studio-electron-download-',dir='/private/tmp'));archive=work/name;h=hashlib.sha256();size=0;started=time.monotonic()
with urllib.request.urlopen(url,timeout=30) as src,archive.open('xb') as dst:
 while True:
  block=src.read(1048576)
  if not block:break
  size+=len(block)
  if size>512*1024*1024 or time.monotonic()-started>180:raise ValueError('DOWNLOAD_LIMIT')
  h.update(block);dst.write(block)
if h.hexdigest()!=expected:raise ValueError('ELECTRON_CHECKSUM_MISMATCH')
stage=work/'dist';stage.mkdir(mode=0o700)
with zipfile.ZipFile(archive) as z:
 rows=z.infolist();paths=set();links={};total=0
 if len(rows)>20000:raise ValueError('ZIP_COUNT_LIMIT')
 for r in rows:
  rel=r.filename.rstrip('/');parts=rel.split('/')
  if not rel or rel.startswith('/') or '\\' in rel or any(s in ['', '.', '..'] for s in parts) or rel in paths:raise ValueError('ZIP_PATH_DENIED')
  paths.add(rel);mode=r.external_attr>>16;total+=r.file_size
  if total>768*1024*1024:raise ValueError('ZIP_SIZE_LIMIT')
  if stat.S_ISLNK(mode):
   target=z.read(r).decode('utf8')
   if target.startswith('/') or '\\' in target or posixpath.normpath(posixpath.join(posixpath.dirname(rel),target)).startswith('../'):raise ValueError('ZIP_LINK_ESCAPE')
   links[rel]=target
  elif not r.is_dir() and stat.S_IFMT(mode) not in [0,stat.S_IFREG]:raise ValueError('ZIP_SPECIAL_DENIED')
 for rel in links:
  current=rel
  for _ in range(40):
   parts=current.split('/');changed=False
   for i in range(len(parts)):
    prefix='/'.join(parts[:i+1])
    if prefix not in paths:raise ValueError('ZIP_BROKEN_LINK')
    if prefix in links:
     current=posixpath.normpath(posixpath.join(posixpath.dirname(prefix),links[prefix],*parts[i+1:]))
     if current=='..' or current.startswith('../') or current.startswith('/'):raise ValueError('ZIP_LINK_ESCAPE')
     changed=True;break
   if not changed:break
  else:raise ValueError('ZIP_LINK_CYCLE')
 for rel in paths:
  if any('/'.join(rel.split('/')[:i]) in links for i in range(1,len(rel.split('/')))):raise ValueError('ZIP_ALIAS_PARENT')
 # Materialize regular entries first, links last, never extracting through a link.
 for r in rows:
  rel=r.filename.rstrip('/');dest=stage/rel;mode=r.external_attr>>16
  if rel in links:continue
  if r.is_dir():dest.mkdir(parents=True,exist_ok=True,mode=0o755)
  else:
   dest.parent.mkdir(parents=True,exist_ok=True,mode=0o755)
   with z.open(r) as src,dest.open('xb') as dst:
    while True:
     block=src.read(1048576)
     if not block:break
     dst.write(block)
   os.chmod(dest,(mode&0o755) or 0o644)
 for rel,target in links.items():(stage/rel).symlink_to(target)
safe.inventory(stage)
# Known top-level files only. No lifecycle scripts or arbitrary executable invoked.
if (stage/'version').read_text().strip().lstrip('v')!=version or not (stage/'Electron.app/Contents/MacOS/Electron').is_file():raise ValueError('ELECTRON_LAYOUT_INVALID')
os.rename(stage,package/'dist');(package/'path.txt').write_text('Electron.app/Contents/MacOS/Electron')
print(json.dumps({'status':'PASS','version':version,'url':url,'sha256':h.hexdigest(),'expectedChecksumFrom':'npm electron/checksums.json','downloadBytes':size,'archive':str(archive),'dist':str(package/'dist'),'nativeExtractionBindingUsed':False,'signingPerformed':False}))
