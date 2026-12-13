// Deterministic rendering of the repository-owned SVG, not an external image service.
import {app,BrowserWindow} from 'electron';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const out=resolve(process.argv[2]);
if(!out.startsWith('/private/tmp/agent-studio-'))throw Error('ICON_OUTPUT_SCOPE');
mkdirSync(out,{recursive:true,mode:0o700});app.setPath('userData',join(out,'private-profile'));app.commandLine.appendSwitch('force-color-profile','srgb');
let window;const deadline=setTimeout(()=>{console.error('ICON_DEADLINE');app.exit(1);},15000);
app.whenReady().then(async()=>{try{
 window=new BrowserWindow({show:false,width:1024,height:1024,useContentSize:true,frame:false,transparent:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,offscreen:true}});
 const svg=readFileSync('apps/desktop/assets/agent-studio.svg','utf8');
 await window.loadURL('data:text/html;base64,'+Buffer.from('<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>html,body{margin:0;width:1024px;height:1024px;background:transparent;overflow:hidden}</style>'+svg).toString('base64'));
 await new Promise(r=>setTimeout(r,150));const png=(await window.webContents.capturePage({x:0,y:0,width:1024,height:1024})).toPNG();
 writeFileSync(join(out,'agent-studio-1024.png'),png);console.log('ICON_RENDERED');clearTimeout(deadline);window.destroy();app.quit();
}catch(e){console.error(e.message);window?.destroy();app.exit(1);}});
