"""Pinned public-registry dev install plus checksum-verified official macOS arm64 Electron.
Run explicitly with network permission. No npm scripts, user configs or credentials.
"""
import platform

import urllib.request,hashlib,zipfile,tempfile,subprocess,json
from pathlib import Path
import runpy
if platform.system()!='Darwin' or platform.machine()!='arm64':raise RuntimeError('Desktop runtime verified only on macOS arm64')
bootstrap=runpy.run_path(str(Path(__file__).with_name('bootstrap-dev.py')))
if bootstrap['main']()!=0:raise RuntimeError('npm ci failed')
repository=Path(__file__).resolve().parent.parent
v='45.5.0'; name=f'electron-v{v}-darwin-arm64.zip'; base=f'https://github.com/electron/electron/releases/download/v{v}/'
with tempfile.TemporaryDirectory(prefix='agent-studio-electron-',dir='/private/tmp') as t:
 p=Path(t); sums=urllib.request.urlopen(base+'SHASUMS256.txt',timeout=60).read().decode(); expected=next(line.split()[0] for line in sums.splitlines() if line.split()[-1].lstrip('*')==name)
 h=hashlib.sha256(); size=0
 with urllib.request.urlopen(base+name,timeout=60) as r, (p/name).open('wb') as f:
  while True:
   b=r.read(1024*1024)
   if not b:break
   size+=len(b)
   if size>512*1024*1024:raise RuntimeError('archive oversized')
   h.update(b);f.write(b)
 if h.hexdigest()!=expected:raise RuntimeError('SHA256 mismatch')
 with zipfile.ZipFile(p/name) as z:
  for entry in z.infolist():
   (p/'dist'/entry.filename).resolve().relative_to(p/'dist')
 subprocess.run(['/usr/bin/ditto','-x','-k',str(p/name),str(p/'dist')],check=True)
 for entry in (p/'dist').rglob('*'):
  if entry.is_symlink():entry.resolve().relative_to(p/'dist')
 dest=repository/'node_modules/electron/dist'
 if dest.exists():raise RuntimeError('dist already exists')
 import shutil
 shutil.move(str(p/'dist'),dest)
 (dest.parent/'path.txt').write_text('Electron.app/Contents/MacOS/Electron')
 out=repository/'phase6/desktop/results';out.mkdir(parents=True,exist_ok=True)
 (out/'electron-install.json').write_text(json.dumps({'version':v,'source':base+name,'checksumSource':base+'SHASUMS256.txt','sha256':expected,'bytes':size,'installScripts':False},indent=2)+'\n')
 print('Verified Electron '+v+' '+expected)
