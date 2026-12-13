// Owner-requested standalone local preview: distinct state, ordinary product IPC/gates.
import {app} from 'electron';
import {join,isAbsolute} from 'node:path';
import {mkdirSync,lstatSync} from 'node:fs';
const state=process.env.APP_STUDIO_STATE_DIR;
if(state!==undefined&&!isAbsolute(state))throw Error('LOCAL_STATE_PATH_INVALID');
const profile=state?join(state,'ui-profile'):join(app.getPath('appData'),'Agent Studio Local Phase 10');
mkdirSync(profile,{recursive:true,mode:0o700});const st=lstatSync(profile);
if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid?.()||(st.mode&0o077)!==0)throw Error('LOCAL_PROFILE_DENIED');
app.setName('Agent Studio');app.setPath('userData',profile);
// Main only schedules startup with whenReady().then; this synchronous module
// finishes setting the profile before that callback can access desktop state.
import './main.mjs';
