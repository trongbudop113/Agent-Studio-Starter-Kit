from pathlib import Path
import json,hashlib,subprocess,datetime,re,os
repo=Path.cwd();out=repo/'phase8/completion/results'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads((repo/p).read_text())
parent=repo/'phase8/office/results/checkpoint.json'
assert sha(parent)=='267b502ab457cf3b6b93dbd1f50124bde86bf454b2a46e9d4e9f36b7114626a0'
root=read('phase8/completion/results/developer/check/summary.json')
qa=read('phase8/completion/results/qa-isolated/reproduction.json')
assert root['status']=='PASS' and qa['status']=='PASS'
assert qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
assert all(sha(repo/name)==digest for name,digest in qa['sourceHashes'].items())
guis=[]
for path in ['phase8/completion/results/developer-electron-all/summary.json','phase8/completion/results/qa-isolated/electron/summary.json']:
 v=read(path);assert v['status']=='PASS' and len(v['records'])==21
 assert all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in v['records'])
 guis.append(sum(len(r['summary'].get('checks',[])) for r in v['records']))
counts=[]
for prefix in ['phase8/completion/results/developer/check','phase8/completion/results/qa-isolated/check']:
 manifest=read(prefix+'/test-manifest.json');parts=manifest['shards'];flat=sum(parts,[])
 assert len(flat)==len(set(flat)) and sorted(flat)==manifest['files']
 assert sorted(flat)==sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'))
 text=(repo/prefix/'tests.log').read_text();total=sum(map(int,re.findall(r'^# tests (\d+)$',text,re.M)));passed=sum(map(int,re.findall(r'^# pass (\d+)$',text,re.M)))
 assert total==passed==916
 for field in ['fail','cancelled','skipped','todo']:assert sum(map(int,re.findall(r'^# '+field+r' (\d+)$',text,re.M)))==0
 counts.append(total)
source={}
for top in ['apps','packages','scripts','tests','docs','prompts','rules','backlog']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__']]
  for name in files:
   if name.endswith('.tsbuildinfo'):continue
   p=Path(at)/name;assert p.is_file() and not p.is_symlink();source[str(p.relative_to(repo))]=sha(p)
for p in list(repo.glob('*.md'))+[repo/'package.json',repo/'package-lock.json']+list(repo.glob('tsconfig*.json'))+[repo/'.gitignore']+list((repo/'phase8').rglob('*.md')):
 if 'results' in p.parts:continue
 source[str(p.relative_to(repo))]=sha(p)
artifacts={}
for p in out.rglob('*'):
 if not p.is_file() or any(x in p.parts for x in ['private-profile','empty-state','__pycache__']):continue
 if p.name in ['checkpoint.json','verification.json']:continue
 if p.suffix not in ['.json','.log','.txt','.png','.py','.mjs','.md']:continue
 artifacts[str(p.relative_to(repo))]=sha(p)
for name in ['phase8/completion/PLAN.md','phase8/completion/REPORT.md','phase8/completion/QA-REPORT.md','phase8/completion/FINDINGS.md']:
 assert (repo/name).is_file();source[name]=sha(repo/name)
old=read('phase8/office/results/checkpoint.json')
requirements={name:sha(repo/name) for name in old['requirementsHashes']}
changed=[name for name,digest in requirements.items() if digest!=old['requirementsHashes'][name]]
checkpoint={'schemaVersion':1,'phase':8,'status':'COMPLETE_LOCAL_VERIFIED','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'Complete Phase8, independent QA; if PASS transition Phase9, keep release BLOCKED/native and merge OFF (2026-12-07)','previousCheckpoint':'phase8/office/results/checkpoint.json','previousCheckpointSha256':sha(parent),'requirementsHashes':requirements,'requirementsChanged':changed,'requirementsChangeAuthorization':'ADR020 Phase9 roadmap and ADR021 conditional closing/transition; historical evidence unmodified','sourceHashes':source,'artifactHashes':artifacts,'verification':{'developerNode':counts[0],'independentNode':counts[1],'developerElectron':guis[0],'independentElectron':guis[1],'electronModes':21,'allPhase8ControlledScopeTestsExecuted':True,'perShardCapSeconds':90,'sequentialShards':2,'totalTestBudgetSeconds':180,'productionCapsChanged':False,'independentSourceFiles':qa['copiedSourceFiles'],'independentDependencyTrees':len(qa['dependencies']),'sourceAndDependenciesUnchanged':True},'independentQAReport':'phase8/completion/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'remainingEnablementGates':['managed25 migration/backup/update/rollback and packaged rollout','real benchmark calibration/approved thresholds; no default level thresholds','real provider/OS/credential/owner/supervisor qualification','signing/notarization/release; original CLI availability risks retained'],'nextPhase':9,'phase9Authorization':'Conditional owner instruction; activation after this independent closure PASS'}
(out/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
v={'status':'PASS','scope':'Phase8 controlled local closing; not production/native release','sourceFiles':len(source),'artifacts':len(artifacts),'requirementsChanged':changed,'nodeTests':counts,'electronAssertions':guis,'checkpointSha256':sha(out/'checkpoint.json')}
(out/'verification.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
