import {app} from 'electron';
process.on('uncaughtException',error=>{console.error(error.stack);app.exit(1);});
process.on('unhandledRejection',error=>{console.error(error);app.exit(1);});
import('./worktree-registration-desktop-smoke.mjs').catch(error=>{console.error(error.stack);app.exit(1);});
