import {openSoloDesktopState} from '@agent-studio/studio/solo-service';
import {configureGitDescriptorReview} from '@agent-studio/studio/git-reader';
import {app,protocol} from 'electron';
import {join,isAbsolute} from 'node:path';
import {createStudioWindow} from './window.mjs';
import {configureStudioProject} from './project-config.mjs';
protocol.registerSchemesAsPrivileged([{scheme:'studio-app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
app.enableSandbox();
app.whenReady().then(async()=>{
const projectId=process.env.APP_STUDIO_PROJECT_ID??'local-project';
const stateDirectory=process.env.APP_STUDIO_STATE_DIR??join(app.getPath('userData'),process.env.APP_STUDIO_SOLO_MODE==='development'?'solo-development-state':'studio-state');
if(!isAbsolute(stateDirectory))throw Error('DESKTOP_STATE_DIRECTORY_INVALID');
const {journal,host:soloHost}=openSoloDesktopState(stateDirectory,{mode:process.env.APP_STUDIO_SOLO_MODE,packaged:app.isPackaged});
const projectHost=configureStudioProject(journal,projectId,{approvedRoots:process.env.APP_STUDIO_ALLOWED_ROOTS,registration:process.env.APP_STUDIO_PROJECT_REGISTRATION});
const gitReviewReader=configureGitDescriptorReview(projectHost,projectId,process.env.APP_STUDIO_GIT_BASE_COMMIT,process.env.APP_STUDIO_GIT_WORKTREE_ID);
await createStudioWindow({journal,projectId,projectHost,gitReviewReader,soloHost});
app.on('window-all-closed',()=>app.quit());
app.on('will-quit',()=>journal.close());
}).catch(()=>{console.error('DESKTOP_START_FAILED');app.exit(1);});
