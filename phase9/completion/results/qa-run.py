from pathlib import Path
import os,json,hashlib,shutil,tempfile,subprocess,datetime,re,sys,time
repo=Path.cwd().resolve();out=repo/'phase9/completion/results/qa-final';out.mkdir(parents=True,exist_ok=True)
root=Path(tempfile.mkdtemp(prefix='agent-studio-qa-phase9-completion-',dir='/private/tmp'));workspace=root/'source';workspace.mkdir(mode=0o700)
node=Path('/Applications/ChatGPT.app/Contents/Resources/node');sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
metadata=lambda p:{'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
sources={}
def copy(rel):
 src=repo/rel;dst=workspace/rel;dst.parent.mkdir(parents=True,exist_ok=True);assert src.is_file() and not src.is_symlink();shutil.copy2(src,dst);sources[rel]=metadata(src);assert metadata(dst)==sources[rel]
for name in ['package.json','package-lock.json']+[p.name for p in repo.glob('tsconfig*.json')]:copy(name)
for top in ['apps','packages','scripts','tests']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','.git','__pycache__']]
  for name in sorted(files):
   if not name.endswith('.tsbuildinfo'):copy(str((Path(at)/name).relative_to(repo)))
for rel in ['phase9/consistency/app-scan.json','phase9/reports/results/run-electron.py','phase9/completion/results/qa-run.py','phase9/completion/results/qa-acceptance-audit.mjs']:copy(rel)
def tree(base):
 result={}
 for at,dirs,files in os.walk(base):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(base))
   if p.is_symlink():assert p.resolve().is_relative_to(base.resolve());result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]=metadata(p)
 return dict(sorted(result.items()))
deps={};absent=[]
for rel,record in json.loads((repo/'package-lock.json').read_text())['packages'].items():
 if not rel.startswith('node_modules/') or record.get('link'):continue
 src=repo/rel
 if not src.exists():absent.append(rel);continue
 assert src.is_dir() and not src.is_symlink();before=tree(src);dst=workspace/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(src,dst,symlinks=True);assert tree(dst)==before;assert json.loads((src/'package.json').read_text())['version']==record['version'];deps[rel]={'version':record['version'],'files':before}
links={}
for rel in json.loads((repo/'package.json').read_text())['workspaces']:
 name=json.loads((workspace/rel/'package.json').read_text())['name'];p=workspace/'node_modules'/name;p.parent.mkdir(parents=True,exist_ok=True);os.symlink(os.path.relpath(workspace/rel,p.parent),p,target_is_directory=True);links[name]=rel
