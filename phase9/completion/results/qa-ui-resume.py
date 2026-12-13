from pathlib import Path
import os,json,hashlib,shutil,subprocess,time,datetime,re
repo=Path.cwd().resolve();base=repo/'phase9/completion/results/qa-final';out=base/'ui-amendment'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
metadata=lambda p:{'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
original=json.loads((base/'reproduction.json').read_text());summary=json.loads((out/'reproduction.json').read_text());assert summary['status']=='RUNNING' and summary['commands']==[];assert not (out/'related-node.log').exists()
workspace=Path(summary['workspace']);qualified=summary['qualifiedSourceMetadata'];preserved=summary['originalProofFiles'];delta=summary['amendment']
assert all(metadata(repo/r)==m and metadata(workspace/r)==m for r,m in qualified.items())
assert all(metadata(base/r)==m for r,m in preserved.items())
for change in delta:
 assert metadata(out/'before'/change['path'])==change['before'];assert metadata(out/'after'/change['path'])==change['after']
assert all(sha(repo/r)==h for r,h in summary['tools'].items());assert (out/'ready').exists()
shutil.copy2(out/'reproduction.json',out/'interrupted-wait-reproduction.json');shutil.copy2(repo/'phase9/completion/results/qa-ui-amend.log',repo/'phase9/completion/results/qa-ui-amend-interrupted-wait.log')
summary['resume']={'reason':'Agent turn interrupted before any related test/build/GUI command; exact staged snapshot and original proof verified.','initialCommandsCompleted':0,'readyGatePresent':True,'sourceAndCapsUnchanged':True}
summary['tools']['phase9/completion/results/qa-ui-resume.py']=sha(repo/'phase9/completion/results/qa-ui-resume.py')
text=(repo/'phase9/completion/results/qa-ui-amend.py').read_text();exec(compile(text[text.index("node=Path("):],'qa-ui-amend.py resumed exact command sequence','exec'))
