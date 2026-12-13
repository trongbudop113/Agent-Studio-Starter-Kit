from pathlib import Path
import os,json,hashlib,shutil,subprocess,time,datetime,re
repo=Path.cwd().resolve();base=repo/'phase9/completion/results/qa-final';out=base/'ui-amendment';out.mkdir(parents=True,exist_ok=True)
original=json.loads((base/'reproduction.json').read_text());workspace=Path(original['workspace']);assert original['status']=='PASS'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
metadata=lambda p:{'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
expected=['apps/desktop/source-view.jsx','apps/desktop/i18n.mjs','apps/desktop/style.css','tests/source-import-desktop-smoke.mjs']
changed=[r for r,m in original['sourceMetadata'].items() if metadata(repo/r)!=m];assert sorted(changed)==sorted(expected),(changed,expected)
assert all(metadata(workspace/r)==m for r,m in original['sourceMetadata'].items())
preserved={}
for at,dirs,files in os.walk(base):
 dirs[:]=[d for d in dirs if d not in ['ui-amendment','private-profile']]
 for name in files:
  p=Path(at)/name
  if name!='qualified-reproduction.json' and not p.is_symlink():preserved[str(p.relative_to(base))]=metadata(p)
qualified=dict(original['sourceMetadata']);delta=[]
for r in expected:
 old=workspace/r;before=out/'before'/r;before.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(old,before)
 shutil.copy2(repo/r,old);qualified[r]=metadata(repo/r);assert metadata(old)==qualified[r]
 after=out/'after'/r;after.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(old,after)
 delta.append({'path':r,'before':original['sourceMetadata'][r],'after':qualified[r]})
for r in ['phase9/completion/results/qa-ui-static-audit.mjs']:
 p=workspace/r;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/r,p);assert sha(p)==sha(repo/r)
summary={'status':'RUNNING','reviewer':'/root/mobile_sources_qa','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'workspace':str(workspace),'originalReproductionSha256':sha(base/'reproduction.json'),'originalProofFiles':preserved,'amendment':delta,'qualifiedSourceMetadata':qualified,'qualifiedSourceHashes':{r:m['sha256'] for r,m in qualified.items()},'originalSourcesUnchanged':False,'backendAndNodeTestSourcesUnchanged':True,'uiRuntimeChanged':True,'resourceCapsUnchanged':True,'tools':{r:sha(repo/r) for r in ['phase9/completion/results/qa-ui-amend.py','phase9/completion/results/qa-ui-static-audit.mjs']},'commands':[],'releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
node=Path('/Applications/ChatGPT.app/Contents/Resources/node');env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(workspace.parent/'home'),'TMPDIR':'/private/tmp','DEVELOPER_DIR':'/Library/Developer/CommandLineTools'}
def tree(base):
 result={}
 for at,dirs,files in os.walk(base):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(base))
   if p.is_symlink():assert p.resolve().is_relative_to(base.resolve());result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]=metadata(p)
 return dict(sorted(result.items()))
try:
 (out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n');print('Waiting amendment release',flush=True)
 for i in range(600):
  if (out/'ready').exists():break
  time.sleep(1)
 assert (out/'ready').exists(),'AMENDMENT_GATE_TIMEOUT'
 commands=[('related-node',[str(node),'--test','--test-concurrency=4','--test-reporter=tap','tests/design-consistency.test.ts','tests/qa-design-consistency.test.ts','tests/qa-consumer-matrix.test.ts','tests/phase6-completion.test.ts'],90),('acceptance-audit',[str(node),'phase9/completion/results/qa-ui-static-audit.mjs',str(base),str(out)],30),('build-desktop',[str(node),'scripts/build-desktop.mjs'],60)]+[(name,['/usr/bin/python3','scripts/test-desktop.py',str(out/name),name],50) for name in ['source-import','sources','source-files','team','reports','resolution']]
 for name,cmd,cap in commands:
  start=time.monotonic();p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=cap);(out/(name+'.log')).write_bytes(p.stdout);summary['commands'].append({'name':name,'command':cmd,'exitCode':p.returncode,'durationSeconds':round(time.monotonic()-start,3),'timeoutSeconds':cap});assert p.returncode==0,name+'_FAILED'
 related=dict((k,int(v)) for k,v in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',(out/'related-node.log').read_text(),re.M));assert related['tests']==related['pass'] and all(related[k]==0 for k in ['fail','cancelled','skipped','todo']);summary['relatedNode']=related
 gui={}
 for name in ['source-import','sources','source-files','team','reports','resolution']:
  s=json.loads((out/name/'summary.json').read_text());assert s['status']=='PASS';gui[name]=len(s['checks'])
 assert sum(gui.values())==60;summary['affectedGui']={'modes':6,'checks':60,'byMode':gui}
 summary['originalProofPreserved']=all(metadata(base/r)==m for r,m in preserved.items());assert summary['originalProofPreserved']
 summary['qualifiedSourcesVerified']=all(metadata(repo/r)==m and metadata(workspace/r)==m for r,m in qualified.items());assert summary['qualifiedSourcesVerified']
 summary['dependenciesUnchanged']=all(tree(repo/r)==d['files'] and tree(workspace/r)==d['files'] for r,d in original['dependencies'].items());assert summary['dependenciesUnchanged']
 summary['derivedHelpersUnchanged']=all(metadata(workspace/r)==d['binary'] and json.loads((workspace/(r+'.manifest.json')).read_text())==d['manifest'] for r,d in original['derivedHelpers'].items());assert summary['derivedHelpersUnchanged']
 summary['toolsUnchanged']=all(sha(repo/r)==h for r,h in summary['tools'].items());assert summary['toolsUnchanged'];summary['status']='PASS'
except Exception as e:summary['status']='FAIL';summary['reason']=str(e);raise
finally:(out/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n')
qualifiedSummary={'status':'PASS','reviewer':'/root/mobile_sources_qa','initialReproduction':'phase9/completion/results/qa-final/reproduction.json','initialReproductionSha256':sha(base/'reproduction.json'),'uiAmendmentReproduction':'phase9/completion/results/qa-final/ui-amendment/reproduction.json','uiAmendmentReproductionSha256':sha(out/'reproduction.json'),'sourceUnchanged':False,'originalProofPreserved':True,'backendAndNodeTestSourcesUnchanged':True,'uiRuntimeChanged':True,'qualifiedSourceMetadata':qualified,'qualifiedSourceHashes':summary['qualifiedSourceHashes'],'finalQualifiedSourcesVerified':True,'dependenciesUnchanged':True,'derivedHelpersUnchanged':True,'fullNodeBeforeUiAmendment':1193,'fullTestFiles':143,'focusedBeforeUiAmendment':24,'focusedIncludedInFull':True,'guiBeforeUiAmendment':{'modes':27,'checks':237},'relatedNodeAfterUiAmendment':related,'affectedGuiAfterUiAmendment':summary['affectedGui'],'acceptanceAudit':'phase9/completion/results/qa-final/ui-amendment/acceptance-audit.json','releaseStatus':'BLOCKED','nativeEnabled':False,'mergeEnabled':False}
(base/'qualified-reproduction.json').write_text(json.dumps(qualifiedSummary,indent=2)+'\n');print(json.dumps({k:v for k,v in qualifiedSummary.items() if k not in ['qualifiedSourceMetadata','qualifiedSourceHashes']}),flush=True)
