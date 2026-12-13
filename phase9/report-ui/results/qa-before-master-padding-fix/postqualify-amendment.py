from pathlib import Path
import os,json,hashlib,shutil,datetime,re
repo=Path.cwd();out=repo/'phase9/report-ui/results/qa-isolated-final';path=out/'reproduction.json';original=json.loads(path.read_text());before=json.loads((out/'reproduction-before-producer-amendment.json').read_text());amend=json.loads((out/'producer-amendment.json').read_text());workspace=Path(original['workspace'])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def meta(p):return {'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():assert p.resolve().is_relative_to(path.resolve());result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]=meta(p)
 return dict(sorted(result.items()))
expected=['tests/desktop-smoke.mjs','tests/projects-desktop-smoke.mjs','tests/tasks-desktop-smoke.mjs','tests/project-registration-desktop-smoke.mjs','tests/task-creation-desktop-smoke.mjs']
assert [c['path'] for c in amend['changes']]==expected and amend['status']=='APPLIED_BEFORE_ANY_QA_GUI'
assert original['status']=='FAIL' and original['sourceUnchangedAfterRun'] is False
assert [c['name'] for c in original['commands']]==['check','focused-reports','build-desktop','electron','reports-desktop','supplemental-seed','supplemental-visual','consumer-matrix','matrix-audit','pixel-audit']
assert all(c['exitCode']==0 for c in original['commands'])
assert original['sourceHashes']==before['sourceHashes'] and original['sourceMetadata']==before['sourceMetadata']
metadata=dict(before['sourceMetadata']);hashes=dict(before['sourceHashes'])
for c in amend['changes']:
 rel=c['path'];assert metadata[rel]==c['before'];old=(out/'source-before-producer-amendment'/rel).read_text();new=(repo/rel).read_text();assert new.replace("'readReports',",'',1)==old and new.count("'readReports',")==1
 assert meta(repo/rel)==meta(workspace/rel)==c['after'];metadata[rel]=c['after'];hashes[rel]=c['after']['sha256']
assert set(p for p in hashes if hashes[p]!=before['sourceHashes'][p])==set(expected)
assert all(meta(repo/p)==m and meta(workspace/p)==m for p,m in metadata.items())
assert all(tree(repo/key)==d['files'] and tree(workspace/key)==d['files'] for key,d in original['dependencies'].items())
# All command logs were produced before this audit; neither tests nor their outcomes are rewritten.
manifest=json.loads((out/'check/test-manifest.json').read_text());files=sorted('tests/'+p.name for p in (workspace/'tests').glob('*.test.ts'));assert len(files)==128 and manifest['files']==files and manifest['shards']==[files[::2],files[1::2]]
assert manifest['testConcurrency']==4 and manifest['perShardTimeoutMs']==90000 and manifest['totalTestBudgetMs']==180000
check=json.loads((out/'check/summary.json').read_text());assert check['status']=='PASS';totals=[]
for index,shard in enumerate(check['records'][-1]['shards']):
 assert shard['status']=='PASS' and shard['exitCode']==0 and shard['files']==manifest['shards'][index] and shard['timeoutMs']==90000
 text=(out/('check/test-shard-'+str(index+1)+'.log')).read_text();c={k:int(v) for k,v in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',text,re.M)};assert c['tests']==c['pass'] and all(c[k]==0 for k in ['fail','cancelled','skipped','todo']);totals.append(c)
assert [c['tests'] for c in totals]==[540,519] and sum(c['tests'] for c in totals)==1059
assert original['focusedReports']['tests']==original['focusedReports']['pass']==16
legacy=json.loads((out/'electron/summary.json').read_text());assert legacy['status']=='PASS' and len(legacy['records'])==21 and all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in legacy['records']);assert sum(len(r['summary']['checks']) for r in legacy['records'])==177
reports=json.loads((out/'reports-desktop/summary.json').read_text());assert reports['status']=='PASS' and len(reports['checks'])==13
supp=json.loads((out/'supplemental-visual/summary.json').read_text());assert supp['status']=='PASS' and len(supp['records'])==3
for row in supp['records']:
 assert sha(out/'supplemental-visual'/(row['name']+'.png'))==row['sha256'];v=row['view'];assert v['top']>=-1 and v['top']<v['viewportHeight']-100 and v['left']>=0 and v['right']<=v['viewportWidth']+1
matrix=json.loads((out/'consumer-matrix/verification.json').read_text());assert matrix['status']=='PASS' and matrix['passed']==40 and matrix['notApplicable']==8 and matrix['targets']==4
pixels=json.loads((out/'consumer-matrix/pixel-audit.json').read_text());assert pixels['status']=='PASS' and pixels['cells']==40 and pixels['composedPixelsMatch']
shutil.copy2(path,out/'reproduction-original-driver-assertion.json')
final={**original,'status':'PASS','sourceHashes':hashes,'sourceMetadata':metadata,'sourceUnchangedAfterRun':False,'originalSourcesUnchanged':False,'runtimeAndNodeTestsUnchanged':True,'sourceMetadataVerifiedAfterAmendment':True,'dependenciesUnchangedAfterRun':True,'qualificationAmendments':amend['changes'],'qualificationAmendmentReason':amend['reason'],'electronModes':21,'electronAssertions':177,'reportDesktopAssertions':13,'reportDesktop':reports,'supplementalVisual':{'status':'PASS','consumers':3,'scope':supp['scope']},'consumerMatrix':matrix,'consumerPixelAudit':{k:v for k,v in pixels.items() if k!='records'},'stagedQualificationReviewedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
final.pop('reason',None)
final['commandHistory']=[*original['commands'],{'name':'original-driver-source-integrity','exitCode':1,'status':'FAIL','reason':'Original all-source-unchanged assertion correctly detected approved five-path GUI producer amendment. Original metadata and reproduction remain preserved.'},{'name':'staged-postqualification','command':'python3 phase9/report-ui/results/qa-isolated-final/postqualify-amendment.py','status':'PASS'}]
final['qaAdditionalToolHashes']={p.name:sha(p) for p in [out/'apply-producer-amendment.py',out/'postqualify-amendment.py']}
path.write_text(json.dumps(final,indent=2)+'\n')
audit={'status':'PASS','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase93b_qa','scope':'Read-only reports API/IPC/shared UI on explicit schema29 synthetic configured host; staged legacy GUI expected-method amendment, no managed29/wholePhase9 claim','reproductionSha256':sha(path),'nodeTests':1059,'testFiles':128,'focusedReports':16,'focusedIncludedInFull':True,'electronModes':21,'electronAssertions':177,'reportDesktopAssertions':13,'supplementalVisibleConsumers':3,'sourceFiles':len(metadata),'dependencyTrees':len(original['dependencies']),'originalSourcesUnchanged':False,'runtimeAndNodeTestsUnchanged':True,'sourceMetadataVerifiedAfterAmendment':True,'onlyChangedCapturedPaths':expected,'dependenciesUnchangedAfterRun':True,'consumerMatrix':{'targets':4,'passed':40,'notApplicable':8,'decodedPngs':pixels['cells'],'retainedTiles':pixels['rawTiles'],'composedPixelsMatch':True},'release':'BLOCKED','native':False,'merge':False}
(out/'final-audit.json').write_text(json.dumps(audit,indent=2)+'\n');print(json.dumps({k:v for k,v in audit.items() if k not in ['onlyChangedCapturedPaths']}))
