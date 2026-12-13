from pathlib import Path
import os,json,hashlib,stat
repo=Path.cwd().resolve();out=repo/'phase9/routing/results/qa-isolated-final'
qa=json.loads((out/'reproduction.json').read_text());workspace=Path(qa['workspace'])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def metadata(p):
 s=p.lstat();assert stat.S_ISREG(s.st_mode) and not p.is_symlink(),str(p)
 return {'sha256':sha(p),'size':s.st_size,'mode':s.st_mode&0o777}
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():
    assert p.resolve().is_relative_to(path.resolve()),'EXTERNAL_DEPENDENCY_LINK';result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]={'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(result.items()))
assert qa['status']=='PASS'
sourceChanged=[rel for rel,expected in qa['sourceMetadata'].items() if metadata(repo/rel)!=expected or metadata(workspace/rel)!=expected]
assert not sourceChanged,sourceChanged
changedDependencies=[key for key,record in qa['dependencies'].items() if tree(repo/key)!=record['files'] or tree(workspace/key)!=record['files']]
assert not changedDependencies,changedDependencies
result={'status':'PASS','scope':'Final source/dependency integrity after all independent routing Node and GUI checks','frozenSourceFiles':len(qa['sourceMetadata']),'dependencyTrees':len(qa['dependencies']),'sourceMetadataUnchanged':True,'dependencyBytesModesLinksUnchanged':True,'sourceChanged':sourceChanged,'dependenciesChanged':changedDependencies,'nodeTests':qa['coverageAudit']['tests'],'electronModes':qa['electronModes'],'electronAssertions':qa['electronAssertions'],'reproductionSha256':sha(out/'reproduction.json'),'release':'BLOCKED','native':False,'merge':False}
(out/'final-audit.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
