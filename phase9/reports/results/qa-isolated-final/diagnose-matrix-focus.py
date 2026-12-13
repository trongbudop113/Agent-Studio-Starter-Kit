from pathlib import Path
import json,shutil,tempfile,subprocess,os,hashlib
repo=Path.cwd();out=repo/'phase9/reports/results/qa-isolated-final';q=json.loads((out/'reproduction.json').read_text());frozen=Path(q['workspace']);root=Path(tempfile.mkdtemp(prefix='phase93-matrix-focus-diagnostic-',dir='/private/tmp'));work=root/'source';work.mkdir(mode=0o700)
for name in ['apps','packages','scripts','tests']:shutil.copytree(frozen/name,work/name,symlinks=True,ignore=shutil.ignore_patterns('node_modules','__pycache__'))
for name in ['package.json','package-lock.json']+[p.name for p in frozen.glob('tsconfig*.json')]:shutil.copy2(frozen/name,work/name)
os.symlink(frozen/'node_modules',work/'node_modules',target_is_directory=True)
p=work/'tests/consumer-matrix-desktop-smoke.mjs';original=p.read_text()
s=original.replace("async function key(keyCode)","async function diagnosticFocus(label){console.error('QA_DIAG_FOCUS',label,JSON.stringify({windowFocused:window.isFocused(),visible:window.isVisible(),data:await js('({active:document.activeElement.tagName,cls:document.activeElement.className,id:document.activeElement.id,focus:document.hasFocus(),visibility:document.visibilityState})')}));}\nasync function key(keyCode)")
s=s.replace("window.webContents.debugger.attach('1.3');","window.webContents.debugger.attach('1.3');window.show();window.focus();window.webContents.focus();window.webContents.setBackgroundThrottling(false);")
s=s.replace("await key('Tab');", "await diagnosticFocus(consumer+'-before-nativeTab');await key('Tab');await diagnosticFocus(consumer+'-after-nativeTab');")
s=s.replace("modifiers:8});assert.equal", "modifiers:8});await diagnosticFocus(consumer+'-after-CDP-shiftTab');assert.equal")
assert s!=original;p.write_text(s)
node=Path(shutil.which('node')).resolve();records=[]
for locale in ['vi','en']:
 home=root/('home-'+locale);home.mkdir(mode=0o700);env={'HOME':str(home),'TMPDIR':str(home),'PATH':str(node.parent)+':/usr/bin:/bin'};config=home/'fixture.json';seed=subprocess.run([str(node),'scripts/agent-progress-desktop-seed.mjs',str(config)],cwd=work,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=30);assert seed.returncode==0
 c=json.loads(config.read_text());c['target']={'id':'desktop-dark-'+locale,'width':1280,'height':900,'locale':locale,'theme':'dark'};config.write_text(json.dumps(c));dest=out/('matrix-focus-diagnostic-'+locale);dest.mkdir(exist_ok=True)
 r=subprocess.run([str(work/'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),'tests/consumer-matrix-desktop-launch.mjs',str(config),str(dest)],cwd=work,env={'HOME':str(home),'TMPDIR':str(home),'PATH':'/usr/bin:/bin','ELECTRON_ENABLE_LOGGING':'1'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=50);(dest/'runtime.log').write_bytes(r.stdout);records.append({'locale':locale,'exitCode':r.returncode})
result={'status':'PASS' if all(r['exitCode']==0 for r in records) else 'FAIL','records':records,'diagnosticWorkspace':str(work),'frozenWorkspaceUnmodified':True,'originalSha256':hashlib.sha256(original.encode()).hexdigest(),'instrumentedSha256':hashlib.sha256(s.encode()).hexdigest(),'scope':'QA-only focus-chain logging, desktop vi/en; not complete frozen qualification'};(out/'matrix-focus-diagnostic.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
