from pathlib import Path
import json,hashlib,shutil,subprocess,datetime,sys,re,os
repo=Path.cwd().resolve();out=repo/'phase9/consumer-qa/results/qa-isolated-final';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=out/'reproduction.json';qa=json.loads(p.read_text());assert qa['status']=='FAIL' and 'pixel-audit.mjs' in qa['reason'] and 'timed out' in qa['reason']
assert [c['name'] for c in qa['commands']]==['check','focused-consumer','build-desktop','electron','consumer-matrix','matrix-audit'] and all(c['exitCode']==0 for c in qa['commands'])
previous=out/'reproduction-before-pixel-bootstrap-fix.json';assert not previous.exists();shutil.copy2(p,previous)
workspace=Path(qa['workspace']);node=Path(shutil.which('node')).resolve()
launcher_rel='phase9/consumer-qa/results/qa-isolated-final/pixel-audit-launch.mjs';launcher=workspace/launcher_rel;assert not launcher.exists();shutil.copy2(repo/launcher_rel,launcher);assert sha(launcher)==sha(repo/launcher_rel)
metadata=lambda base,rel:{'sha256':sha(base/rel),'size':(base/rel).stat().st_size,'mode':(base/rel).stat().st_mode&0o777}
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   f=Path(at)/name;rel=str(f.relative_to(path))
   if f.is_symlink():
    assert f.resolve().is_relative_to(path.resolve());result[rel]={'link':os.readlink(f)}
   elif f.is_file():result[rel]={'sha256':sha(f),'size':f.stat().st_size,'mode':f.stat().st_mode&0o777}
 return dict(sorted(result.items()))
assert all(metadata(repo,rel)==record and metadata(workspace,rel)==record for rel,record in qa['sourceMetadata'].items())
command=[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),launcher_rel,str(out/'consumer-matrix')]
env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(workspace.parent/'home'),'TMPDIR':'/private/tmp'}
r=subprocess.run(command,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=50);(out/'pixel-audit-bootstrap-fixed.log').write_bytes(r.stdout);assert r.returncode==0,'PIXEL_AUDIT_FAILED'
pixels=json.loads((out/'consumer-matrix/pixel-audit.json').read_text());assert pixels['status']=='PASS' and pixels['cells']==40 and pixels['composedPixelsMatch']
qa['sourceUnchangedAfterRun']=all(metadata(repo,rel)==record and metadata(workspace,rel)==record for rel,record in qa['sourceMetadata'].items());assert qa['sourceUnchangedAfterRun']
qa['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in qa['dependencies'].items());assert qa['dependenciesUnchangedAfterRun']
assert qa['coverageAudit']['tests']==1018 and qa['coverageAudit']['files']==124 and qa['focusedConsumer']['tests']==14
manifest=json.loads((out/'check/test-manifest.json').read_text());expected=sorted('tests/'+f.name for f in (workspace/'tests').glob('*.test.ts'));assert manifest['files']==expected and manifest['shards']==[expected[::2],expected[1::2]]
assert manifest['testConcurrency']==4 and manifest['perShardTimeoutMs']==90000 and manifest['totalTestBudgetMs']==180000
gui=json.loads((out/'electron/summary.json').read_text());assert gui['status']=='PASS' and len(gui['records'])==21;qa['electronModes']=21;qa['electronAssertions']=sum(len(v['summary'].get('checks',[])) for v in gui['records']);assert qa['electronAssertions']==177
matrix=json.loads((out/'consumer-matrix/verification.json').read_text());assert matrix['status']=='PASS' and matrix['passed']==40 and matrix['notApplicable']==8;qa['consumerMatrix']=matrix
qa['consumerPixelAudit']={k:v for k,v in pixels.items() if k!='records'}
qa['verificationMethod']={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSecondsPerBatch':90,'testAggregateCapSeconds':180,'sequentialTestBatches':2,'sharding':'sorted-file-index-modulo-2; exact union/disjoint coverage audited','productionCapsChanged':False,'explicitCCompiles':1,'probeBeforeFullSuite':False}
qa['postCheckToolingFix']={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reason':'Direct Electron ESM entry awaited app.whenReady during bootstrap; bounded240s timeout. Dynamic launcher permits bootstrap. QA tooling only; runtime/tests/config/existingdrivers unchanged.','previousFailure':str(previous.relative_to(repo)),'previousFailureSha256':sha(previous),'newLauncher':launcher_rel,'newLauncherMetadata':metadata(repo,launcher_rel),'launcherCopyMetadata':metadata(workspace,launcher_rel),'oldAuditUnchanged':qa['sourceHashes']['phase9/consumer-qa/results/qa-isolated-final/pixel-audit.mjs']==sha(repo/'phase9/consumer-qa/results/qa-isolated-final/pixel-audit.mjs'),'command':command,'exitCode':r.returncode,'noHeavyRepeat':True,'additionalAuditSourceFiles':1,'addedSources':[{'path':launcher_rel,'sha256':sha(repo/launcher_rel),'addedAfterCheck':True}],'finalizer':str(Path(__file__).resolve().relative_to(repo)),'finalizerSha256':sha(Path(__file__).resolve())}
assert qa['postCheckToolingFix']['oldAuditUnchanged'];qa['commands'].append({'name':'pixel-audit-bootstrap-fixed','command':command,'exitCode':r.returncode});qa['status']='PASS';qa['previousReason']=qa.pop('reason');p.write_text(json.dumps(qa,indent=2)+'\n')
print(json.dumps({'status':'PASS','copiedSourceFiles':qa['copiedSourceFiles'],'extraAuditSourceFiles':1,'dependencyTrees':len(qa['dependencies']),'pixelCells':40,'rawTiles':pixels['rawTiles']}))
