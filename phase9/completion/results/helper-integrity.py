from pathlib import Path
import json,hashlib,sys
out=Path(sys.argv[1]);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();records={}
for name in ['git-object-reader','source-file-reader']:
 binary=Path('packages/studio/dist/native')/name;manifest=Path(str(binary)+'.manifest.json');source=Path('packages/studio/native')/(name+'.c');m=json.loads(manifest.read_text());s=binary.stat();assert m['sourceSha256']==sha(source) and m['binarySha256']==sha(binary) and s.st_nlink==1 and (s.st_mode&0o022)==0
 records[name]={'sourceSha256':sha(source),'binarySha256':sha(binary),'binarySize':s.st_size,'binaryMode':s.st_mode&0o777,'manifestSha256':sha(manifest),'platform':m['platform'],'arch':m['arch']}
if out.exists():assert json.loads(out.read_text())==records;print('Derived helpers unchanged after GUI')
else:out.write_text(json.dumps(records,indent=2)+'\n');print('Recorded derived helper provenance')
