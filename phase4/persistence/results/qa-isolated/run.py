from pathlib import Path
import os,sys,json,hashlib,shutil,tempfile,subprocess,datetime
repo=Path.cwd().resolve(); evidence=repo/'phase4/persistence/results/qa-isolated'; reference=json.loads(Path('/private/tmp/agent-studio-phase1-npm-reference.json').read_text());npm=Path(reference['npmCli']);runtime=Path(reference['runtimeRoot']);node=Path(shutil.which('node')).resolve()
root=Path(tempfile.mkdtemp(prefix='agent-studio-qa-rule-persistence-isolated-',dir='/private/tmp')).resolve();workspace=root/'source';workspace.mkdir(mode=0o700)
sourcefiles={}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def copyfile(src):
 if src.is_symlink() or not src.is_file():raise RuntimeError('SOURCE_NOT_REGULAR:'+str(src))
 rel=src.relative_to(repo);dst=workspace/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst);assert digest(src)==digest(dst);sourcefiles[str(rel)]=digest(src)
for name in ['package.json','package-lock.json']+[p.name for p in repo.glob('tsconfig*.json')]:copyfile(repo/name)
for top in ['packages','tests','scripts']:
 for at,dirs,files in os.walk(repo/top):
  dirs[:]=[d for d in dirs if d not in ['dist','node_modules','.git']]
  for name in sorted(files):
   if name.endswith('.tsbuildinfo'):continue
   copyfile(Path(at)/name)
home=root/'home';home.mkdir(mode=0o700);cache=root/'cache';cache.mkdir(mode=0o700)
# Cache starts private/empty, then seeds only local npm content-addressed packages.
shutil.copytree(runtime/'cache/_cacache',cache/'_cacache')
userconfig=root/'empty-user.npmrc';userconfig.write_text('');globalconfig=root/'empty-global.npmrc';globalconfig.write_text('')
env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':str(home),'TMPDIR':'/private/tmp','NPM_CONFIG_USERCONFIG':str(userconfig),'NPM_CONFIG_GLOBALCONFIG':str(globalconfig),'NPM_CONFIG_CACHE':str(cache)}
commands=[]
def run(label,args,timeout):
 p=subprocess.run(args,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout);(evidence/(label+'.log')).write_bytes(p.stdout);commands.append({'id':label,'command':args,'exitCode':p.returncode});
 if p.returncode:raise RuntimeError(label+'_FAILED')
summary={'recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sameReviewer':True,'reviewer':'/root/phase0_qa','workspace':str(workspace),'sourceHashes':sourcefiles,'copiedSourceFiles':len(sourcefiles),'excluded':['dist','node_modules','*.tsbuildinfo','.git','auth/profile/control stores'],'envKeys':sorted(env),'TMPDIR':'/private/tmp','npmCli':str(npm),'npmCliSha256':digest(npm),'cache':'private new cache, seeded only from authorized local pinned npm _cacache; not user cache/config','commands':commands,'status':'RUNNING'}
try:
 run('npm-version',[str(node),str(npm),'--version'],20)
 assert (evidence/'npm-version.log').read_text().strip()=='11.6.2'
 run('install',[str(node),str(npm),'ci','--offline','--ignore-scripts','--no-audit','--no-fund'],60)
 run('runner',[str(node),'scripts/check.mjs',str(evidence/'check')],120)
 final=json.loads((evidence/'check/summary.json').read_text());assert final['status']=='PASS'
 summary['sourceUnchangedAfterRun']=all(digest(repo/rel)==h and digest(workspace/rel)==h for rel,h in sourcefiles.items());assert summary['sourceUnchangedAfterRun']
 summary['status']='PASS'
except Exception as e:
 summary['status']='FAIL';summary['reason']=str(e);raise
finally:
 (evidence/'reproduction.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'status':summary['status'],'sourceFiles':len(sourcefiles),'workspace':str(workspace)}))
