// Main-process integration fixture. No test hooks or privileged renderer APIs shipped.
import {app,protocol,BrowserWindow,ipcMain} from 'electron';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {createStudioWindow} from '../apps/desktop/window.mjs';
import {fileURLToPath} from 'node:url';
import {StudioReadService} from '@agent-studio/studio';
import {DOCUMENT_URL,createReadHandler} from '../apps/desktop/policy.mjs';
const config=JSON.parse(readFileSync(process.argv[2],'utf8')),output=resolve(process.argv[3]);mkdirSync(output,{recursive:true});
app.on('window-all-closed',()=>{});
app.setPath('userData',join(output,'private-profile'));
protocol.registerSchemesAsPrivileged([{scheme:'studio-app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);app.enableSandbox();
const checks=[];let journal,window;
async function check(name,fn){await fn();checks.push(name);}
async function capture(contents,name){await contents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');await new Promise(resolve=>setTimeout(resolve,100));writeFileSync(join(output,name+'.png'),(await contents.capturePage()).toPNG());}
async function until(predicate){for(let i=0;i<100;i++){if(await predicate())return;await new Promise(r=>setTimeout(r,50));}throw Error('DESKTOP_WAIT_TIMEOUT');}
async function run(){try{
 await app.whenReady();journal=new SQLiteExecutionJournal(config.directory);window=await createStudioWindow({journal,projectId:config.projectId,show:true});const wc=window.webContents;
 const js=code=>wc.executeJavaScript(code);
 await until(()=>js('document.body.innerText.includes("desktop-second")'));
 await check('actual sandbox preferences and main-world absence of Node',async()=>{const p=wc.getLastWebPreferences();assert.equal(p.sandbox,true);assert.equal(p.contextIsolation,true);assert.equal(p.nodeIntegration,false);assert.equal(p.webSecurity,true);assert.deepEqual(await js('[typeof require,typeof process,typeof Buffer,Object.keys(window.agentStudio)]'),['undefined','undefined','undefined',['readTeam','writeTeam','readReports','readStudio','validateWorkflow','publishWorkflow','readRuleLifecycle','mutateRules','readRules','readAccounts','readRegistry','mutateRegistry','read','registerProject','registerWorktree','reconcileUnlaunched','createTask','decideAnalysis']]);assert.equal(wc.session.isPersistent(),false);});
 await check('real journal -> IPC -> frozen bridge -> React list/detail',async()=>{const rows=await js('window.agentStudio.read({requestId:"smoke",kind:"workflows",limit:100})');assert.equal(rows.ok,true);assert.equal(rows.data.length,2);assert.equal(rows.data.find(r=>r.runId==='desktop-second').status,'work');assert.equal(rows.data[0].nativeEnabled,false);assert.equal(rows.data[0].mergeEnabled,false);await js('document.querySelector("button.run").click()');await until(()=>js('!!document.querySelector(".detail")'));});
 await check('malformed, mutation and foreign run denied',async()=>{for(const request of [{requestId:'deny',kind:'merge'},{requestId:'deny',kind:'workflows',limit:101},{requestId:'deny',kind:'workflows',limit:1,projectId:'foreign'}])assert.equal((await js('window.agentStudio.read('+JSON.stringify(request)+')')).code,'INVALID_REQUEST');assert.equal((await js('window.agentStudio.read({requestId:"foreign",kind:"workflow",runId:"unknown-run"})')).code,'NOT_FOUND');});
 await check('CSP blocks external fetch/frame and popup',async()=>{assert.equal(await js('fetch("https://example.invalid").then(()=>false,()=>true)'),true);assert.equal(await js('window.open("https://example.invalid")===null'),true);const failures=[];wc.on('did-fail-load',(_e,code,description,url,main)=>failures.push({code,description,url,main}));await js('globalThis.fixtureViolations=[];addEventListener("securitypolicyviolation",e=>fixtureViolations.push(e.effectiveDirective));document.body.appendChild(Object.assign(document.createElement("iframe"),{src:"https://example.invalid"}))');await until(()=>js('fixtureViolations.includes("frame-src")'));await until(()=>failures.some(f=>f.description==='ERR_BLOCKED_BY_CSP'&&!f.main));await js('document.querySelectorAll("iframe").forEach(frame=>frame.remove())');});
 await check('session network filter blocks host initiated external request',async()=>{await assert.rejects(wc.session.fetch('https://example.invalid'));});
 await check('foreign webContents actual preload IPC denied',async()=>{const foreign=new BrowserWindow({show:false,webPreferences:{session:wc.session,preload:fileURLToPath(new URL('../apps/desktop/dist/preload.cjs',import.meta.url)),additionalArguments:['--studio-project-id='+config.projectId],sandbox:true,contextIsolation:true,nodeIntegration:false}});try{await foreign.loadURL(DOCUMENT_URL);const reply=await foreign.webContents.executeJavaScript('window.agentStudio.read({requestId:"cross",kind:"workflows",limit:1})');assert.deepEqual(reply,{requestId:'cross',ok:false,code:'READ_FAILED'});}finally{foreign.destroy();}});
 await check('renderer navigation blocked before commit',async()=>{let attempted=false;wc.once('will-frame-navigate',()=>{attempted=true;});await js('location.href="studio-app://ui/style.css"');await until(()=>attempted);assert.equal(wc.getURL(),DOCUMENT_URL);});
 await check('actual loading state under controlled main-process IPC latency',async()=>{const handler=createReadHandler(window,new StudioReadService(journal,config.projectId));let release;const gate=new Promise(resolve=>{release=resolve;});ipcMain.removeHandler('studio:read');ipcMain.handle('studio:read',async(event,wire)=>{await gate;return handler(event,wire);});await js('Array.from(document.querySelectorAll("button")).find(x=>x.textContent==="Làm mới").click()');await until(()=>js('document.body.innerText.includes("Đang đọc journal")'));await capture(wc,'loading');release();await until(()=>js('!document.body.innerText.includes("Đang đọc journal")'));ipcMain.removeHandler('studio:read');ipcMain.handle('studio:read',handler);});
 await check('actual screenshot and safe error state after journal closes',async()=>{await capture(wc,'workflow');journal.close();journal=null;await js('Array.from(document.querySelectorAll("button")).find(x=>x.textContent==="Làm mới").click()');await until(()=>js('document.body.innerText.includes("Không thể đọc dữ liệu")'));assert.equal(await js('document.querySelector(".project-view").innerText.includes("project.")'),true);await capture(wc,'error');});
 window.destroy();window=null;
 await check('actual empty journal renders no synthetic progress',async()=>{journal=new SQLiteExecutionJournal(join(output,'empty-state'));window=await createStudioWindow({journal,projectId:config.projectId,show:true});await until(()=>window.webContents.executeJavaScript('document.body.innerText.includes("Chưa có lượt chạy")'));await capture(window.webContents,'empty');});
 writeFileSync(join(output,'summary.json'),JSON.stringify({status:'PASS',electron:process.versions.electron,node:process.versions.node,checks},null,2)+'\n');console.log('DESKTOP PASS '+checks.length);app.exit(0);
}catch(error){writeFileSync(join(output,'summary.json'),JSON.stringify({status:'FAIL',checks,error:String(error),stack:error.stack},null,2)+'\n');console.error(error);app.exit(1);}

}
run();
