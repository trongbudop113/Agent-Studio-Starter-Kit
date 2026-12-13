from pathlib import Path
import json,shutil,hashlib
repo=Path.cwd();out=repo/'phase9/reports/results/qa-isolated-final';backup=out/'matrix-before-producer-amendment';assert not backup.exists();backup.mkdir()
for name in ['reproduction.json','consumer-matrix.log']:
 shutil.copy2(out/name,backup/name)
shutil.copytree(out/'consumer-matrix',backup/'consumer-matrix',symlinks=True,ignore=shutil.ignore_patterns('private-profile','empty-state','__pycache__'))
q=json.loads((out/'reproduction.json').read_text());producer='tests/consumer-matrix-desktop-smoke.mjs';shutil.copy2(Path(q['workspace'])/producer,backup/'producer-before.mjs')
hashes={str(p.relative_to(backup)):hashlib.sha256(p.read_bytes()).hexdigest() for p in backup.rglob('*') if p.is_file()};(backup/'archive-manifest.json').write_text(json.dumps({'status':'PASS','scope':'Second qualification preserved: backend1042/focused18/21GUI PASS, inheritedmatrix Registry boundary Tab assertion FAIL before Enter','files':hashes},indent=2)+'\n');print(json.dumps({'status':'PASS','preservedFiles':len(hashes),'producerSha256':hashes['producer-before.mjs']}))
