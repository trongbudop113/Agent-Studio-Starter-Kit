from pathlib import Path
import os,json,hashlib,shutil,subprocess,datetime
repo=Path.cwd();out=repo/'phase9/report-ui/results/qa-isolated-final';path=out/'reproduction.json';initial=json.loads(path.read_text());assert initial['status']=='FAIL' and initial['reason']=='electron_FAILED';workspace=Path(initial['workspace']);node=Path(shutil.which('node')).resolve();sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def meta(p):return {'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
def stable():return all(meta(repo/p)==m and meta(workspace/p)==m for p,m in initial['sourceMetadata'].items())
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():assert p.resolve().is_relative_to(path.resolve());result[rel]={'link':os.readlink(p)}
   elif p.is_file():result[rel]=meta(p)
 return dict(sorted(result.items()))
assert stable();diag=json.loads((repo/'phase9/report-ui/results/qa-operator-diag/runtime/summary.json').read_text());assert diag['status']=='PASS' and len(diag['checks'])==8
shutil.copy2(path,out/'reproduction-before-operator-retest.json');shutil.copy2(out/'electron.log',out/'electron-before-operator-retest.log');(out/'electron').rename(out/'electron-before-operator-retest')
summary={**initial,'status':'RUNNING','commands':initial['commands'][:-1],'commandHistory':list(initial['commands']),'boundedLegacyRetest':{'allowedFullRetests':1,'firstFailure':'Operator mode Electron50s timeout after13earliermodes; original exact stage/cause UNKNOWN.','diagnostic':'QA-only logging instrumentation/freshfixture PASS8; both actualtwo-rAFscreenshots done, visible/focused. Does not prove original timeout cause.','frozenProducerChanged':False,'full21ModesRequired':True,'nodeGroupsRetainedBecauseInputsUnchanged':True}}
summary.pop('reason',None);env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(workspace.parent/'home'),'TMPDIR':'/private/tmp'}
commands=[('electron',['python3','phase9/reports/results/run-electron.py',str(out/'electron')]),('reports-desktop',['python3','scripts/test-desktop.py',str(out/'reports-desktop'),'reports']),('supplemental-seed',[str(node),'scripts/reports-desktop-seed.mjs',str(out/'supplemental-config.json')]),('supplemental-visual',[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'phase9/report-ui/results/qa-isolated-final/supplemental-visual-launch.mjs',str(out/'supplemental-config.json'),str(out/'supplemental-visual')]),('consumer-matrix',['python3','phase9/consumer-qa/results/run-matrix.py',str(out/'consumer-matrix')]),('matrix-audit',[str(node),'phase9/reports/results/qa-isolated-final/validate-matrix.mjs',str(out/'consumer-matrix')]),('pixel-audit',[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'phase9/reports/results/qa-isolated-final/pixel-audit-launch.mjs',str(out/'consumer-matrix')])]
try:
 for name,cmd in commands:
  p=subprocess.run(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=(360 if name=='electron' else 240));(out/(name+'.log')).write_bytes(p.stdout);record={'name':name,'command':cmd,'exitCode':p.returncode};summary['commands'].append(record);summary['commandHistory'].append(record);print(name,p.returncode,flush=True);assert p.returncode==0,name+'_FAILED';assert stable()
 legacy=json.loads((out/'electron/summary.json').read_text());assert legacy['status']=='PASS' and len(legacy['records'])==21 and all(r['exitCode']==0 and r['summary']['status']=='PASS' for r in legacy['records']);assert sum(len(r['summary']['checks']) for r in legacy['records'])==177
 reports=json.loads((out/'reports-desktop/summary.json').read_text());assert reports['status']=='PASS' and len(reports['checks'])==13
 supp=json.loads((out/'supplemental-visual/summary.json').read_text());assert supp['status']=='PASS' and len(supp['records'])==3 and all(r['view']['padding']==r['view']['detailPadding']=='16px' for r in supp['records'])
 matrix=json.loads((out/'consumer-matrix/verification.json').read_text());pixels=json.loads((out/'consumer-matrix/pixel-audit.json').read_text());assert matrix['status']=='PASS' and matrix['passed']==40 and matrix['notApplicable']==8 and matrix['targets']==4;assert pixels['status']=='PASS' and pixels['cells']==40 and pixels['composedPixelsMatch']
 assert all(tree(repo/key)==d['files'] and tree(workspace/key)==d['files'] for key,d in initial['dependencies'].items())
 summary.update({'status':'PASS','sourceUnchangedAfterRun':True,'originalSourcesUnchanged':True,'runtimeAndNodeTestsUnchanged':True,'qualificationAmendments':[],'dependenciesUnchangedAfterRun':True,'electronModes':21,'electronAssertions':177,'reportDesktopAssertions':13,'reportDesktop':reports,'supplementalVisual':{'status':'PASS','consumers':3,'scope':supp['scope']},'consumerMatrix':matrix,'consumerPixelAudit':{k:v for k,v in pixels.items() if k!='records'},'finalReviewedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()})
 summary['qaAdditionalToolHashes']={str(p.relative_to(repo)):sha(p) for p in [out/'resume-after-operator-timeout.py',repo/'phase9/report-ui/results/qa-operator-diag.mjs',repo/'phase9/report-ui/results/qa-operator-diag-launch.mjs']}
except Exception as e:summary['status']='FAIL';summary['reason']=str(e);raise
finally:path.write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':summary['copiedSourceFiles'],'allSourceUnchanged':True,'dependencyTrees':len(summary['dependencies']),'boundedFullLegacyRetest':1}))
