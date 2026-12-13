import {app} from 'electron';import('./qa-pixel-diagnostic.mjs').catch(e=>{console.error(e.stack);app.exit(1);});
