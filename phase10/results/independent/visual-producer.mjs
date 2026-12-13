import {app,protocol,ipcMain} from 'electron';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {SQLiteExecutionJournal} from '@agent-studio/database';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {StudioTeamConfigurationService,TeamConfigurationStore} from '@agent-studio/studio/team-configuration-service';
import {CONFIG_WRITE} from '@agent-studio/studio/team-configuration-ui';
import {createStudioWindow} from '../../../apps/desktop/window.mjs';
import {reportUiTestOptions} from '../../../scripts/report-ui-test-host.mjs';
const config=JSON.parse(readFileSync(process.argv[2],'utf8')),out=resolve(process.argv[3]);mkdirSync(out,{recursive:true});
app.setPath('userData',join(out,'private-profile'));app.on('window-all-closed',()=>{});
protocol.registerSchemesAsPrivileged([{scheme:'studio-app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);app.enableSandbox();
let window,journal,store,confirmation=1,calls=0,drop=false,lastWrite,hook;
const checks=[],js=s=>window.webContents.executeJavaScript(s);
async function until(fn,label){for(let i=0;i<200;i++){if(await fn())return;await new Promise(r=>setTimeout(r,25));}throw Error('CONFIG_UI_TIMEOUT '+label);}
async function check(name,f){await f();checks.push(name);console.log('PASS',name);}
async function click(selector){await js('document.querySelector('+JSON.stringify(selector)+').click()');}
async function shot(name){
 const targets=await js('Array.from(document.querySelectorAll(".team-config-member")).length');
 for(let i=-1;i<=targets;i++){
  const expression=i<0?'document.querySelector(".team-configuration")':i===targets?'document.querySelector(".team-config-preview-result")||document.querySelector(".team-config-preview")':'document.querySelectorAll(".team-config-member")['+i+']';
  await js('('+expression+')?.scrollIntoView({block:"start"})');await new Promise(r=>setTimeout(r,60));writeFileSync(join(out,name+'-target-'+i+'.png'),(await window.webContents.capturePage()).toPNG());
 }
}
await app.whenReady();try{
 journal=new SQLiteExecutionJournal(config.directory,reportUiTestOptions(config));const projectHost=new StudioProjectHost(journal,[config.root]);store=new TeamConfigurationStore(join(config.directory,'team-configuration.sqlite'));const service=new StudioTeamConfigurationService(journal,config.projectId,projectHost,store),baselineRuns=journal.workflows.listRuns(config.projectId),baselineBindings=journal.registry.listAgents().map(a=>journal.registry.activeBinding(a.id));
 const handler=ipcMain.handle;ipcMain.handle=function(channel,fn){return handler.call(this,channel,channel===CONFIG_WRITE?async(e,w)=>{lastWrite=JSON.parse(w);const result=await fn(e,w);return result.ok&&drop?new Promise(()=>{}):result;}:fn);};
 try{window=await createStudioWindow({journal,projectId:config.projectId,projectHost,teamConfigurationStore:store,projectDialogs:{async showMessageBox(){calls++;hook?.();return {response:confirmation};}}});}finally{ipcMain.handle=handler;}
 window.show();window.focus();window.webContents.setBackgroundThrottling(false);await click('.nav-team-config');await until(()=>js('!!document.querySelector(".team-config-add")&&!document.querySelector(".team-config-refresh").disabled'),'catalog');
 await check('sandbox preload rejects authority and write/read confusion',async()=>{const r=await js('window.agentStudio.saveTeamConfiguration({requestId:"bad",kind:"catalog",authority:true})');assert.equal(r.code,'INVALID_REQUEST');assert.equal(await js('typeof window.require'), 'undefined');assert.equal(await js('typeof window.agentStudio.invoke'),'undefined');});
 await check('four role UI uses actual approved Agent, account, policy and required skills',async()=>{
  const c=service.catalog();for(const [index,name] of ['analyst','developer','tester','designer'].entries()){
   await click('.team-config-add');await until(()=>js('document.querySelectorAll(".team-config-member").length==='+String(index+1)),'member');
   const roleId=config.roles[name],agentId=config.agents[name],account=c.accounts.find(a=>a.boundAgentId===agentId),policy=c.policies.find(p=>p.roleId===roleId&&p.id.startsWith('team-essential-'));
   for(const [cls,val] of [['config-role',roleId],['config-agent',agentId],['config-account',account.id],['config-policy',policy.hash]]){
    await js('(()=>{const e=document.querySelectorAll(".team-config-member")['+index+'].querySelector(".'+cls+'");e.value='+JSON.stringify(val)+';e.dispatchEvent(new Event("change",{bubbles:true}));})()');
    await until(()=>js('document.querySelectorAll(".team-config-member")['+index+'].querySelector(".'+cls+'").value==='+JSON.stringify(val)),cls);
   }
  }await click('.team-config-preview');await until(()=>js('!!document.querySelector(".team-config-save")'),'preview');assert.equal(service.catalog().revision,0);assert.equal(await js('document.querySelectorAll(".config-skill:checked:disabled").length'),4);await shot('four-role-preview-vi');
 });
 await check('native cancellation saves nothing and duplicate clicks single-flight',async()=>{confirmation=0;const before=calls;await js('document.querySelector(".team-config-save").click();document.querySelector(".team-config-save").click()');await until(()=>js('document.querySelector(".team-config-message")?.textContent.includes("Đã hủy")'),'cancel');assert.equal(calls,before+1);assert.equal(service.catalog().revision,0);confirmation=1;});
 await check('lost reply retries same request without duplicate save or confirmation',async()=>{
  await click('.team-config-preview');await until(()=>js('!!document.querySelector(".team-config-save")'),'preview');
  await js('window.__timeout=window.setTimeout;window.setTimeout=(f,ms,...args)=>window.__timeout(f,ms===120000?200:ms,...args);true');drop=true;await click('.team-config-save');await until(()=>js('!!document.querySelector(".team-config-retry")'),'unknown');assert.equal(service.catalog().revision,1);const requestId=lastWrite.requestId,before=calls;drop=false;await js('window.setTimeout=window.__timeout;true');await click('.team-config-retry');await until(()=>js('document.querySelector(".team-config-message")?.textContent.includes("Đã lưu")'),'retry');assert.equal(lastWrite.requestId,requestId);assert.equal(calls,before);assert.equal(service.catalog().revision,1);
 });
 await check('refresh and reopen recover exact durable composition without binding changes',async()=>{await click('.team-config-refresh');await until(()=>js('document.querySelectorAll(".team-config-member").length===4&&!document.querySelector(".team-config-refresh").disabled'),'refresh');const reopened=new TeamConfigurationStore(join(config.directory,'team-configuration.sqlite'));try{const s=new StudioTeamConfigurationService(journal,config.projectId,projectHost,reopened);assert.deepEqual(s.catalog().members,service.catalog().members);}finally{reopened.close();}assert.equal(service.catalog().current,true);assert.deepEqual(journal.workflows.listRuns(config.projectId),baselineRuns);assert.deepEqual(journal.registry.listAgents().map(a=>journal.registry.activeBinding(a.id)),baselineBindings);});
 await check('stale account change during native confirmation cannot overwrite configuration',async()=>{await click('.team-config-preview');await until(()=>js('!!document.querySelector(".team-config-save")'),'preview');hook=()=>{const a=journal.registry.getAccount(service.catalog().members[0].accountId);journal.registry.updateAccount(a.id,a.revision,{name:a.name+' changed'});};await click('.team-config-save');await until(()=>js('document.querySelector(".team-config-message")?.textContent.includes("không hợp lệ")'),'stale');hook=undefined;assert.equal(service.catalog().revision,1);assert.equal(service.catalog().current,false);});
 await check('compact English UI shares warm master, keyboard focus and no horizontal overflow',async()=>{await click('.team-config-refresh');await until(()=>js('!document.querySelector(".team-config-refresh").disabled'),'refresh');window.setContentSize(820,680);await js('const e=document.querySelector(".language-choice");e.value="en";e.dispatchEvent(new Event("change",{bubbles:true}));');await until(()=>js('document.querySelector("h1").textContent==="Agent team configuration"'),'English');assert.equal(await js('getComputedStyle(document.querySelector(".team-configuration")).padding'),'16px');assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);await js('document.querySelector(".team-config-refresh").focus()');assert.equal(await js('document.activeElement.className'),'team-config-refresh');await shot('compact-en');});
 await check('catalog failure clears stale membership and honest empty state after recovery',async()=>{renameSync(config.root,config.root+'-revoked');await click('.team-config-refresh');await until(()=>js('!!document.querySelector(".team-config-message")&&!document.querySelector(".team-config-refresh").disabled'),'error');assert.equal(await js('document.querySelectorAll(".team-config-member").length'),0);await shot('project-revoked');renameSync(config.root+'-revoked',config.root);});
 writeFileSync(join(out,'summary.json'),JSON.stringify({status:'PASS',checks,electron:process.versions.electron,scope:'Actual Electron/UI/preload/main/service/SQLite with synthetic approved host; no real authentication/provider execution.',ackClock:{deadline:120000,testDeadline:200}},null,2));window.destroy();store.close();journal.close();app.quit();
}catch(e){writeFileSync(join(out,'summary.json'),JSON.stringify({status:'FAIL',checks,error:String(e),stack:e.stack},null,2));console.error(e.stack);window?.destroy();try{store?.close();journal?.close();}catch{}app.exit(1);}
