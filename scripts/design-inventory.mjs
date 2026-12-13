// Build/QA-only TypeScript AST scanner. No app IPC or arbitrary runtime filesystem reader.
import ts from 'typescript';
import {lstatSync,readdirSync,readFileSync,realpathSync} from 'node:fs';
import {resolve,join,relative,dirname,posix} from 'node:path';
import {designHash,designTextHash} from '@agent-studio/studio/design-consistency';
const allowed=/\.(?:js|jsx|mjs|ts|tsx|json|css|md)$/;
export function scanDesignInventory({root,projectId,generation,apps,externals=[]}){
 if(!Array.isArray(apps)||!apps.length||!Array.isArray(externals))throw Error('SCAN_OPTIONS');
 const base=resolve(root);if(realpathSync(base)!==base||lstatSync(base).isSymbolicLink())throw Error('SCAN_ROOT');
 const files=[],screens=[],unsupported=[],texts=new Map();let bytes=0;
 for(const app of apps){
  if(!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(app.id)||!/^[-A-Za-z0-9_/]+$/.test(app.directory)||app.directory.split('/').some(s=>!s||s==='..'||s==='.')||app.directory.startsWith('/'))throw Error('SCAN_SCOPE');
  const start=join(base,app.directory);if(realpathSync(start)!==start)throw Error('SCAN_SCOPE_LINK');const walk=dir=>{
   const ds=lstatSync(dir);if(ds.isSymbolicLink()||!ds.isDirectory())throw Error('SCAN_DIRECTORY');
   for(const name of readdirSync(dir).sort()){
    if(name==='dist'||name==='node_modules'||name.startsWith('.'))continue;
    const abs=join(dir,name),stat=lstatSync(abs),path=relative(base,abs).split('\\').join('/');
    if(stat.isSymbolicLink())throw Error('SCAN_SYMLINK');if(stat.isDirectory()){walk(abs);continue;}
    if(!stat.isFile()||stat.nlink!==1)throw Error('SCAN_FILE');if(!allowed.test(name))continue;
    if(stat.size>262144||(bytes+=stat.size)>4194304||files.length>=512)throw Error('SCAN_BUDGET');
    const text=readFileSync(abs,'utf8');if(Buffer.from(text).length!==stat.size||text.includes('\0'))throw Error('SCAN_TEXT');
    texts.set(path,text);files.push({path,sha256:designTextHash(text),imports:[],content:path.endsWith('.master.json')?text:null});
    if(/-view\.(?:jsx|tsx)$/.test(name))screens.push({id:path.replaceAll('/','-').replace(/\.(jsx|tsx)$/,''),appId:app.id,path});
   }
  };walk(start);
 }
 if(new Set(files.map(f=>f.path)).size!==files.length||new Set(apps.map(a=>a.id)).size!==apps.length)throw Error('SCAN_DUPLICATE_SCOPE');
 const sources=new Set(files.map(f=>f.path));
 const resolveImport=(from,spec)=>{
  if(!spec.startsWith('.')){if(!externals.includes(spec))unsupported.push('external-'+unsupported.length);return null;}
  const p=posix.normalize(posix.join(posix.dirname(from),spec));
  const candidates=[p,...['.ts','.tsx','.js','.jsx','.mjs','.json','.css'].map(x=>p+x),...['index.ts','index.tsx','index.js','index.jsx','index.mjs'].map(x=>p+'/'+x)].filter(x=>sources.has(x));
  if(candidates.length!==1){unsupported.push('unresolved-'+unsupported.length);return null;}return candidates[0];
 };
 for(const f of files){if(f.path.endsWith('.css')&&/@import\b/i.test(texts.get(f.path)))unsupported.push('css-import-'+unsupported.length);if(!/\.(?:js|jsx|mjs|ts|tsx)$/.test(f.path))continue;
  const tree=ts.createSourceFile(f.path,texts.get(f.path),ts.ScriptTarget.Latest,true);
  if(tree.parseDiagnostics.length){unsupported.push('syntax-'+unsupported.length);continue;}
  const imports=[];const visit=node=>{
   if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier){if(!ts.isStringLiteral(node.moduleSpecifier))unsupported.push('module-'+unsupported.length);else imports.push(node.moduleSpecifier.text);}
   if(ts.isIdentifier(node)&&['require','eval','Function','createRequire','importScripts','Worker','SharedWorker'].includes(node.text))unsupported.push('loader-'+unsupported.length);
   if(ts.isImportEqualsDeclaration(node)||ts.isCallExpression(node)&&(node.expression.kind===ts.SyntaxKind.ImportKeyword||ts.isIdentifier(node.expression)&&node.expression.text==='require'))unsupported.push('dynamic-'+unsupported.length);
   ts.forEachChild(node,visit);
  };visit(tree);f.imports=[...new Set(imports.map(spec=>resolveImport(f.path,spec)).filter(Boolean))].sort();
 }
 const masters=new Set(files.filter(f=>f.path.endsWith('.master.json')).map(f=>{try{return JSON.parse(f.content).implementation;}catch{unsupported.push('mapping-'+unsupported.length);return null;}}));
 return {schemaVersion:1,projectId,generation,scanner:'typescript-static-v1',files:files.sort((a,b)=>a.path.localeCompare(b.path)),screens:screens.filter(s=>!masters.has(s.path)).sort((a,b)=>a.id.localeCompare(b.id)),unsupported};
}
export function stableDesignScan(options){const a=scanDesignInventory(options),b=scanDesignInventory(options);if(designHash(a)!==designHash(b))throw Error('SCAN_CHANGED');return a;}
