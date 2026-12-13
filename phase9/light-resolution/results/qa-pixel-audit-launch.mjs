import {app} from 'electron';
process.on('uncaughtException',error=>{console.error(error.stack);app.exit(1);});
process.on('unhandledRejection',error=>{console.error(error);app.exit(1);});
// Fire-and-forget import lets Electron finish bootstrap before the imported module awaits app.whenReady().
import('./qa-pixel-audit.mjs').catch(error=>{console.error(error.stack);app.exit(1);});
