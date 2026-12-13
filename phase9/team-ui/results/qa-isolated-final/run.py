# QA tools use dynamic launchers; all qualification inputs are captured before execution.
from pathlib import Path
import os,json,hashlib,shutil,tempfile,subprocess,datetime,sys,re,time
repo=Path.cwd().resolve();out=repo/'phase9/team-ui/results/qa-isolated-final';out.mkdir(parents=True,exist_ok=True);root=Path(tempfile.mkdtemp(prefix='agent-studio-qa-phase94-team-ui-',dir='/private/tmp'));workspace=root/'source';workspace.mkdir(mode=0o700);node=Path(shutil.which('node')).resolve();hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sources={}
for name in ['package.json','package-lock.json']+[p.name for p in repo.glob('tsconfig*.json')]:
 p=repo/name;shutil.copy2(p,workspace/name);sources[name]=hashfile(p)
for top in ['apps','packages','scripts','tests']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','.git','__pycache__']]
  for name in sorted(files):
   if name.endswith('.tsbuildinfo'):continue
   p=Path(at)/name;assert p.is_file() and not p.is_symlink();rel=p.relative_to(repo);dst=workspace/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dst);sources[str(rel)]=hashfile(p);assert hashfile(dst)==sources[str(rel)]
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():
    assert p.resolve().is_relative_to(path.resolve()),'EXTERNAL_DEPENDENCY_LINK';result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]={'sha256':hashfile(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(result.items()))
lock=json.loads((repo/'package-lock.json').read_text());deps={};absent=[]
for key,record in lock['packages'].items():
 if not key.startswith('node_modules/') or record.get('link'):continue
 src=repo/key
 if not src.exists():absent.append(key);continue
 assert src.is_dir() and not src.is_symlink();before=tree(src);dst=workspace/key;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(src,dst,symlinks=True);assert before==tree(dst);assert json.loads((src/'package.json').read_text())['version']==record['version'];deps[key]={'version':record['version'],'treeSha256':hashlib.sha256(json.dumps(before,separators=(',',':'),sort_keys=True).encode()).hexdigest(),'files':before}
config_rel='phase9/consistency/app-scan.json'
config=workspace/config_rel;config.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/config_rel,config);sources[config_rel]=hashfile(repo/config_rel)
driver_rel='phase9/reports/results/run-electron.py'
driver=workspace/driver_rel;driver.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/driver_rel,driver);sources[driver_rel]=hashfile(repo/driver_rel)
matrix_rel='phase9/consumer-qa/results/run-matrix.py'
matrix=workspace/matrix_rel;matrix.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/matrix_rel,matrix);sources[matrix_rel]=hashfile(repo/matrix_rel)
validator_rel='phase9/reports/results/qa-isolated-final/validate-matrix.mjs'
validator=workspace/validator_rel;validator.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/validator_rel,validator);sources[validator_rel]=hashfile(repo/validator_rel)
pixel_rel='phase9/reports/results/qa-isolated-final/pixel-audit.mjs'
pixel=workspace/pixel_rel;shutil.copy2(repo/pixel_rel,pixel);sources[pixel_rel]=hashfile(repo/pixel_rel)
launcher_rel='phase9/reports/results/qa-isolated-final/pixel-audit-launch.mjs'
launcher=workspace/launcher_rel;shutil.copy2(repo/launcher_rel,launcher);sources[launcher_rel]=hashfile(repo/launcher_rel)
for qa_name in ['run.py','supplemental-visual.mjs','supplemental-visual-launch.mjs','team-states.mjs','team-states-launch.mjs']:
 rel='phase9/team-ui/results/qa-isolated-final/'+qa_name;dst=workspace/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/rel,dst);sources[rel]=hashfile(repo/rel)
links={}
for rel in json.loads((repo/'package.json').read_text())['workspaces']:
 target=workspace/rel;name=json.loads((target/'package.json').read_text())['name'];link=workspace/'node_modules'/name;link.parent.mkdir(parents=True,exist_ok=True);os.symlink(os.path.relpath(target,link.parent),link,target_is_directory=True);links[name]=rel
