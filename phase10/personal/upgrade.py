"""Local macOS upgrade. Verify both bundles and retain the prior one."""
import json, os, subprocess, sys, ctypes, importlib.util
from pathlib import Path
spec=importlib.util.spec_from_file_location("installer",Path(__file__).resolve().parents[1]/"local-app/install.py")
installer=importlib.util.module_from_spec(spec)
spec.loader.exec_module(installer)
p=installer.h.p
old,expected,new,digest,receipt=sys.argv[1:]
prior=json.loads((Path(old)/'candidate-manifest.json').read_bytes())
if p.sha(p.canonical(prior))!=expected: raise ValueError('OLD_MANIFEST')
installer.h.verify(new,digest)
app=Path('/Applications/Agent Studio.app')
if app.is_symlink() or not app.is_dir() or installer.inventory(app)!=prior['entries']:raise ValueError('OLD_BUNDLE')
subprocess.run(['/usr/bin/codesign','--verify','--strict','--deep',str(app)],check=True)
if subprocess.run(['/usr/bin/pgrep','-x','AgentStudio'],stdout=subprocess.DEVNULL).returncode!=1:raise ValueError('QUIT_APP_FIRST')
backup=Path(new).parent/'previous.app.backup'
rename=ctypes.CDLL('/usr/lib/libSystem.B.dylib',use_errno=True).renamex_np
def move(a,b):
 if rename(os.fsencode(a),os.fsencode(b),4)!=0:raise OSError(ctypes.get_errno(),'EXCLUSIVE_MOVE')
move(app,backup)
try:
 print(installer.install(new,digest,receipt))
except Exception:
 if not os.path.lexists(app):move(backup,app)
 raise
