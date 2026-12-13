import {app,protocol} from 'electron';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {reportUiTestOptions} from '../../../scripts/report-ui-test-host.mjs';
import {createStudioWindow} from '../../../apps/desktop/window.mjs';
const config=JSON.parse(readFileSync(process.argv[2],'utf8')),out=resolve(process.argv[3]);mkdirSync(out,{recursive:true});
app.setPath('userData',join(out,'private-profile'));app.on('window-all-closed',()=>{});
protocol.registerSchemesAsPrivileged([{scheme:'studio-app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);app.enableSandbox();
let window,journal;const records=[];const js=s=>window.webContents.executeJavaScript(s);
async function until(fn){for(let n=0;n<180;n++){if(await fn())return;await new Promise(resolve=>setTimeout(resolve,25));}throw Error('QA_REPORT_VISUAL_TIMEOUT');}
async function ready(){await until(()=>js('!!document.querySelector(".agent-reports")&&!document.querySelector(".refresh-reports").disabled&&!document.querySelector(".agent-reports .report-error")'));}
async function shot(name,scope){
 await js('document.querySelector(".agent-reports").scrollIntoView({block:"start"})');
 await Promise.race([js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))'),new Promise((_,reject)=>setTimeout(()=>reject(Error('QA_STATE_PAINT_TIMEOUT')),2500))]);
 const view=await js('(()=>{const e=document.querySelector(".agent-reports"),r=e.getBoundingClientRect();return {scope:e.dataset.reportScope,padding:getComputedStyle(e).padding,top:r.top,bottom:r.bottom,left:r.left,right:r.right,viewportWidth:innerWidth,viewportHeight:innerHeight,text:e.innerText};})()');
 assert.equal(view.scope,scope);assert.equal(view.padding,'16px');assert.ok(view.top>=-1&&view.top<view.viewportHeight-100&&view.right<=view.viewportWidth+1);const bytes=(await window.webContents.capturePage()).toPNG();writeFileSync(join(out,name+'.png'),bytes);records.push({name,scope,view,sha256:createHash('sha256').update(bytes).digest('hex')});
}
try{
 await app.whenReady();journal=new SQLiteExecutionJournal(config.directory,reportUiTestOptions(config));window=await createStudioWindow({journal,projectId:config.projectId,projectHost:new StudioProjectHost(journal,[config.root])});window.webContents.setBackgroundThrottling(false);window.show();window.focus();window.webContents.focus();
 await until(()=>js('!!window.agentStudio.readReports&&!document.querySelector("header button").disabled'));await js('document.querySelector(".nav-tasks").click()');await until(()=>js('Array.from(document.querySelectorAll("button.run")).some(b=>b.textContent==='+JSON.stringify(config.emptyRunId)+')'));await js('Array.from(document.querySelectorAll("button.run")).find(b=>b.textContent==='+JSON.stringify(config.emptyRunId)+').click()');await ready();await until(()=>js('!!document.querySelector(".reports-empty")&&!!document.querySelector(".report-quality")'));assert.equal(await js('document.querySelector(".report-quality").textContent.includes("Chưa đủ báo cáo")'),true);await shot('empty-report-visible',config.emptyRunId);
 window.destroy();journal.close();journal=new SQLiteExecutionJournal(join(config.directory,'qa-legacy-visible'),{requireBindings:true});const host=new StudioProjectHost(journal,[config.root]);host.register(config.projectId,{name:'QA legacy visible report',path:join(config.root,'project'),worktrees:[]});const role=journal.registry.createRole({name:'QA legacy role'}),agent=journal.registry.createAgent({name:'QA legacy Agent',roleId:role.id});window=await createStudioWindow({journal,projectId:config.projectId,projectHost:host});window.webContents.setBackgroundThrottling(false);window.show();window.focus();window.webContents.focus();await until(()=>js('!!window.agentStudio.readReports&&!document.querySelector("header button").disabled'));await js('document.querySelector(".nav-agents").click()');await until(()=>js('!!document.querySelector(".registry-detail")'));await js('document.querySelector(".registry-detail").click()');await until(()=>js('document.querySelector(".agent-reports .report-error")?.textContent.includes("Báo cáo chưa khả dụng")'));assert.equal(journal.reports,undefined);await shot('legacy-unavailable-visible',agent.id);
 writeFileSync(join(out,'summary.json'),JSON.stringify({status:'PASS',scope:'QA-only visible empty/unavailable state captures; no Node/legacy/report assertion count increment',records,electron:process.versions.electron},null,2));window.destroy();journal.close();app.quit();
}catch(error){writeFileSync(join(out,'summary.json'),JSON.stringify({status:'FAIL',records,error:String(error),stack:error.stack},null,2));console.error(error.stack);window?.destroy();try{journal?.close();}catch{}app.exit(1);}
