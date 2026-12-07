// Official ASAR/fuse tools; preparation and readback only. Never patches/signs a binary.
import {createPackage,getRawHeader,extractFile,listPackage} from '@electron/asar';
import {getCurrentFuseWire,FuseState,FuseV1Options} from '@electron/fuses';
import {readFileSync,writeFileSync,mkdtempSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';import {createHash} from 'node:crypto';
const [operation,app,expected,version]=process.argv.slice(2),resources=join(app,'Contents/Resources'),archive=join(resources,'app.asar');
const hash=b=>createHash('sha256').update(b).digest('hex');
const entry=(digest)=>`import {app} from 'electron';\nimport {join} from 'node:path';\nimport {pathToFileURL} from 'node:url';\nimport {verifyPackagedResources} from './package-integrity.mjs';\ntry{const root=join(process.resourcesPath,'app-payload');const proof=verifyPackagedResources(root,${JSON.stringify(digest)});console.log(JSON.stringify({event:'packaged-bootstrap-verified',appVersion:proof.version,isPackaged:app.isPackaged,payloadDigest:proof.manifestHash,layout:'asar-bootstrap'}));await import(pathToFileURL(join(root,'main.mjs')).href);}catch{console.error('PACKAGED_INTEGRITY_FAILED');app.exit(1);}\n`;
const managedEntry=digest=>entry(digest).replace("import {verifyPackagedResources} from './package-integrity.mjs';","import {verifyPackagedResources} from './package-integrity.mjs';\nimport {acquireManagedLifecycle} from './managed-lifecycle.mjs';").replace('try{const root=',"try{const lease=acquireManagedLifecycle(process.resourcesPath,app.getVersion());process.once('exit',()=>void lease.generation);const root=");
if(!/^[a-f0-9]{64}$/.test(expected??'')||!/^\d+\.\d+\.\d+$/.test(version??''))throw Error('ASAR_INPUT_INVALID');
const pkg=JSON.stringify({name:'agent-studio',productName:'Agent Studio',version,type:'module',main:'entry.mjs',private:true})+'\n';
if(operation==='prepare'||operation==='prepare-managed'){
 const stage=mkdtempSync('/private/tmp/agent-studio-asar-stage-');
 writeFileSync(join(stage,'package.json'),pkg);writeFileSync(join(stage,'entry.mjs'),operation==='prepare-managed'?managedEntry(expected):entry(expected));if(operation==='prepare-managed')copyFileSync('apps/desktop/managed-lifecycle.mjs',join(stage,'managed-lifecycle.mjs'));copyFileSync(join(resources,'app-payload/package-integrity.mjs'),join(stage,'package-integrity.mjs'));
 await createPackage(stage,archive);
}else if(operation!=='inspect')throw Error('ASAR_OPERATION_INVALID');
const header=getRawHeader(archive),names=listPackage(archive).map(s=>s.replace(/^\//,''));
const managed=names.includes('managed-lifecycle.mjs');
if(names.sort().join(',')!==(managed?'entry.mjs,managed-lifecycle.mjs,package-integrity.mjs,package.json':'entry.mjs,package-integrity.mjs,package.json')||extractFile(archive,'package.json').toString()!==pkg||extractFile(archive,'entry.mjs').toString()!==(managed?managedEntry(expected):entry(expected))||!extractFile(archive,'package-integrity.mjs').equals(readFileSync(join(resources,'app-payload/package-integrity.mjs'))))throw Error('ASAR_BOOTSTRAP_CHANGED');

const wire=await getCurrentFuseWire(app);if(wire.version!=='1')throw Error('FUSE_VERSION_UNSUPPORTED');
const fuses={};for(const [key,value] of Object.entries(wire)){if(key==='version')continue;const name=FuseV1Options[Number(key)];if(!name||![FuseState.ENABLE,FuseState.DISABLE,FuseState.REMOVED].includes(value))throw Error('FUSE_WIRE_UNSUPPORTED');fuses[name]=value===FuseState.REMOVED?'removed':value===FuseState.ENABLE;}
const desired={RunAsNode:false,EnableCookieEncryption:false,EnableNodeOptionsEnvironmentVariable:false,EnableNodeCliInspectArguments:false,EnableEmbeddedAsarIntegrityValidation:true,OnlyLoadAppFromAsar:true,LoadBrowserProcessSpecificV8Snapshot:false,GrantFileProtocolExtraPrivileges:false,WasmTrapHandlers:true};
if(Object.keys(fuses).sort().join(',')!==Object.keys(desired).sort().join(','))throw Error('FUSE_POLICY_INCOMPLETE');
console.log(JSON.stringify({schemaVersion:1,asarSha256:hash(readFileSync(archive)),asarHeaderSha256:hash(header.headerString),fuses,desiredFuses:desired,fusePolicySatisfied:Object.entries(desired).every(([name,value])=>fuses[name]===value),binaryModified:false,signingPerformed:false,...(managed?{managedLifecycle:1,managedSourceSha256:hash(extractFile(archive,'managed-lifecycle.mjs'))}:{})}));
