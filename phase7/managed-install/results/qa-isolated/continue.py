from pathlib import Path
import os,json,hashlib,shutil,subprocess,sys,time
repo=Path.cwd();out=repo/'phase7/managed-install/results/qa-isolated';initial=json.loads((out/'reproduction.json').read_text());workspace=Path(initial['workspace']);node=Path(shutil.which('node')).resolve();env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(workspace.parent/'home'),'TMPDIR':'/private/tmp'};hashfile=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
ns={'Path':Path,'os':os,'hashfile':hashfile};code=(out/'run.py').read_text();exec(code[code.index('def tree(path):'):code.index('lock=json.loads')],ns);tree=ns['tree']
summary={**initial,'status':'RUNNING_EXACT_RETEST','initialAttemptStatus':'FAIL','initialFailure':'799/801; QA-H02 and QA-N02 CLI_VERSION_UNVERIFIED in synthetic fixtures; root cause unproven','continuationCommands':[],'capsChanged':False,'noRecompile':True}
def command(name,args,timeout=120):
 started=time.monotonic();p=subprocess.run(args,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout);(out/(name+'.log')).write_bytes(p.stdout);summary['continuationCommands'].append({'name':name,'command':args,'exitCode':p.returncode,'durationMs':round((time.monotonic()-started)*1000),'timeoutMs':timeout*1000});return p
try:
 focus=command('focused-cli-retest',[str(node),'--test','--test-name-pattern=QA-H02|QA-N02','--test-reporter=tap','tests/qa-managed-cli.test.ts','tests/qa-native-qualification.test.ts'],30);assert focus.returncode==0,'FOCUSED_CLI_RETEST_FAILED'
 files=sorted(str(p.relative_to(workspace)) for p in (workspace/'tests').glob('*.test.ts'))
 test=command('tests-default-retest',[str(node),'--test','--test-concurrency=4','--test-reporter=tap',*files],90);assert test.returncode==0,'EXACT_DEFAULT_NODE_RETEST_FAILED_STOP_HEAVY'
 assert b'# tests 801' in test.stdout and b'# fail 0' in test.stdout
 hm=workspace/'packages/studio/dist/native/git-object-reader.manifest.json';manifest=json.loads(hm.read_text());assert hashfile(Path(manifest['binary']))==manifest['binarySha256'];shutil.copy2(hm,out/'helper-after-initial-build.manifest.json');summary['helperBuilds']={'initialCompilation':{'sourceSha256':manifest['sourceSha256'],'binarySha256':manifest['binarySha256'],'manifest':str(out/'helper-after-initial-build.manifest.json')}}
 modes=['baseline','projects','tasks','git','git-reader','git-packed','git-diff','project-registration','task-creation','evidence','operator','review-control','worktree-registration','agent-role','accounts','rules','rule-lifecycle','completion']
 commands=[('build-desktop',[str(node),'scripts/build-desktop.mjs'])]+[('runtime-'+m,[sys.executable,'scripts/test-desktop.py',str(out/('runtime-'+m)),*([m] if m!='baseline' else [])]) for m in modes]+[('focused-package',[sys.executable,'phase7/managed-install/results/qa-managed-history.py']),('managed-e2e',[sys.executable,'phase7/managed-install/results/qa-managed-e2e.py',str(out/'managed-e2e')])]
 for name,args in commands:
  p=command(name,args);assert p.returncode==0,name+'_FAILED'
 summary['sourceUnchangedAfterRun']=all(hashfile(repo/rel)==digest and hashfile(workspace/rel)==digest for rel,digest in initial['sourceHashes'].items());assert summary['sourceUnchangedAfterRun']
 summary['dependenciesUnchangedAfterRun']=all(tree(repo/key)==record['files'] and tree(workspace/key)==record['files'] for key,record in initial['dependencies'].items());assert summary['dependenciesUnchangedAfterRun']
 summary['verificationMethod']={'initialScriptsCheckStatus':'FAIL_NODE_799_OF_801','initialBuildHelperTypecheck':'PASS','focusedCliExactRetest':'PASS_2_OF_2','exactDefaultNodeRetest':'PASS_801_OF_801','testConcurrency':4,'testCommandCapSeconds':90,'electronCapSeconds':50,'productionCapsChanged':False,'explicitCCompiles':1,'fullScriptsCheckRerun':False,'sourceTransientMutation':'Synthetic CSS comment for historical artifact rollback, restored before finalhashcheck'}
 summary['status']='PASS_AFTER_RETEST'
except Exception as e:summary['status']='FAIL';summary['continuationFailure']=str(e);raise
finally:(out/'reproduction-final.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':summary['copiedSourceFiles'],'dependencyTrees':len(summary['dependencies']),'workspace':str(workspace)}))
