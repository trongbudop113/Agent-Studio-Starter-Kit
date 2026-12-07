from pathlib import Path
import subprocess,sys,json
out=Path('phase7/runtime-hardening/results')
for mode in ['desktop','projects','tasks','git','git-reader','git-packed','git-diff','project-registration','task-creation','evidence','operator','review-control','worktree-registration','agent-role','accounts','rules','rule-lifecycle','completion']:
 dest=out/('developer-'+mode+'-regression')
 cmd=[sys.executable,'scripts/test-desktop.py',str(dest)]+([] if mode=='desktop' else [mode])
 p=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=65)
 (out/('developer-'+mode+'-regression.log')).write_bytes(p.stdout)
 print(mode,p.returncode,flush=True)
 if p.returncode:sys.exit(p.returncode)
