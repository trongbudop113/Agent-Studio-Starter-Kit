from pathlib import Path
import json,shutil,tempfile,subprocess,os,hashlib
repo=Path.cwd();out=repo/'phase9/reports/results/qa-isolated-final';q=json.loads((out/'reproduction.json').read_text());frozen=Path(q['workspace']);root=Path(tempfile.mkdtemp(prefix='phase93-office-diagnostic-',dir='/private/tmp'));work=root/'source';work.mkdir(mode=0o700)
for name in ['apps','packages','scripts','tests']:shutil.copytree(frozen/name,work/name,symlinks=True,ignore=shutil.ignore_patterns('node_modules','__pycache__'))
for name in ['package.json','package-lock.json']+[p.name for p in frozen.glob('tsconfig*.json')]:shutil.copy2(frozen/name,work/name)
os.symlink(frozen/'node_modules',work/'node_modules',target_is_directory=True)
p=work/'tests/office-desktop-smoke.mjs';original=p.read_text();instrumented=original.replace("const js=code=>window.webContents.executeJavaScript(code)","let diagnosticCall=0;const js=async code=>{const id=++diagnosticCall;console.error('QA_DIAG_JS_START',id,code.slice(0,110));try{return await window.webContents.executeJavaScript(code);}finally{console.error('QA_DIAG_JS_END',id);}}")
instrumented=instrumented.replace("async function check(name,fn){await fn();checks.push(name);}","async function check(name,fn){console.error('QA_DIAG_CHECK_START',name);await fn();checks.push(name);console.error('QA_DIAG_CHECK_END',name);}")
instrumented=instrumented.replace("try{await app.whenReady();await open();", "try{console.error('QA_DIAG_BEFORE_READY');await app.whenReady();console.error('QA_DIAG_AFTER_READY');await open();console.error('QA_DIAG_AFTER_OPEN');")
assert instrumented!=original;p.write_text(instrumented)
destination=out/'office-diagnostic';env={'PATH':str(Path(shutil.which('node')).resolve().parent)+':/usr/bin:/bin','HOME':str(root),'TMPDIR':'/private/tmp'}
r=subprocess.run(['python3','scripts/test-desktop.py',str(destination),'office'],cwd=work,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=90);(out/'office-diagnostic-driver.log').write_bytes(r.stdout)
record={'status':'PASS' if r.returncode==0 else 'FAIL','exitCode':r.returncode,'diagnosticWorkspace':str(work),'qualifiedWorkspaceUnmodified':True,'originalTestSha256':hashlib.sha256(original.encode()).hexdigest(),'instrumentedTestSha256':hashlib.sha256(instrumented.encode()).hexdigest(),'scope':'QA-only separate diagnostic copy; logging instrumentation only, no assertion/cap changes. This diagnostic is not the frozen runtime qualification.'};(out/'office-diagnostic.json').write_text(json.dumps(record,indent=2)+'\n');print(json.dumps(record))
