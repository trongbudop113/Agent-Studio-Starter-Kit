from pathlib import Path
import subprocess,sys
out=Path('phase7/managed-install/results')
r=subprocess.run(['node','scripts/check.mjs',str(out/'developer-final')],stdout=subprocess.PIPE,stderr=subprocess.STDOUT);(out/'developer-final.log').write_bytes(r.stdout)
if r.returncode:sys.exit(r.returncode)
for mode in ['desktop','projects','tasks','git','git-reader','git-packed','git-diff','project-registration','task-creation','evidence','operator','review-control','worktree-registration','agent-role','accounts','rules','rule-lifecycle','completion']:
 dest=out/('developer-'+mode+'-regression');cmd=[sys.executable,'scripts/test-desktop.py',str(dest)]+([] if mode=='desktop' else [mode]);r=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=65);(out/('developer-'+mode+'-regression.log')).write_bytes(r.stdout);print(mode,r.returncode,flush=True)
 if r.returncode:sys.exit(r.returncode)