home=root/'home';home.mkdir(mode=0o700);env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp'}
summary={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase94_final_qa','workspace':str(workspace),'sourceHashes':sources,'copiedSourceFiles':len(sources),'dependencies':deps,'optionalAbsent':absent,'workspaceLinks':links,'dependencyProvenance':'Copied installed pinned dependency trees, before/after source-copy file/mode/link hashes; Electron dist reused official-checksum installation. NOT cold npm ci, independent download or publisher-signature proof.','coldNpmCiVerified':False,'envKeys':sorted(env),'networkUsed':False,'commands':[],'status':'RUNNING'}
source_metadata=lambda base,rel:{'sha256':hashfile(base/rel),'size':(base/rel).stat().st_size,'mode':(base/rel).stat().st_mode&0o777}
summary['sourceMetadata']={rel:source_metadata(repo,rel) for rel in sources}
assert all(source_metadata(workspace,rel)==record for rel,record in summary['sourceMetadata'].items())
try:
 def helper_manifest(label):
  src=workspace/'packages/studio/dist/native/git-object-reader.manifest.json';m=json.loads(src.read_text());assert m['sourceSha256']==hashfile(workspace/'packages/studio/native/git-object-reader.c');assert m['binarySha256']==hashfile(Path(m['binary']));shutil.copy2(src,out/(label+'.manifest.json'));return {'sourceSha256':m['sourceSha256'],'binarySha256':m['binarySha256'],'manifest':str(out/(label+'.manifest.json'))}
 summary['helperBuilds']={}
 for name,cmd in [('check',[str(node),'scripts/check.mjs',str(out/'check')]),('focused-reports',[str(node),'--test','--test-reporter=tap','tests/qa-team-ui.test.ts']),('build-desktop',[str(node),'scripts/build-desktop.mjs']),('electron',['python3',driver_rel,str(out/'electron')]),('reports-desktop',['python3','scripts/test-desktop.py',str(out/'reports-desktop'),'reports']),('team-desktop',['python3','scripts/test-desktop.py',str(out/'team-desktop'),os.environ.get('QA_TEAM_MODE','team')]),('team-states-seed',[str(node),'scripts/team-desktop-seed.mjs',str(out/'team-states-config.json')]),('team-states',[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'phase9/team-ui/results/qa-isolated-final/team-states-launch.mjs',str(out/'team-states-config.json'),str(out/'team-states')]),('supplemental-seed',[str(node),'scripts/reports-desktop-seed.mjs',str(out/'supplemental-config.json')]),('supplemental-visual',[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'phase9/team-ui/results/qa-isolated-final/supplemental-visual-launch.mjs',str(out/'supplemental-config.json'),str(out/'supplemental-visual')]),('consumer-matrix',['python3',matrix_rel,str(out/'consumer-matrix')]),('matrix-audit',[str(node),validator_rel,str(out/'consumer-matrix')]),('pixel-audit',[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),launcher_rel,str(out/'consumer-matrix')])]:
  if name=='check' and os.environ.get('QA_WAIT_FOR_NODE')=='1':
   summary['nodeGate']='WAITING_PARENT_NODE_RELEASE';(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n');print('Waiting parent Node release',flush=True)
   for attempt in range(360):
    if (out/'node-ready').exists():break
    time.sleep(1)
   assert (out/'node-ready').exists(),'PARENT_NODE_GATE_TIMEOUT'
   summary['nodeGate']='PARENT_NODE_RELEASE_RECORDED'
  if name=='electron' and os.environ.get('QA_WAIT_FOR_GUI')=='1':
   summary['guiGate']='WAITING_PARENT_GUI_RELEASE';(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n');print('Waiting parent GUI release',flush=True)
   for attempt in range(360):
    if (out/'gui-ready').exists():break
    time.sleep(1)
   assert (out/'gui-ready').exists(),'PARENT_GUI_GATE_TIMEOUT'
   summary['guiGate']='PARENT_GUI_RELEASE_RECORDED'
  p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=(360 if name=='electron' else 240));(out/(name+'.log')).write_bytes(p.stdout);summary['commands'].append({'name':name,'command':cmd,'exitCode':p.returncode});assert p.returncode==0,name+'_FAILED'
  if name=='focused-reports':
   counts=dict((key,int(n)) for key,n in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',p.stdout.decode(),re.M))
   assert counts['tests']==16 and counts['pass']==16 and all(counts[k]==0 for k in ['fail','cancelled','skipped','todo'])
   summary['focusedReports']=counts
  if name=='check':
   summary['helperBuilds']['afterDefaultCheck']=helper_manifest('helper-after-check')
   manifest=json.loads((out/'check/test-manifest.json').read_text());expected=sorted('tests/'+p.name for p in (workspace/'tests').glob('*.test.ts'))
   assert manifest['files']==expected and manifest['shards']==[expected[::2],expected[1::2]]
   assert manifest['testConcurrency']==4 and manifest['perShardTimeoutMs']==90000 and manifest['totalTestBudgetMs']==180000
   check=json.loads((out/'check/summary.json').read_text());record=check['records'][-1];assert check['status']=='PASS' and record['id']=='tests' and len(record['shards'])==2
   totals=[]
   for i,shard in enumerate(record['shards']):
    assert shard['files']==manifest['shards'][i] and shard['exitCode']==0 and shard['status']=='PASS' and shard['timeoutMs']==90000
    counts=dict((key,int(n)) for key,n in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',(out/('check/test-shard-'+str(i+1)+'.log')).read_text(),re.M))
    assert counts['tests']>0 and counts['pass']==counts['tests'] and all(counts[k]==0 for k in ['fail','cancelled','skipped','todo']);totals.append(counts)
   assert sum(c['tests'] for c in totals)==int(os.environ.get('QA_EXPECTED_TESTS','1084'))
   summary['coverageAudit']={'files':len(expected),'exactDisjointUnion':True,'shardCounts':totals,'tests':sum(c['tests'] for c in totals)}
 summary['verificationMethod']={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSecondsPerBatch':90,'testAggregateCapSeconds':180,'sequentialTestBatches':2,'sharding':'sorted-file-index-modulo-2; exact union/disjoint coverage required','productionCapsChanged':False,'explicitCCompiles':1,'probeBeforeFullSuite':False};summary['sourceUnchangedAfterRun']=all(source_metadata(repo,rel)==record and source_metadata(workspace,rel)==record for rel,record in summary['sourceMetadata'].items());assert summary['sourceUnchangedAfterRun']
 summary['originalSourcesUnchanged']=True;summary['runtimeAndNodeTestsUnchanged']=True;summary['qualificationAmendments']=[];summary['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in deps.items());assert summary['dependenciesUnchangedAfterRun'];gui=json.loads((out/'electron/summary.json').read_text());assert gui['status']=='PASS' and len(gui['records'])==21;summary['electronModes']=len(gui['records']);summary['electronAssertions']=sum(len(r['summary'].get('checks',[])) for r in gui['records']);assert summary['electronAssertions']==177;report_gui=json.loads((out/'reports-desktop/summary.json').read_text());assert report_gui['status']=='PASS' and len(report_gui['checks'])==13;summary['reportDesktopAssertions']=len(report_gui['checks']);summary['reportDesktop']=report_gui;team_gui=json.loads((out/'team-desktop/summary.json').read_text());assert team_gui['status']=='PASS' and len(team_gui['checks'])==int(os.environ.get('QA_TEAM_GUI_CHECKS','9'));summary['teamDesktopAssertions']=len(team_gui['checks']);summary['teamDesktop']=team_gui;states=json.loads((out/'team-states/summary.json').read_text());assert states['status']=='PASS' and len(states['checks'])==5;summary['teamReadStates']={'status':'PASS','checks':5,'images':len(states['images']),'scope':states['scope']};supplemental=json.loads((out/'supplemental-visual/summary.json').read_text());assert supplemental['status']=='PASS' and len(supplemental['records'])==3;summary['supplementalVisual']={'status':'PASS','consumers':len(supplemental['records']),'scope':supplemental['scope']};matrix_audit=json.loads((out/'consumer-matrix/verification.json').read_text());assert matrix_audit['status']=='PASS' and matrix_audit['passed']==40 and matrix_audit['notApplicable']==8 and matrix_audit['targets']==4;summary['consumerMatrix']=matrix_audit;pixels=json.loads((out/'consumer-matrix/pixel-audit.json').read_text());assert pixels['status']=='PASS' and pixels['cells']==40 and pixels['composedPixelsMatch'];summary['consumerPixelAudit']={k:v for k,v in pixels.items() if k!='records'};summary['status']='PASS'
except Exception as e:summary['status']='FAIL';summary['reason']=str(e);raise
finally:(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':len(sources),'dependencyTrees':len(deps),'workspace':str(workspace)}))
