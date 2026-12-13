from pathlib import Path
import os,json,hashlib,subprocess,datetime,re
repo=Path.cwd();out=repo/'phase9/selection/results';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads((repo/p).read_text())
# Final run paths are recorded explicitly; historical failures stay in their original folders.
qaDir=out/'qa-isolated-final';developer=out/'developer-final';gui=out/'developer-electron-final'
parent=repo/'phase9/results/designer-scope-checkpoint.json'
assert sha(parent)=='e12d2f4fa20861d3916dd33bf410eaceaadf1ad2007958e3ebf6491516d8e523'
qa=json.loads((qaDir/'reproduction.json').read_text());assert qa['status']=='PASS'
assert qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
assert all(sha(repo/name)==digest for name,digest in qa['sourceHashes'].items())
assert json.loads((qaDir/'final-audit.json').read_text())['status']=='PASS'
manual=[]
for name,expected in [('bounds.json',2),('evidence-scope.json',3)]:
 value=json.loads((qaDir/name).read_text());assert value['status']=='PASS';manual.append({'path':str((qaDir/name).relative_to(repo)),'status':'PASS','checks':expected})
counts=[]
for path in [developer/'check',qaDir/'check']:
 result=json.loads((path/'summary.json').read_text());assert result['status']=='PASS'
 manifest=json.loads((path/'test-manifest.json').read_text());files=sorted('tests/'+p.name for p in (repo/'tests').glob('*.test.ts'))
 assert manifest['files']==files and manifest['shards']==[files[::2],files[1::2]]
 text=(path/'tests.log').read_text();count=sum(map(int,re.findall(r'^# tests (\d+)$',text,re.M)));passed=sum(map(int,re.findall(r'^# pass (\d+)$',text,re.M)))
 assert count==passed==938
 assert all(sum(map(int,re.findall(r'^# '+key+r' (\d+)$',text,re.M)))==0 for key in ['fail','cancelled','skipped','todo'])
 counts.append(count)
guis=[]
for path in [gui,qaDir/'electron']:
 value=json.loads((path/'summary.json').read_text());assert value['status']=='PASS' and len(value['records'])==21
 assert all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in value['records'])
 guis.append(sum(len(r['summary'].get('checks',[])) for r in value['records']))
assert guis==[177,177]
source={}
for top in ['apps','packages','scripts','tests','docs','prompts','rules','backlog']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','__pycache__']]
  for name in files:
   if name.endswith('.tsbuildinfo'):continue
   p=Path(at)/name;assert p.is_file() and not p.is_symlink();source[str(p.relative_to(repo))]=sha(p)
for p in list(repo.glob('*.md'))+[repo/'package.json',repo/'package-lock.json',repo/'.gitignore']+list(repo.glob('tsconfig*.json'))+list((repo/'phase9').rglob('*.md')):
 if 'results' not in p.parts:source[str(p.relative_to(repo))]=sha(p)
artifacts={}
for p in out.rglob('*'):
 if not p.is_file() or any(k in p.parts for k in ['private-profile','empty-state','__pycache__']):continue
 if p.name in ['checkpoint.json','verification.json']:continue
 if p.suffix in ['.json','.log','.txt','.png','.py','.mjs','.md']:artifacts[str(p.relative_to(repo))]=sha(p)
old=read('phase8/completion/results/checkpoint.json');requirements={n:sha(repo/n) for n in old['requirementsHashes']}
checkpoint={'schemaVersion':1,'phase':9,'phaseStatus':'IN_PROGRESS','milestone':'9.1 task/role skill selection with Designer context','milestoneStatus':'SCOPED_COMPLETE','scope':'Headless explicit schema26 controlled synthetic qualification; not GUI/managed/native enablement','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'timezone':'Asia/Ho_Chi_Minh','branch':subprocess.check_output(['git','branch','--show-current']).decode().strip(),'gitHead':subprocess.check_output(['git','rev-parse','HEAD']).decode().strip(),'ownerAuthorization':'ADR023: implement Phase9.1 skill selection by task/role including Designer/project/system context and independent QA; keep release BLOCKED/native and merge OFF','previousCheckpoint':str(parent.relative_to(repo)),'previousCheckpointSha256':sha(parent),'requirementsHashes':requirements,'sourceHashes':source,'artifactHashes':artifacts,'verification':{'developerNode':counts[0],'independentNode':counts[1],'developerFocused':7,'independentFocused':15,'focusedIncludedInFull':True,'developerElectron':guis[0],'independentElectron':guis[1],'electronModes':21,'electronScope':'Existing default22/dev25 regression only, no schema26 selection UI claim','manual':manual,'independentSourceFiles':qa['copiedSourceFiles'],'independentDependencyTrees':len(qa['dependencies']),'testShards':2,'testConcurrency':4,'perShardCapSeconds':90,'totalTestBudgetSeconds':180,'productionCapsChanged':False,'sourceAndDependenciesUnchanged':True},'independentQAReport':'phase9/selection/QA-REPORT.md','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False,'remaining':['9.2 optional Designer routing/design review/verified handoff and master component consistency verifier','9.3 per-Agent report/UI and9.4 wholePhase9 E2E','managed26 compatibility rollout/migration/backup/update qualification','trusted project reader/OS/real-provider/owner/supervisor/release qualification; existing availability risks retained']}
(out/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
value={'status':'PASS','scope':checkpoint['scope'],'sourceFiles':len(source),'artifacts':len(artifacts),'nodeTests':counts,'electronRegression':guis,'manualChecks':5,'checkpointSha256':sha(out/'checkpoint.json')}
(out/'verification.json').write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n');print(json.dumps(value,ensure_ascii=False))