home=root/'home';home.mkdir(mode=0o700);env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp','DEVELOPER_DIR':'/Library/Developer/CommandLineTools'}
summary={'status':'RUNNING','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/mobile_sources_qa','workspace':str(workspace),'sourceMetadata':sources,'sourceHashes':{r:m['sha256'] for r,m in sources.items()},'sourceFiles':len(sources),'dependencies':deps,'optionalAbsent':absent,'workspaceLinks':links,'envKeys':sorted(env),'networkUsed':False,'coldNpmCiVerified':False,'dependencyProvenance':'Pinned installed dependency trees copied; file hash/size/mode/link verified before/after. No download or publisher signature qualification.','commands':[],'releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
try:
 for name,cmd,cap in [('check',[str(node),'scripts/check.mjs',str(out/'check')],240),('focused',[str(node),'--test','--test-concurrency=1','--test-reporter=tap','tests/qa-source-import.test.ts','tests/qa-phase9-closing.test.ts'],90),('acceptance-audit',[str(node),'phase9/completion/results/qa-acceptance-audit.mjs',str(out)],30),('build-desktop',[str(node),'scripts/build-desktop.mjs'],60),('electron',['/usr/bin/python3','phase9/reports/results/run-electron.py',str(out/'electron')],360),('sources-electron',['/usr/bin/python3','scripts/test-desktop.py',str(out/'sources-electron'),'sources'],50),('source-import-electron',['/usr/bin/python3','scripts/test-desktop.py',str(out/'source-import-electron'),'source-import'],50),('source-files-electron',['/usr/bin/python3','scripts/test-desktop.py',str(out/'source-files-electron'),'source-files'],50),('team-electron',['/usr/bin/python3','scripts/test-desktop.py',str(out/'team-electron'),'team'],50),('reports-electron',['/usr/bin/python3','scripts/test-desktop.py',str(out/'reports-electron'),'reports'],50),('resolution-electron',['/usr/bin/python3','scripts/test-desktop.py',str(out/'resolution-electron'),'resolution'],50)]:
  if name=='check' and os.environ.get('QA_WAIT_FOR_NODE')=='1':
   summary['nodeGate']='WAITING_PARENT_RELEASE';(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n');print('Waiting Node release',flush=True)
   for i in range(600):
    if (out/'node-ready').exists():break
    time.sleep(1)
   assert (out/'node-ready').exists(),'NODE_GATE_TIMEOUT'
   summary['nodeGate']='PARENT_RELEASE_RECORDED'
  if name=='electron' and os.environ.get('QA_WAIT_FOR_GUI')=='1':
   summary['guiGate']='WAITING_PARENT_RELEASE';(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n');print('Waiting GUI release',flush=True)
   for i in range(600):
    if (out/'gui-ready').exists():break
    time.sleep(1)
   assert (out/'gui-ready').exists(),'GUI_GATE_TIMEOUT'
   summary['guiGate']='PARENT_RELEASE_RECORDED'
  start=time.monotonic();r=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=cap);(out/(name+'.log')).write_bytes(r.stdout);summary['commands'].append({'name':name,'command':cmd,'exitCode':r.returncode,'durationSeconds':round(time.monotonic()-start,3),'timeoutSeconds':cap});assert r.returncode==0,name+'_FAILED'
  if name=='check':
   m=json.loads((out/'check/test-manifest.json').read_text());expected=sorted('tests/'+p.name for p in (workspace/'tests').glob('*.test.ts'));assert m['files']==expected and m['shards']==[expected[::2],expected[1::2]];assert m['testConcurrency']==4 and m['perShardTimeoutMs']==90000 and m['totalTestBudgetMs']==180000
   counts=[]
   for i in [1,2]:
    c=dict((k,int(v)) for k,v in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',(out/f'check/test-shard-{i}.log').read_text(),re.M));assert c['tests']==c['pass'] and all(c[k]==0 for k in ['fail','cancelled','skipped','todo']);counts.append(c)
   summary['coverageAudit']={'files':len(expected),'tests':sum(c['tests'] for c in counts),'shards':counts,'exactDisjointUnion':True,'testConcurrency':4,'perShardTimeoutMs':90000,'totalTestBudgetMs':180000}
   summary['derivedHelpers']={}
   for helper in ['git-object-reader','source-file-reader']:
    rel='packages/studio/dist/native/'+helper;manifest=read_manifest=json.loads((workspace/(rel+'.manifest.json')).read_text());assert manifest['binarySha256']==sha(workspace/rel);assert manifest['platform']=='darwin' and manifest['arch']=='arm64';summary['derivedHelpers'][rel]={'binary':metadata(workspace/rel),'manifest':manifest};(out/('derived-'+helper+'.manifest.json')).write_text(json.dumps(manifest,indent=2)+'\n')
  if name=='focused':
   c=dict((k,int(v)) for k,v in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',r.stdout.decode(),re.M));assert c['tests']==c['pass'] and all(c[k]==0 for k in ['fail','cancelled','skipped','todo']);summary['focused']=c
 summary['sourceUnchanged']=all(metadata(repo/rel)==record and metadata(workspace/rel)==record for rel,record in sources.items());assert summary['sourceUnchanged']
 summary['dependenciesUnchanged']=all(tree(repo/rel)==record['files'] and tree(workspace/rel)==record['files'] for rel,record in deps.items());assert summary['dependenciesUnchanged']
 summary['derivedHelpersUnchanged']=all(metadata(workspace/rel)==record['binary'] and json.loads((workspace/(rel+'.manifest.json')).read_text())==record['manifest'] for rel,record in summary['derivedHelpers'].items());assert summary['derivedHelpersUnchanged']
 gui=json.loads((out/'electron/summary.json').read_text());assert gui['status']=='PASS' and len(gui['records'])==21;summary['legacyGui']={'modes':21,'checks':sum(len(r['summary'].get('checks',[])) for r in gui['records'])};assert summary['legacyGui']['checks']==177
 
 for name in ['sources-electron','source-import-electron','source-files-electron','team-electron','reports-electron','resolution-electron']:
  gui=json.loads((out/name/'summary.json').read_text());assert gui['status']=='PASS';summary[name]={'checks':len(gui['checks'])}
 summary['status']='PASS'
except Exception as e:summary['status']='FAIL';summary['reason']=str(e);raise
finally:(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items() if k not in ['sourceMetadata','sourceHashes','dependencies','workspaceLinks']}))
