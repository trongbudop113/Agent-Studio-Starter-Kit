from pathlib import Path
import hashlib,json,os
repo=Path.cwd().resolve();out=repo/'phase9/handoff/results/qa-isolated-final'
report=json.loads((out/'reproduction.json').read_text());workspace=Path(report['workspace'])
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def metadata(path):return {'sha256':digest(path),'size':path.stat().st_size,'mode':path.stat().st_mode&0o777}
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():
    assert p.resolve().is_relative_to(path.resolve())
    result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]=metadata(p)
 return dict(sorted(result.items()))
changed=[{'base':str(base),'file':rel} for base in [repo,workspace] for rel,value in report['sourceMetadata'].items() if metadata(base/rel)!=value]
deps=[{'base':str(base),'tree':rel} for base in [repo,workspace] for rel,value in report['dependencies'].items() if tree(base/rel)!=value['files']]
assert report['status']=='PASS' and report['coverageAudit']['tests']==982
assert report['focusedHandoff']['tests']==16 and report['electronModes']==21 and report['electronAssertions']==177
assert not changed and not deps
result={'status':'PASS','scope':'Final frozen source/dependency integrity after independent handoff Node and GUI checks','frozenSourceFiles':len(report['sourceMetadata']),'dependencyTrees':len(report['dependencies']),'sourceMetadataUnchanged':not changed,'dependencyBytesModesLinksUnchanged':not deps,'sourceChanged':changed,'dependenciesChanged':deps,'nodeTests':982,'focusedTests':16,'electronModes':21,'electronAssertions':177,'reproductionSha256':digest(out/'reproduction.json'),'release':'BLOCKED','native':False,'merge':False}
(out/'final-audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
