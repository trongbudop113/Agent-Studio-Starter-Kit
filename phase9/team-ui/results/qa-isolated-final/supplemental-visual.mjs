import {app,protocol} from 'electron';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {reportUiTestOptions} from '../../../../scripts/report-ui-test-host.mjs';
import {createStudioWindow} from '../../../../apps/desktop/window.mjs';
const config=JSON.parse(readFileSync(process.argv[2],'utf8')),out=resolve(process.argv[3]);mkdirSync(out,{recursive:true});
app.setPath('userData',join(out,'private-profile'));app.on('window-all-closed',()=>{});
protocol.registerSchemesAsPrivileged([{scheme:'studio-app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);app.enableSandbox();
let window,journal;const records=[];const js=s=>window.webContents.executeJavaScript(s);
async function until(fn){for(let n=0;n<180;n++){if(await fn())return;await new Promise(resolve=>setTimeout(resolve,25));}throw Error('QA_REPORT_VISUAL_TIMEOUT');}
async function ready(){await until(()=>js('!!document.querySelector(".agent-reports")&&!document.querySelector(".refresh-reports").disabled&&!document.querySelector(".agent-reports .report-error")'));}
async function shot(name,scope){
 await js('document.querySelector(".open-report").click()');await until(()=>js('!!document.querySelector(".report-detail .report-criteria")'));
 await js('document.querySelector(".agent-reports").scrollIntoView({block:"start"})');
 await Promise.race([js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))'),new Promise((_,reject)=>setTimeout(()=>reject(Error('QA_PAINT_TIMEOUT')),2500))]);
 const view=await js('(()=>{const e=document.querySelector(".agent-reports"),r=e.getBoundingClientRect();return {padding:getComputedStyle(e).padding,detailPadding:getComputedStyle(document.querySelector(".report-detail")).padding,scope:e.dataset.reportScope,title:e.querySelector("h3").textContent,top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,viewportWidth:innerWidth,viewportHeight:innerHeight,documentWidth:document.documentElement.scrollWidth,text:e.innerText};})()');
 assert.equal(view.scope,scope);assert.equal(view.padding,"16px");assert.equal(view.detailPadding,"16px");assert.ok(view.top>=-1&&view.top<view.viewportHeight-100&&view.bottom>view.top+100);assert.ok(view.left>=0&&view.right<=view.viewportWidth+1);assert.ok(view.documentWidth<=view.viewportWidth);
 const bytes=(await window.webContents.capturePage()).toPNG();writeFileSync(join(out,name+'.png'),bytes);records.push({name,scope,sha256:createHash('sha256').update(bytes).digest('hex'),view});
}
try{
 await app.whenReady();journal=new SQLiteExecutionJournal(config.directory,reportUiTestOptions(config));
 window=await createStudioWindow({journal,projectId:config.projectId,projectHost:new StudioProjectHost(journal,[config.root]),soloHost:{usesJournal:value=>value===journal,commit:()=>{throw Error('QA_READ_ONLY_HOST');}}});
 window.webContents.setBackgroundThrottling(false);window.show();window.focus();window.webContents.focus();
 await until(()=>js('!!window.agentStudio.readReports&&!document.querySelector("header button").disabled'));
 await js('document.querySelector(".nav-agents").click()');await until(()=>js('!!document.querySelector(".registry-view table")'));
 await js('Array.from(document.querySelectorAll(".registry-view tbody tr")).find(r=>r.textContent.includes('+JSON.stringify(config.agents.tester)+')).querySelector(".registry-detail").click()');await ready();
 assert.equal(await js('document.querySelectorAll(".report-history .open-report").length'),1);await shot('registry-report-master',config.agents.tester);
 await js('document.querySelector(".nav-dashboard").click()');await until(()=>js('document.querySelectorAll(".office-agent").length===4&&!document.querySelector(".office-stale")'));
 await js('document.querySelector(\'[data-agent-id="'+config.agents.designer+'"] .office-select-agent\').click()');await ready();await shot('office-report-master',config.agents.designer);
 await js('document.querySelector(".nav-tasks").click()');await until(()=>js('Array.from(document.querySelectorAll("button.run")).some(b=>b.textContent==='+JSON.stringify(config.runId)+')'));
 await js('Array.from(document.querySelectorAll("button.run")).find(b=>b.textContent==='+JSON.stringify(config.runId)+').click()');await ready();await until(()=>js('!!document.querySelector(".report-quality")'));
 assert.equal(await js('document.querySelectorAll(".report-source-links button").length'),4);await shot('task-report-master',config.runId);
 writeFileSync(join(out,'summary.json'),JSON.stringify({status:'PASS',scope:'QA-only supplemental visible shared ReportsView capture on actual Registry, Office and Task; no Node/legacy assertion count increment',records,electron:process.versions.electron},null,2));
 window.destroy();journal.close();app.quit();
}catch(error){try{writeFileSync(join(out,'failure-dom.txt'),await js('document.body.innerText'));}catch{}writeFileSync(join(out,'summary.json'),JSON.stringify({status:'FAIL',records,error:String(error),stack:error.stack},null,2));console.error(error.stack);window?.destroy();try{journal?.close();}catch{}app.exit(1);}
