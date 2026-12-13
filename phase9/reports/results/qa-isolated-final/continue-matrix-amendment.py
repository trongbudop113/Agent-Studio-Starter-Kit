from pathlib import Path
import json,hashlib,os,shutil,subprocess,datetime
repo=Path.cwd().resolve();out=repo/'phase9/reports/results/qa-isolated-final';q=json.loads((out/'reproduction.json').read_text());workspace=Path(q['workspace']);producer='tests/consumer-matrix-desktop-smoke.mjs';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();metadata=lambda p:{'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
assert q['status']=='FAIL' and q['reason']=='consumer-matrix_FAILED'
assert [c['name'] for c in q['commands']]==['check','focused-reports','build-desktop','electron','consumer-matrix']
assert all(c['exitCode']==0 for c in q['commands'][:-1]) and q['commands'][-1]['exitCode']!=0
assert (out/'matrix-before-producer-amendment/archive-manifest.json').exists()
original=q['sourceMetadata'];changes=[rel for rel,record in original.items() if metadata(repo/rel)!=record];assert changes==[producer],changes
assert all(metadata(workspace/rel)==record for rel,record in original.items())
def tree(path):
 values={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   p=Path(at)/name;rel=str(p.relative_to(path))
   if p.is_symlink():values[rel]={'link':os.readlink(p)}
   elif p.is_file():values[rel]={'sha256':sha(p),'size':p.stat().st_size,'mode':p.stat().st_mode&0o777}
 return dict(sorted(values.items()))
assert all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in q['dependencies'].items())
before=original[producer];after=metadata(repo/producer);shutil.copy2(repo/producer,workspace/producer);assert metadata(workspace/producer)==after
amendment={'kind':'QA_MATRIX_PRODUCER_ONLY','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'path':producer,'before':before,'after':after,'reason':'Controlled focus diagnostic confirms Registry forwardTab crosses document boundary; test now uses same CDP ShiftTab-first/Tab-forward in-page path and bounded foreground paint. No product/backend, Node test, legacy GUI or assertion/cap changes.','originalFailure':'phase9/reports/results/qa-isolated-final/matrix-before-producer-amendment/reproduction.json','initialFailedCommand':q['commands'][-1],'unchangedScopes':['apps','packages','scripts','tests/*.test.ts','tests/office-desktop-smoke.mjs','all captured drivers except approved producer']}
(out/'producer-amendment.json').write_text(json.dumps(amendment,indent=2)+'\n')
q['originalSourceMetadata']=original.copy();q['qualificationAmendments']=[amendment];q['originalSourcesUnchanged']=False;q['runtimeAndNodeTestsUnchanged']=True;q['sourceMetadata'][producer]=after;q['sourceHashes'][producer]=after['sha256'];q['sourceUnchangedAfterRun']=False;q['sourceMetadataVerifiedAfterAmendment']=False;q['commandHistory']=q['commands'].copy();q['commands']=q['commands'][:-1];q['status']='RUNNING_STAGED_REQUALIFICATION';q.pop('reason',None)
shutil.rmtree(out/'consumer-matrix')
node=Path(shutil.which('node')).resolve();env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(workspace.parent/'home'),'TMPDIR':'/private/tmp'}
try:
 commands=[('consumer-matrix',['python3','phase9/consumer-qa/results/run-matrix.py',str(out/'consumer-matrix')]),('matrix-audit',[str(node),'phase9/reports/results/qa-isolated-final/validate-matrix.mjs',str(out/'consumer-matrix')]),('pixel-audit',[str(workspace/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'phase9/reports/results/qa-isolated-final/pixel-audit-launch.mjs',str(out/'consumer-matrix')])]
 for name,command in commands:
  p=subprocess.run(command,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=240);(out/(name+'.log')).write_bytes(p.stdout);record={'name':name,'command':command,'exitCode':p.returncode,'sourceStage':'after-approved-QA-producer-amendment'};q['commands'].append(record);q['commandHistory'].append(record);assert p.returncode==0,name+'_FAILED'
 q['sourceMetadataVerifiedAfterAmendment']=all(metadata(repo/rel)==record and metadata(workspace/rel)==record for rel,record in q['sourceMetadata'].items());assert q['sourceMetadataVerifiedAfterAmendment']
 q['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in q['dependencies'].items());assert q['dependenciesUnchangedAfterRun']
 q['verificationMethod']={'defaultScriptsCheckInvoked':True,'testConcurrency':4,'testCommandCapSecondsPerBatch':90,'testAggregateCapSeconds':180,'sequentialTestBatches':2,'sharding':'sorted-file-index-modulo-2 exact complete/disjoint union','productionCapsChanged':False,'stagedQualification':'Only QA matrix producer amended after inherited Node/legacy GUI passes; all4matrix/artifact/pixel stages rerun under explicit before/after provenance'}
 gui=json.loads((out/'electron/summary.json').read_text());assert gui['status']=='PASS' and len(gui['records'])==21;q['electronModes']=21;q['electronAssertions']=sum(len(r['summary'].get('checks',[])) for r in gui['records']);assert q['electronAssertions']==177
 matrix=json.loads((out/'consumer-matrix/verification.json').read_text());assert matrix['status']=='PASS' and matrix['passed']==40 and matrix['notApplicable']==8;q['consumerMatrix']=matrix
 pixels=json.loads((out/'consumer-matrix/pixel-audit.json').read_text());assert pixels['status']=='PASS' and pixels['cells']==40 and pixels['composedPixelsMatch'];q['consumerPixelAudit']={k:v for k,v in pixels.items() if k!='records'}
 assert q['coverageAudit']['tests']==1042 and q['coverageAudit']['files']==126 and q['focusedReports']['pass']==18
 q['status']='PASS'
except Exception as error:q['status']='FAIL';q['reason']=str(error);raise
finally:(out/'reproduction.json').write_text(json.dumps(q,indent=2)+'\n')
print(json.dumps({'status':q['status'],'sourceFiles':q['copiedSourceFiles'],'runtimeAndNodeTestsUnchanged':q['runtimeAndNodeTestsUnchanged'],'sourceMetadataVerifiedAfterAmendment':q['sourceMetadataVerifiedAfterAmendment'],'matrixCells':q.get('consumerMatrix',{}).get('passed')}))
