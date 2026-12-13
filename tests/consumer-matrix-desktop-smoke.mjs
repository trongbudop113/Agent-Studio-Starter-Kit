import {app,protocol,nativeImage} from 'electron';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {join,resolve} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {openSoloDesktopState} from '@agent-studio/studio/solo-service';import {StudioProjectHost} from '@agent-studio/studio/projects';import {StudioAgentProgressService} from '@agent-studio/studio/agent-progress-service';import {createStudioWindow} from '../apps/desktop/window.mjs';
const config=JSON.parse(readFileSync(process.argv[2],'utf8')),out=resolve(process.argv[3]);mkdirSync(out,{recursive:true});app.setPath('userData',join(out,'private-profile'));app.on('window-all-closed',()=>{});app.enableSandbox();protocol.registerSchemesAsPrivileged([{scheme:'studio-app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
let window,journal,mode='history',heldReads=[],commitRelease=null,commits=0,reads=0,confirmations=0;const cells=[],checks=[];
const sourcePaths=['apps/desktop/agent-progress-view.jsx','apps/desktop/office-view.jsx','apps/desktop/registry-view.jsx','apps/desktop/style.css','apps/desktop/i18n.mjs','apps/desktop/window.mjs','apps/desktop/preload.mjs'];
const sourceHashes=Object.fromEntries(sourcePaths.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]));
const original=StudioAgentProgressService.prototype.read;
StudioAgentProgressService.prototype.read=function(raw){const result=original.call(this,raw);reads++;if(mode==='loading')return new Promise(resolve=>heldReads.push(()=>resolve(result)));if(mode==='slow')return new Promise(resolve=>setTimeout(()=>resolve(result),150));if(mode==='error')return {requestId:result.requestId,ok:false,code:'FAILED'};if(mode==='empty'){const d=structuredClone(result.data);d.skills={...d.skills,profileVersion:null,profileHash:null,skills:[],history:[],limited:false};d.evaluation={...d.evaluation,tracks:[],attempts:[]};return {...result,data:d};}return result;};
const js=source=>window.webContents.executeJavaScript(source);
async function until(fn,label){for(let i=0;i<180;i++){if(await fn())return;await new Promise(r=>setTimeout(r,20));}throw Error('MATRIX_WAIT_'+label);}
async function paint(){let timer;try{await Promise.race([js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('MATRIX_PAINT_TIMEOUT')),2500))]);}finally{clearTimeout(timer);}}
async function refresh(next){mode=next;await until(()=>js('!!document.querySelector(".refresh-agent-progress")&&!document.querySelector(".refresh-agent-progress").disabled'),'refresh-enabled');await js('document.querySelector(".refresh-agent-progress").click()');}
async function ready(state){await until(()=>js(state==='error'?'!!document.querySelector(".agent-progress [role=status]")&&!document.querySelector(".refresh-agent-progress").disabled':state==='empty'?'!!document.querySelector(".level-unavailable")&&!document.querySelector(".refresh-agent-progress").disabled':'!!document.querySelector(".level-track")&&!document.querySelector(".refresh-agent-progress").disabled'),state);}
async function measure(consumer,state){
 await js('document.querySelector(".agent-progress").scrollIntoView({block:"start",behavior:"instant"})');await paint();
 const info=await js(`(()=>{const root=document.querySelector('.agent-progress');const rect=root.getBoundingClientRect();
 const elements=[...root.querySelectorAll('p,h3,h4,li,code,button')].filter(e=>!e.closest('button:disabled')&&e.getBoundingClientRect().width>0);
 const rgb=c=>{const n=c.match(/[\\d.]+/g)?.map(Number)??[];return n.length>=3?n:null;};
 const background=e=>{for(let n=e;n;n=n.parentElement){const c=rgb(getComputedStyle(n).backgroundColor);if(c&&(c.length<4||c[3]===1))return c.slice(0,3);}return [245,240,227];};
 const lum=c=>c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
 const contrasts=elements.map(e=>{const s=getComputedStyle(e),c=rgb(s.color),b=background(e),a=lum(c),z=lum(b),ratio=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);return {tag:e.tagName,ratio,fontSize:parseFloat(s.fontSize),weight:parseInt(s.fontWeight)||400};});
 const s=getComputedStyle(root),bad=elements.filter(e=>{const r=e.getBoundingClientRect();return r.left<rect.left-1||r.right>rect.right+1;}).map(e=>e.tagName);
 return {lang:document.documentElement.lang,theme:getComputedStyle(document.documentElement).colorScheme,label:root.getAttribute('aria-label'),heading:root.querySelector('h3')?.textContent,text:root.textContent,rect:{x:rect.x+scrollX,y:rect.y+scrollY,width:rect.width,height:rect.height},overflow:document.documentElement.scrollWidth>innerWidth,childOverflow:bad,textOverflow:elements.filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+1).map(e=>e.tagName),contrasts,tokens:{font:s.fontFamily,color:s.color,border:s.borderColor,radius:s.borderRadius,padding:s.padding},refreshDisabled:root.querySelector('.refresh-agent-progress').disabled,operations:root.querySelectorAll('.solo-operations').length};})()`);
 assert.equal(info.lang,config.target.locale);assert.ok(info.label&&info.heading);assert.equal(info.overflow,false);assert.deepEqual(info.childOverflow,[]);assert.deepEqual(info.textOverflow,[]);
 for(const c of info.contrasts){const large=c.fontSize>=24||c.fontSize>=18.66&&c.weight>=700;assert.ok(c.ratio>=(large?3:4.5)-.01,'CONTRAST '+consumer+'/'+state+' '+JSON.stringify(c));}
 if(consumer==='registry')assert.equal(info.operations,0);
 assert.equal(await js('document.querySelectorAll(".agent-progress [role=status]").length>0'),['loading','error','unknown'].includes(state));
 if(state==='loading'||state==='pending')assert.equal(info.refreshDisabled,true);
 if(state==='empty')assert.ok(info.text.includes(config.target.locale==='vi'?'Chưa có bằng chứng':'No evaluation evidence'));
 const file=consumer+'-'+state+'.png',width=Math.round(info.rect.width),height=Math.round(info.rect.height),bitmap=Buffer.alloc(width*height*4),tiles=[];
 // Native viewport tiles preserve media queries; captureBeyondViewport can temporarily reflow a deep consumer.
 for(let offset=0;offset<height;){
  await js('(()=>{const r=document.querySelector(".agent-progress").getBoundingClientRect();scrollTo(0,r.y+scrollY+'+offset+');})()');await paint();
  const r=await js('(()=>{const r=document.querySelector(".agent-progress").getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,viewport:innerHeight};})()');
  assert.ok(Math.abs(r.width-info.rect.width)<=1&&Math.abs(r.height-info.rect.height)<=1,'SCREENSHOT_LAYOUT_CHANGED');
  const y=Math.max(0,Math.round(r.y+offset)),h=Math.min(height-offset,r.viewport-y);assert.ok(h>0,'SCREENSHOT_TILE_VISIBLE');
  const img=(await window.webContents.capturePage({x:Math.round(r.x),y,width,height:h})).resize({width,height:h});
  // Compose from decoded retained PNG pixels so ICC conversion matches the independent audit.
  const tilePng=img.toPNG(),raw=nativeImage.createFromBuffer(tilePng).toBitmap();assert.equal(raw.length,width*h*4);raw.copy(bitmap,offset*width*4);
  const tile=consumer+'-'+state+'-tile-'+tiles.length+'.png';writeFileSync(join(out,tile),tilePng);
  tiles.push({offset,height:h,png:tile,pngSha256:createHash('sha256').update(tilePng).digest('hex')});offset+=h;
 }
 const png=nativeImage.createFromBitmap(bitmap,{width,height,scaleFactor:1}).toPNG();writeFileSync(join(out,file),png);
 cells.push({consumer,state,targetId:config.target.id,status:'PASS',png:file,pngSha256:createHash('sha256').update(png).digest('hex'),capture:{method:'viewport-tiles',tiles},metrics:{...info,text:undefined}});
}
try{
 await app.whenReady();const state=openSoloDesktopState(config.directory,{mode:'development',packaged:false});journal=state.journal;
 const operationHost={usesJournal:j=>j===journal,available:()=>true,prepare:()=>({detail:'Synthetic UI fault injection; no worker/effect',commit:async guard=>{guard();commits++;await new Promise((resolve,reject)=>commitRelease={resolve,reject});}})};
 window=await createStudioWindow({journal,projectId:config.projectId,projectHost:new StudioProjectHost(journal,[config.root]),soloHost:state.host,soloOperationHost:operationHost,projectDialogs:{showMessageBox:async()=>{confirmations++;return {response:1};}}});window.setContentSize(config.target.width,config.target.height);window.show();window.focus();window.webContents.focus();window.webContents.setBackgroundThrottling(false);window.webContents.debugger.attach('1.3');
 await until(()=>js('!!document.querySelector(".language-choice")&&!document.querySelector("header button").disabled'),'initial');
 await js('(()=>{const e=document.querySelector(".language-choice");e.value='+JSON.stringify(config.target.locale)+';e.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await js('document.querySelector(".nav-dashboard").click()');await until(()=>js('document.querySelectorAll(".office-agent").length===3&&!document.querySelector(".office-stale")'),'office');
 for(const consumer of ['office','registry']){
  mode='loading';heldReads=[];
  if(consumer==='office')await js('document.querySelector(\'[data-agent-id="'+config.agents.analyst+'"] .office-select-agent\').click()');
  else {await js('document.querySelector(".nav-agents").click()');await until(()=>js('!!document.querySelector(".registry-detail")&&!document.querySelector(".registry-refresh").disabled'),'registry');await js('(()=>{const r=[...document.querySelectorAll(".registry-view tbody tr")].find(r=>r.textContent.includes('+JSON.stringify(config.agents.analyst)+'));r.querySelector(".registry-detail").click();})()');}
  await until(()=>heldReads.length>0&&js('!!document.querySelector(".agent-progress [role=status]")'),'loading');await measure(consumer,'loading');mode='history';heldReads.splice(0).forEach(f=>f());await ready('history');await measure(consumer,'history');
  // Keyboard activation of the real refresh control, no direct call to the preload API.
  window.focus();window.webContents.focus();await js('document.querySelector(".refresh-agent-progress").scrollIntoView({block:"center"});document.querySelector(".refresh-agent-progress").focus()');await window.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});await window.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});await window.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await window.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});assert.equal(await js('document.activeElement.classList.contains("refresh-agent-progress")'),true);const before=reads;mode='slow';await window.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});await window.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await until(()=>reads>before,'keyboard-refresh');await ready('history');mode='history';assert.equal(await js('document.activeElement.classList.contains("refresh-agent-progress")'),true,'FOCUS_AFTER_REFRESH '+await js('document.activeElement.tagName+"."+document.activeElement.className'));assert.ok(await js('parseFloat(getComputedStyle(document.activeElement).outlineWidth)>=2'));checks.push(consumer+'-keyboard-enter-focus');await refresh('loading');await until(()=>heldReads.length>0,'focus-held-read');await js('document.querySelector(".nav-roles").focus()');mode='history';heldReads.splice(0).forEach(f=>f());await ready('history');assert.equal(await js('document.activeElement.classList.contains("nav-roles")'),true);checks.push(consumer+'-focus-not-stolen');
  await refresh('error');await ready('error');await measure(consumer,'error');assert.equal(await js('[...document.querySelectorAll(".agent-progress .solo-operations button[class^=solo-operation-]")].some(b=>!b.disabled)'),false);
  await refresh('empty');await ready('empty');await measure(consumer,'empty');
  await refresh('history');await ready('history');
  if(consumer==='office'){
   await refresh('loading');await until(()=>heldReads.length>0,'old-read-held');
   mode='empty';await js('document.querySelector(\'[data-agent-id="'+config.agents.tester+'"] .office-select-agent\').click()');await ready('empty');
   heldReads.splice(0).forEach(f=>f());await new Promise(r=>setTimeout(r,80));
   assert.equal(await js('document.querySelector(".agent-progress code").textContent'),config.agents.tester);
   assert.equal(await js('!!document.querySelector(".level-unavailable")'),true);
   mode='history';await js('document.querySelector(\'[data-agent-id="'+config.agents.analyst+'"] .office-select-agent\').click()');await ready('history');checks.push('late-old-agent-response-fenced');
   const before=commits;await js('document.querySelector(".agent-progress .solo-operation-execute").click()');await until(()=>!!commitRelease&&commits===before+1,'pending-operation');assert.equal(await js('[...document.querySelectorAll(".office-select-agent")].every(b=>b.disabled)'),true);assert.equal(await js('[...document.querySelectorAll(".agent-progress .solo-operations button[class^=solo-operation-]")].every(b=>b.disabled)'),true);await measure(consumer,'pending');
   commitRelease.reject(Error('SYNTHETIC_UNKNOWN_NO_EFFECT'));commitRelease=null;await until(()=>js('!!document.querySelector(".solo-operation-message")&&!document.querySelector(".refresh-agent-progress").disabled'),'unknown');await measure(consumer,'unknown');const sent=commits;await js('document.querySelector(".agent-progress .solo-operation-execute").click()');await new Promise(r=>setTimeout(r,60));assert.equal(commits,sent);assert.equal(await js('[...document.querySelectorAll(".agent-progress .solo-operations button[class^=solo-operation-]")].every(b=>b.disabled)'),true);checks.push('pending-unknown-no-duplicate-effect');
  }else for(const s of ['pending','unknown'])cells.push({consumer,state:s,targetId:config.target.id,status:'NOT_APPLICABLE',reason:'Existing Registry mounts showOperations=false; no operation route rendered'});
 }
 for(const task of config.tasks)assert.equal(journal.workflows.get(task.runId).revision,0);assert.equal(commits,1);assert.equal(confirmations,1);
 writeFileSync(join(out,'summary.json'),JSON.stringify({status:'PASS',target:config.target,sourceHashes,cells,checks,commits,confirmations,providerLaunches:0,scope:'Actual Office/Registry master over Electron/preload/IPC; synthetic main service delays/failures, no worker effects or provider qualification.'},null,2)+'\n');window.destroy();journal.close();app.exit(0);
}catch(error){console.error(error.stack);writeFileSync(join(out,'summary.json'),JSON.stringify({status:'FAIL',target:config.target,cells,checks,error:String(error)},null,2)+'\n');window?.destroy();try{journal?.close();}catch{}app.exit(1);}
