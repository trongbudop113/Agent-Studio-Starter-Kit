from pathlib import Path
import os,json,hashlib,subprocess,shutil,tempfile,datetime,time
repo=Path.cwd().resolve();out=repo/'phase9/light-resolution/results/qa-final';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();meta=lambda p:{'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
original=out/'reproduction.json';before=out/'reproduction-before-icc-normalization.json';assert not before.exists();shutil.copy2(original,before);q=json.loads(before.read_text());assert q['status']=='FAIL' and q['reason']=='pixel-audit_FAILED';workspace=Path(q['workspace']);producer='tests/consumer-matrix-desktop-smoke.mjs';changes=[p for p,m in q['sourceMetadata'].items() if meta(repo/p)!=m];assert changes==[producer],changes
assert meta(workspace/producer)==q['sourceMetadata'][producer];shutil.copy2(workspace/producer,out/'matrix-producer-before.mjs');shutil.copy2(repo/producer,workspace/producer);after=meta(repo/producer);assert after==meta(workspace/producer);shutil.copy2(repo/producer,out/'matrix-producer-after.mjs')
amendment={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'path':producer,'before':q['sourceMetadata'][producer],'after':after,'scope':'GUI screenshot producer only: decode retained ICC PNG before bitmap composition; strict pixel assertion, runtime, Node tests, caps and dependencies unchanged.'};(out/'matrix-producer-amendment.json').write_text(json.dumps(amendment,indent=2)+'\n')
assert not (out/'consumer-matrix-before-icc-normalization').exists();(out/'consumer-matrix').rename(out/'consumer-matrix-before-icc-normalization')
node=Path('/Applications/ChatGPT.app/Contents/Resources/node');home=Path(tempfile.mkdtemp(prefix='qa-normalization-home-',dir='/private/tmp'));env={'HOME':str(home),'TMPDIR':'/private/tmp','PATH':str(node.parent)+':/usr/bin:/bin'};commands=[]
try:
 for name,cmd,cap in [('consumer-matrix-fixed',['python3','phase9/light-resolution/results/run-matrix.py',str(out/'consumer-matrix')],240),('matrix-verification-fixed',[str(node),'phase9/light-resolution/results/qa-validate-matrix.mjs',str(out/'consumer-matrix')],30),('pixel-audit-fixed',[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'phase9/light-resolution/results/qa-pixel-audit-launch.mjs',str(out/'consumer-matrix')],50)]:
  start=time.monotonic();r=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=cap);(out/(name+'.log')).write_bytes(r.stdout);commands.append({'name':name,'command':cmd,'exitCode':r.returncode,'durationSeconds':round(time.monotonic()-start,3),'timeoutSeconds':cap});assert r.returncode==0,name+'_FAILED'
 with tempfile.TemporaryDirectory(prefix='qa-light-final-',dir='/private/tmp') as lightHome:
  lightEnv={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':lightHome,'TMPDIR':lightHome};config=Path(lightHome)/'fixture.json'
  seed=subprocess.run([str(node),'scripts/desktop-seed.mjs',str(config)],cwd=workspace,env=lightEnv,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=30);(out/'light-seed.log').write_bytes(seed.stdout);assert seed.returncode==0
  r=subprocess.run([str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'phase9/light-resolution/results/qa-light-launch.mjs',str(config),str(out/'light-navigation')],cwd=workspace,env=lightEnv,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=50);(out/'light-navigation.log').write_bytes(r.stdout);assert r.returncode==0,'LIGHT_NAVIGATION_FAILED'
 def tree(base):
  result={}
  for at,dirs,files in os.walk(base):
   for name in sorted(dirs+files):
    p=Path(at)/name;rel=str(p.relative_to(base))
    if p.is_symlink():assert p.resolve().is_relative_to(base.resolve());result[rel]={'link':os.readlink(p)}
    elif p.is_file():result[rel]=meta(p)
  return dict(sorted(result.items()))
 qualified=dict(q['sourceMetadata']);qualified[producer]=after
 assert all(meta(repo/p)==m and meta(workspace/p)==m for p,m in qualified.items())
 assert all(tree(repo/p)==record['files'] and tree(workspace/p)==record['files'] for p,record in q['dependencies'].items())
 q.update(status='PASS',sourceUnchanged=False,originalAllSourceUnchanged=False,runtimeAndNodeTestsUnchanged=True,finalQualifiedSourcesVerified=True,dependenciesUnchanged=True,qualifiedSourceMetadata=qualified,qualifiedSourceHashes={p:m['sha256'] for p,m in qualified.items()},qualificationAmendments=[amendment],reason=None)
 q['qualificationCommands']=commands;q['historicalFailureReproductionSha256']=sha(before);q['consumerMatrix']=json.loads((out/'consumer-matrix/verification.json').read_text());q['pixelAudit']=json.loads((out/'consumer-matrix/pixel-audit.json').read_text());q['lightNavigation']=json.loads((out/'light-navigation/summary.json').read_text());assert q['consumerMatrix']['passed']==40 and q['consumerMatrix']['notApplicable']==8 and q['pixelAudit']['composedPixelsMatch'] and len(q['lightNavigation']['records'])==40
 gui=json.loads((out/'electron/summary.json').read_text());assert gui['status']=='PASS' and len(gui['records'])==21;q['legacyGui']={'modes':21,'checks':sum(len(r['summary']['checks']) for r in gui['records'])};assert q['legacyGui']['checks']==177
 for n,count in [('reports-desktop',13),('team-desktop',9),('resolution-desktop',9)]:
  g=json.loads((out/n/'summary.json').read_text());assert g['status']=='PASS' and len(g['checks'])==count;q[n]={'status':'PASS','checks':count}
except Exception as e:q['status']='FAIL';q['normalizationReason']=str(e);raise
finally:original.write_text(json.dumps(q,indent=2)+'\n')
print(json.dumps({'status':q['status'],'sources':len(qualified),'dependencies':len(q['dependencies']),'runtimeAndNodeTestsUnchanged':q['runtimeAndNodeTestsUnchanged'],'originalAllSourceUnchanged':False,'guiProducerAmendments':1}))
