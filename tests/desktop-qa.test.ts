import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Desktop host policy is a runtime .mjs entry point, tested without importing Electron.
import {assetPath,createReadHandler,fenceSession,DOCUMENT_URL,ASSETS,CSP} from '../apps/desktop/policy.mjs';

const denied={requestId:null,ok:false,code:'INVALID_REQUEST'};
const wire=JSON.stringify({requestId:'qa-desktop',kind:'workflows',limit:1});
function fixture(){let calls=0;const frame={url:DOCUMENT_URL};const contents={mainFrame:frame,isDestroyed:()=>false};const window={webContents:contents,isDestroyed:()=>false};const service={handle:(request:unknown)=>{calls++;return {requestId:'qa-desktop',ok:true,kind:'workflows',data:[],request};}};return {window,contents,frame,service,calls:()=>calls};}

test('QA-D01 IPC denies foreign renderer, subframe, navigated or destroyed source before decoding/reading',()=>{
 const f=fixture(),read=createReadHandler(f.window,f.service);
 for(const event of [{sender:{...f.contents},senderFrame:f.frame},{sender:f.contents,senderFrame:{url:DOCUMENT_URL}},{sender:f.contents,senderFrame:null},null])assert.deepEqual(read(event,wire),denied);
 f.frame.url=DOCUMENT_URL+'?same-origin';assert.deepEqual(read({sender:f.contents,senderFrame:f.frame},wire),denied);f.frame.url=DOCUMENT_URL;
 f.contents.isDestroyed=()=>true;assert.deepEqual(read({sender:f.contents,senderFrame:f.frame},wire),denied);f.contents.isDestroyed=()=>false;
 f.window.isDestroyed=()=>true;assert.deepEqual(read({sender:f.contents,senderFrame:f.frame},wire),denied);assert.equal(f.calls(),0);
});

test('QA-D02 only bounded exact JSON read request reaches host service and errors are redacted',()=>{
 const f=fixture(),read=createReadHandler(f.window,f.service),event={sender:f.contents,senderFrame:f.frame};
 for(const bad of [undefined,{},'{bad','é'.repeat(1025),JSON.stringify({requestId:'qa-desktop',kind:'execute',limit:1}),JSON.stringify({requestId:'qa-desktop',kind:'workflows',limit:1,projectId:'foreign'})])assert.deepEqual(read(event,bad),denied);
 assert.equal(f.calls(),0);assert.equal(read(event,wire).ok,true);assert.equal(f.calls(),1);
 const broken=createReadHandler(f.window,{handle(){throw Error('SYNTHETIC_PRIVATE_DIAGNOSTIC');}});assert.deepEqual(broken(event,wire),denied);
});

test('QA-D03 custom scheme exact allowlist rejects traversal, aliases, query, fragment, credentials and methods',()=>{
 for(const path of Object.keys(ASSETS))assert.equal(assetPath('studio-app://ui'+path,'GET'),path);
 for(const url of [DOCUMENT_URL+'?x',DOCUMENT_URL+'#x','studio-app://ui:80/index.html','studio-app://user@ui/index.html','studio-app://UI/index.html','studio-app://ui//index.html','studio-app://ui/../index.html','studio-app://ui/%2e%2e/index.html','studio-app://ui/%69ndex.html','file:///index.html','https://ui/index.html','studio-app://ui/preload.cjs','studio-app://ui/'])assert.equal(assetPath(url),null);
 for(const method of ['POST','HEAD','OPTIONS','get',''])assert.equal(assetPath(DOCUMENT_URL,method),null);
 assert.match(CSP,/default-src 'none'/);assert.match(CSP,/connect-src 'none'/);assert.match(CSP,/frame-src 'none'/);assert.equal(CSP.includes('unsafe-'),false);
});

test('QA-D04 session defaults deny permission/network/download and allows only local fixed assets',()=>{
 let permission:Function|undefined,check:Function|undefined,before:Function|undefined,download:Function|undefined;
 const session={setPermissionRequestHandler:(f:Function)=>permission=f,setPermissionCheckHandler:(f:Function)=>check=f,webRequest:{onBeforeRequest:(f:Function)=>before=f},on:(name:string,f:Function)=>{assert.equal(name,'will-download');download=f;}};fenceSession(session);
 let granted:unknown;permission!({},'media',(value:unknown)=>granted=value);assert.equal(granted,false);assert.equal(check!({},'geolocation','https://foreign'),false);
 for(const [url,method,cancel] of [[DOCUMENT_URL,'GET',false],['https://example.invalid/','GET',true],['ws://127.0.0.1/','GET',true],['file:///private/data','GET',true],[DOCUMENT_URL,'POST',true]] as const){let result:unknown;before!({url,method},(value:unknown)=>result=value);assert.deepEqual(result,{cancel});}
 let prevented=0,cancelled=0;download!({preventDefault:()=>prevented++},{cancel:()=>cancelled++});assert.equal(prevented,1);assert.equal(cancelled,1);
});
