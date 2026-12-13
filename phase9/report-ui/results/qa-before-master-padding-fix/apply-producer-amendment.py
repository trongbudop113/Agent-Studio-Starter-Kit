from pathlib import Path
import json,hashlib,shutil,datetime,difflib
repo=Path.cwd();out=repo/'phase9/report-ui/results/qa-isolated-final';manifest=out/'reproduction.json';d=json.loads(manifest.read_text());assert d['guiGate']=='WAITING_PARENT_GUI_RELEASE';assert [c['name'] for c in d['commands']]==['check','focused-reports','build-desktop'];workspace=Path(d['workspace'])
paths=['tests/desktop-smoke.mjs','tests/projects-desktop-smoke.mjs','tests/tasks-desktop-smoke.mjs','tests/project-registration-desktop-smoke.mjs','tests/task-creation-desktop-smoke.mjs']
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def meta(p):return {'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
assert set(p for p,m in d['sourceMetadata'].items() if meta(repo/p)!=m)==set(paths)
assert all(meta(workspace/p)==m for p,m in d['sourceMetadata'].items())
shutil.copy2(manifest,out/'reproduction-before-producer-amendment.json');changes=[]
for rel in paths:
 old=(workspace/rel).read_text();new=(repo/rel).read_text();assert old.count("'readReports',")==0 and new.count("'readReports',")==1;assert new.replace("'readReports',",'',1)==old
 archived=out/'source-before-producer-amendment'/rel;archived.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(workspace/rel,archived)
 before=meta(workspace/rel);shutil.copy2(repo/rel,workspace/rel);after=meta(workspace/rel);assert after==meta(repo/rel)
 changes.append({'path':rel,'before':before,'after':after,'diff':''.join(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='before/'+rel,tofile='after/'+rel))})
record={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'APPLIED_BEFORE_ANY_QA_GUI','reason':'Owner-authorized read-only preload API adds readReports. Exactly five legacy GUI expected method arrays add that one name; prior keys, sandbox assertions, caps and production/Node test inputs unchanged. Parent requested before independent GUI gate.','changes':changes,'preservedGroups':['1059 full Node tests','16 focused within full','fresh desktop build'],'affectedGroupsRequired':['all21legacyGUI','13reportGUI','three-consumer supplemental visual','all4consumer matrix targets and artifact/pixel audit'],'nodeTestsOrProductionChanged':False}
(out/'producer-amendment.json').write_text(json.dumps(record,indent=2)+'\n');print(json.dumps({'status':record['status'],'paths':paths}))
