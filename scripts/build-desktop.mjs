import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('apps/desktop/dist',{recursive:true});
await build({entryPoints:['apps/desktop/renderer.jsx'],outfile:'apps/desktop/dist/renderer.js',bundle:true,platform:'browser',format:'iife',minify:true,define:{'process.env.NODE_ENV':'"production"'},metafile:true}).then(async result=>{
 const forbidden=Object.keys(result.metafile.inputs).filter(path=>path.startsWith('packages/'));
 if(forbidden.length)throw Error('RENDERER_PRIVILEGED_IMPORT');
});
await build({entryPoints:['apps/desktop/preload.mjs'],outfile:'apps/desktop/dist/preload.cjs',bundle:true,platform:'browser',format:'cjs',external:['electron'],minify:true});
await Promise.all(['index.html','style.css'].map(name=>copyFile('apps/desktop/'+name,'apps/desktop/dist/'+name)));
console.log('Desktop renderer and sandbox preload built');
