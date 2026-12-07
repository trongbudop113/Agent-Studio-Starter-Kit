from pathlib import Path
import json,hashlib,shutil,os,datetime
repo=Path.cwd();out=repo/'phase6/git-reader/results/qa-isolated';p=out/'reproduction.json';r=json.loads(p.read_text());shutil.copy2(p,out/'reproduction-source-drift.json');workspace=Path(r['workspace']);h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();changed=[n for n,d in r['sourceHashes'].items() if h(repo/n)!=d];assert changed==['packages/studio/src/git.ts'];n=changed[0];old=(workspace/n).read_text();new=(repo/n).read_text();assert old.replace('No app filesystem loader exists.','This engine has no filesystem loader.')==new
r['testedSourceHashes']=dict(r['sourceHashes']);r['postRunCommentOnlyRefresh']={'path':n,'testedSha256':r['sourceHashes'][n],'finalSha256':h(repo/n),'oldComment':'No app filesystem loader exists.','newComment':'This engine has no filesystem loader.','reranTests':False};shutil.copy2(repo/n,workspace/n);r['sourceHashes'][n]=h(repo/n)
def tree(path):
 result={}
 for at,dirs,files in os.walk(path):
  for name in sorted(dirs+files):
   f=Path(at)/name;rel=str(f.relative_to(path))
   if f.is_symlink():assert f.resolve().is_relative_to(path.resolve());result[rel]={'link':os.readlink(f)}
   elif f.is_file():result[rel]={'sha256':h(f),'size':f.stat().st_size,'mode':f.stat().st_mode&0o777}
 return dict(sorted(result.items()))
r['dependenciesUnchangedAfterRun']=all(tree(repo/k)==v['files'] and tree(workspace/k)==v['files'] for k,v in r['dependencies'].items());assert r['dependenciesUnchangedAfterRun'];r['finalSourceMatchesAfterCommentRefresh']=all(h(repo/n)==d and h(workspace/n)==d for n,d in r['sourceHashes'].items());assert r['finalSourceMatchesAfterCommentRefresh'];r['status']='PASS_WITH_COMMENT_ONLY_POSTRUN_REFRESH';r['reason']='All commands PASS; only comment changed during run, preserved tested/final hashes and exact textual delta; no semantic code change or rerun';r['completedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat();manifest=workspace/'packages/studio/dist/native/git-object-reader.manifest.json';shutil.copy2(manifest,out/'isolated-helper.manifest.json');m=json.loads(manifest.read_text());assert m['binarySha256']==h(Path(m['binary']));assert m['sourceSha256']==h(workspace/'packages/studio/native/git-object-reader.c');r['freshHelperBuild']={'manifest':str(out/'isolated-helper.manifest.json'),'binarySha256':m['binarySha256'],'sourceSha256':m['sourceSha256']};p.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({'status':r['status'],'sourceFiles':len(r['sourceHashes']),'helperBinarySha256':m['binarySha256']}))
