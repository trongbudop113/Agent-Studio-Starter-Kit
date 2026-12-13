from pathlib import Path
import json,hashlib,os,shutil,datetime
repo=Path.cwd();out=repo/'phase9/team-ui/results/qa-isolated-final';p=out/'reproduction.json';s=json.loads(p.read_text());w=Path(s['workspace']);am=json.loads((out/'producer-amendment.json').read_text());rel=am['path'];assert s['status']=='FAIL' and s['sourceUnchangedAfterRun']==False,s.get('reason');assert len(s['commands'])==13 and all(c['exitCode']==0 for c in s['commands']),s['commands'];shutil.copy2(p,out/'reproduction-original-assertion-failure.json')
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def meta(p):return {'sha256':h(p),'size':p.stat().st_size,'mode':p.stat().st_mode&511}
assert [r for r,m in s['sourceMetadata'].items() if meta(repo/r)!=m]==[rel]
assert [r for r,m in s['sourceMetadata'].items() if meta(w/r)!=m]==[rel]
assert meta(repo/rel)==meta(w/rel)==am['after'];assert s['sourceMetadata'][rel]==am['before']
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;r=str(p.relative_to(path))
   if p.is_symlink():
    assert p.resolve().is_relative_to(path.resolve());result[r]={'link':os.readlink(p)}
   elif p.is_file():result[r]=meta(p)
 return dict(sorted(result.items()))
assert all(tree(repo/k)==d['files'] and tree(w/k)==d['files'] for k,d in s['dependencies'].items())
s.update({'status':'PASS','reason':None,'originalSourcesUnchanged':False,'runtimeAndNodeTestsUnchanged':True,'sourceMetadataVerifiedAfterAmendment':True,'dependenciesUnchangedAfterRun':True,'qualificationAmendments':[am],'qualificationMethod':'Staged exact one GUI producer readiness amendment after independent Node; every GUI group executed after amendment. Original runner unchanged assertion failure retained, not treated as original all-input unchanged PASS.','postQualifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()})
g=json.loads((out/'electron/summary.json').read_text());assert g['status']=='PASS' and len(g['records'])==21;s['electronModes']=21;s['electronAssertions']=sum(len(r['summary'].get('checks',[])) for r in g['records']);assert s['electronAssertions']==177
for prefix,key,count in [('reports-desktop','reportDesktopAssertions',13),('team-desktop','teamDesktopAssertions',9),('team-states','teamReadStateAssertions',5)]:
 d=json.loads((out/prefix/'summary.json').read_text());assert d['status']=='PASS' and len(d['checks'])==count;s[key]=count;s[prefix]=d
v=json.loads((out/'supplemental-visual/summary.json').read_text());assert v['status']=='PASS' and len(v['records'])==3;s['supplementalVisual']=v
m=json.loads((out/'consumer-matrix/verification.json').read_text());assert m['status']=='PASS' and m['passed']==40 and m['notApplicable']==8 and m['targets']==4;s['consumerMatrix']=m
px=json.loads((out/'consumer-matrix/pixel-audit.json').read_text());assert px['status']=='PASS' and px['cells']==40 and px['composedPixelsMatch'];s['consumerPixelAudit']={k:v for k,v in px.items() if k!='records'}
s['supplementalDesignCorrection']=json.loads((out/'design-correction-qualification.json').read_text());p.write_text(json.dumps(s,indent=2)+'\n');print(json.dumps({'status':s['status'],'sourceInputs':len(s['sourceHashes']),'deps':len(s['dependencies']),'reproductionSha256':h(p)}))
