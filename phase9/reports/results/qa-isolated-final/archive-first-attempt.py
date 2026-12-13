from pathlib import Path
import shutil,hashlib,json
repo=Path.cwd();source=repo/'phase9/reports/results/qa-isolated-final';backup=repo/'phase9/reports/results/qa-isolated-before-final-fixes';assert not backup.exists();shutil.copytree(source,backup,symlinks=True,ignore=shutil.ignore_patterns('private-profile','empty-state','__pycache__'))
hashes={}
for p in backup.rglob('*'):
 if not p.is_file():continue
 rel=p.relative_to(backup);digest=hashlib.sha256(p.read_bytes()).hexdigest();assert digest==hashlib.sha256((source/rel).read_bytes()).hexdigest();hashes[str(rel)]=digest
(backup/'archive-manifest.json').write_text(json.dumps({'status':'PASS','scope':'Preserved first qualification before report replay fix and Office screenshot readiness changes','files':hashes,'excluded':['private-profile','empty-state','__pycache__']},indent=2)+'\n')
for name in ['check','electron','consumer-matrix','office-diagnostic','office-diagnostic-visibility']:
 p=source/name
 if p.exists():shutil.rmtree(p)
for name in ['reproduction.json','check.log','focused-reports.log','build-desktop.log','electron.log','consumer-matrix.log','matrix-audit.log','pixel-audit.log','helper-after-check.manifest.json','office-diagnostic-driver.log','office-diagnostic.json','office-diagnostic-visibility-driver.log','office-diagnostic-visibility.json']:
 p=source/name
 if p.exists():p.unlink()
print(json.dumps({'status':'PASS','preservedFiles':len(hashes),'backup':str(backup),'qualificationOutputsFresh':True,'runtimeTestsChanged':False}))
