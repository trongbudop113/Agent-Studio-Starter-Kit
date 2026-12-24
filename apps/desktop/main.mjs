import {SQLiteExecutionJournal} from '@agent-studio/database';
import {localProject} from './local-project.mjs';
import {liveSession} from './live-session.mjs';
import {TeamConfigurationStore} from '@agent-studio/studio/team-configuration-service';
import {openSourceDesktopState} from '@agent-studio/studio/source-import-service';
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
const stateDirectory=process.env.APP_STUDIO_STATE_DIR??join(app.getPath('userData'),process.env.APP_STUDIO_SOURCE_MODE==='development'?'source-development-state':process.env.APP_STUDIO_SOLO_MODE==='development'?'solo-development-state':'studio-state');
if(!isAbsolute(stateDirectory))throw Error('DESKTOP_STATE_DIRECTORY_INVALID');
if(process.env.APP_STUDIO_SOURCE_MODE&&process.env.APP_STUDIO_SOLO_MODE)throw Error('DESKTOP_MODE_CONFLICT');
const personal=typeof STUDIO_PERSONAL_BUILD!=='undefined'&&STUDIO_PERSONAL_BUILD&&app.isPackaged&&app.getName()==='Agent Studio'&&projectId==='local-project'&&
 !['STATE_DIR','PROJECT_ID','ALLOWED_ROOTS','PROJECT_REGISTRATION','SOLO_MODE','SOURCE_MODE'].some(k=>process.env['APP_STUDIO_'+k]!==undefined);
if(personal&&!app.requestSingleInstanceLock()){app.quit();return;}
const sourceState=process.env.APP_STUDIO_SOURCE_MODE?openSourceDesktopState(stateDirectory,{mode:process.env.APP_STUDIO_SOURCE_MODE,packaged:app.isPackaged}):undefined;
const {journal,host:soloHost}=personal?{journal:new SQLiteExecutionJournal(stateDirectory,{requireBindings:true})}:sourceState?{journal:sourceState.journal,host:undefined}:openSoloDesktopState(stateDirectory,{mode:process.env.APP_STUDIO_SOLO_MODE,packaged:app.isPackaged});
const projectHost=personal?localProject(journal,projectId):configureStudioProject(journal,projectId,{approvedRoots:process.env.APP_STUDIO_ALLOWED_ROOTS,registration:process.env.APP_STUDIO_PROJECT_REGISTRATION});
const gitReviewReader=configureGitDescriptorReview(projectHost,projectId,process.env.APP_STUDIO_GIT_BASE_COMMIT,process.env.APP_STUDIO_GIT_WORKTREE_ID);
const sourceImporter=sourceState?.bind?.(projectId,projectHost);
const teamConfigurationStore=new TeamConfigurationStore(join(stateDirectory,'team-configuration.sqlite'));
const live=personal?liveSession({journal,projectHost,projectId,stateDirectory}):undefined;
await createStudioWindow({live,registryHost:live?.registryHost,teamConfigurationStore,journal,projectId,projectHost,gitReviewReader,soloHost,sourceHost:sourceImporter,sourceImporter});
app.on('window-all-closed',()=>app.quit());
app.on('will-quit',()=>{teamConfigurationStore.close();journal.close();});
}).catch(()=>{console.error('DESKTOP_START_FAILED');app.exit(1);});
