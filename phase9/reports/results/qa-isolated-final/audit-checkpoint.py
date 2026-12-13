from pathlib import Path
import json,hashlib,sys,re,datetime,os
from urllib.parse import unquote
repo=Path.cwd().resolve();out=repo/'phase9/reports/results';checkpoint=out/'checkpoint.json';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
expected=sys.argv[1];assert sha(checkpoint)==expected
c=json.loads(checkpoint.read_text());counts={}
for category in ['sourceHashes','artifactHashes','requirementsHashes']:
 hashes=c[category];counts[category]=len(hashes)
 for rel,digest in hashes.items():
  p=repo/rel;assert not Path(rel).is_absolute() and p.resolve().is_relative_to(repo) and p.is_file() and not p.is_symlink(),rel
  assert not any(part in p.parts for part in ['private-profile','empty-state','__pycache__']),rel
  assert sha(p)==digest,category+':'+rel
parent=repo/c['previousCheckpoint'];parentHash='f2f1fe88e4f987f41fad8869f35e584862def7545f640b8be8faad9dbb066af4'
assert c['previousCheckpointSha256']==parentHash and sha(parent)==parentHash
q=json.loads((out/'qa-isolated-final/reproduction.json').read_text());assert q['status']=='PASS' and not q['originalSourcesUnchanged'] and not q['sourceUnchangedAfterRun'] and q['runtimeAndNodeTestsUnchanged'] and q['sourceMetadataVerifiedAfterAmendment'] and q['dependenciesUnchangedAfterRun']
initial=json.loads((out/'qa-isolated-final/reproduction-before-producer-amendment.json').read_text());producer='tests/consumer-matrix-desktop-smoke.mjs'
assert set(initial['sourceHashes'])==set(q['sourceHashes'])
assert [rel for rel in initial['sourceHashes'] if initial['sourceHashes'][rel]!=q['sourceHashes'][rel]]==[producer]
amend=q['qualificationAmendments'];assert len(amend)==1 and amend[0]['path']==producer and amend[0]['before']==initial['sourceMetadata'][producer] and amend[0]['after']==q['sourceMetadata'][producer]
assert q['commandHistory'][:len(initial['commands'])]==initial['commands']
assert all(initial['sourceMetadata'][rel]==record for rel,record in q['sourceMetadata'].items() if rel!=producer)
metadata=lambda p:{'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
for rel,record in q['sourceMetadata'].items():assert metadata(repo/rel)==record and metadata(Path(q['workspace'])/rel)==record,rel
def dependency_tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]={'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(result.items()))
for rel,record in q['dependencies'].items():
 assert dependency_tree(repo/rel)==record['files'] and dependency_tree(Path(q['workspace'])/rel)==record['files'],rel
assert q['coverageAudit']['tests']==1042 and q['coverageAudit']['files']==126 and q['coverageAudit']['exactDisjointUnion']
assert q['focusedReports']['tests']==q['focusedReports']['pass']==18
assert q['electronModes']==21 and q['electronAssertions']==177
assert q['consumerMatrix']['passed']==40 and q['consumerMatrix']['notApplicable']==8
assert q['consumerPixelAudit']['cells']==40 and q['consumerPixelAudit']['composedPixelsMatch']
assert c['releaseStatus']=='BLOCKED' and not c['nativeEnabled'] and not c['mergeEnabled']
broken=[];links=0
for rel in c['sourceHashes']:
 p=repo/rel
 if p.suffix!='.md':continue
 for match in re.finditer(r'\[[^\]]*\]\(([^)]+)\)',p.read_text()):
  target=match.group(1).strip().strip('<>')
  if not target or target.startswith('#') or re.match(r'^[A-Za-z][A-Za-z0-9+.-]*://',target) or target.startswith(('mailto:','data:')):continue
  target=unquote(target.split('#',1)[0]);target=re.sub(r':\d+$','',target)
  if not target:continue
  dest=Path(target) if target.startswith('/') else p.parent/target;links+=1
  if not dest.exists():broken.append({'source':rel,'target':target})
assert not broken,broken
result={'status':'PASS','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase93_qa','checkpoint':'phase9/reports/results/checkpoint.json','checkpointSha256':expected,'hashCounts':counts,'parentCheckpoint':c['previousCheckpoint'],'parentSha256':parentHash,'independentFrozenSourceFiles':q['copiedSourceFiles'],'dependencyTrees':len(q['dependencies']),'testFiles':126,'nodeTests':1042,'focusedIncludedInFull':18,'electronModes':21,'electronAssertions':177,'inheritedConsumerMatrix':{'targets':4,'passed':40,'notApplicable':8,'decodedPngs':40,'rawTiles':q['consumerPixelAudit']['rawTiles']},'localMarkdownLinksChecked':links,'brokenLinks':broken,'frozenMetadataRecheckedAfterClosure':True,'dependenciesRecheckedAfterClosure':True,'sourceAndArtifactHashesMatch':True,'runtimeAndNodeTestsChanged':False,'sourceUnchangedFromInitialCheck':False,'approvedQAMatrixProducerAmendment':amend[0],'sourceMetadataVerifiedAfterAmendment':True,'scope':'Backend schema29 reports; no reportUI29/fullPhase9/provider/OS/owner qualification','release':'BLOCKED','native':False,'merge':False}
(out/'independent-checkpoint-audit.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
