"""Standalone installed-bundle audit. Does not start the app or read its profile."""
from pathlib import Path
import hashlib, json, os, plistlib, stat, subprocess, sys
root=Path('/Applications/Agent Studio.app')
raw=Path(sys.argv[1]).read_bytes()
def require(ok):
 if not ok:raise ValueError('Installed artifact mismatch')
require(hashlib.sha256(raw).hexdigest()==sys.argv[2])
manifest=json.loads(raw)
require(not root.is_symlink() and root.is_dir())
info=plistlib.loads((root/'Contents/Info.plist').read_bytes())
require(info['CFBundleShortVersionString']==manifest['version']=='0.10.2')
entries=manifest['entries']
seen=set()
for f in root.rglob('*'):
 name=str(f.relative_to(root))
 entry=entries[name]
 seen.add(name)
 st=f.lstat()
 if stat.S_ISREG(st.st_mode):
  require(entry['kind']=='file' and entry['mode']==stat.S_IMODE(st.st_mode) and entry['size']==st.st_size)
  with f.open('rb') as stream:require(hashlib.file_digest(stream,'sha256').hexdigest()==entry['sha256'])
 elif f.is_symlink():require(os.readlink(f)==entry['target'] and f.resolve(strict=True).is_relative_to(root))
 else:require(f.is_dir() and entry['mode']==stat.S_IMODE(st.st_mode))
require(seen==set(entries))
subprocess.run(['/usr/bin/codesign','--verify','--deep','--strict',str(root)],check=True)
print(json.dumps(dict(version=manifest['version'],entries=len(seen),digest=sys.argv[2],signature='adhoc verified',personalCodex='user-confirmed only',login='NOT_RUN',realTask='NOT_RUN')))
