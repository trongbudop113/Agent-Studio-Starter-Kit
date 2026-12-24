import {app} from 'electron';
process.on('uncaughtException',e=>{console.error(e.stack);app.exit(1);});
process.on('unhandledRejection',e=>{console.error(e);app.exit(1);});
import('./team-config-desktop-smoke.mjs').catch(e=>{console.error(e.stack);app.exit(1);});
