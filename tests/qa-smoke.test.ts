import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';

// Module hooks replace both provider package and CLI discovery. This test never
// executes a real Codex CLI/model or accesses an existing profile/control file.
for(const scenario of ['missing-session','resume-tool','cancel-tool'])
test('QA-SMOKE lifecycle '+scenario+' cannot retain PASS after first successful leg',()=>{
  const root=realpathSync(mkdtempSync('/private/tmp/agent-studio-real-poc-qa-smoke-'));
  const profile=join(root,'test-b');mkdirSync(profile,{mode:0o700});
  const control=join(root,'synthetic-control.json');
  writeFileSync(control,JSON.stringify({runtimeRoot:root,profiles:{'test-b':profile}}),{mode:0o600});
  const stub=`
export class CodexError extends Error {constructor(kind){super(kind);this.kind=kind;}}
export class ManagedCodexFactory {static async create(){return {verification:{version:'synthetic-only'}};}}
export class CodexAdapter {
  async status(){return {authenticated:true,identityVerified:false,status:'ready'};}
  capabilities(){return {sandbox:null};}
  sessionReference(){return process.env.QA_SMOKE_SCENARIO==='missing-session'?undefined:'synthetic-session';}
  failureReason(){return undefined;}
  async cancel(){return {found:true};}
  async *execute(request){
    yield {type:'started'};
    const cancel=request.input.includes('cancellation test');
    if(cancel&&process.env.QA_SMOKE_SCENARIO==='cancel-tool')yield {type:'tool_request'};
    yield {type:'message',text:cancel?'synthetic color':'STUDIO_CODEX_OK'};
    yield cancel?{type:'error',code:'CANCELLED'}:{type:'completed'};
  }
  async *resumeNative(){
    yield {type:'started'};
    if(process.env.QA_SMOKE_SCENARIO==='resume-tool')yield {type:'tool_result'};
    yield {type:'message',text:'STUDIO_CODEX_OK'};yield {type:'completed'};
  }
}
`;
  const providerURL='data:text/javascript,'+encodeURIComponent(stub);
  const childProcessURL='data:text/javascript,'+encodeURIComponent('export const execFileSync=()=>"/SYNTHETIC_NO_EXECUTABLE";');
  const hook=join(root,'synthetic-module-hooks.mjs');
  writeFileSync(hook,`import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,next){
 if(specifier==='@agent-studio/provider-codex')return {url:${JSON.stringify(providerURL)},shortCircuit:true};
 if(specifier==='node:child_process')return {url:${JSON.stringify(childProcessURL)},shortCircuit:true};
 return next(specifier,context);
}});`);
  const directory=resolve('phase1/results/qa-codex-live-review');mkdirSync(directory,{recursive:true});
  const evidence=join(directory,'synthetic-'+scenario+'-'+randomUUID()+'.json');
  const result=spawnSync(process.execPath,['--import',hook,'scripts/codex-smoke.mjs','--run-model','--lifecycle',
    '--test-profile-control',control,'--test-profile','test-b','--evidence',evidence],
    {cwd:process.cwd(),env:{PATH:'/usr/bin:/bin',QA_SMOKE_SCENARIO:scenario},encoding:'utf8',timeout:10000});
  assert.equal(result.status,2,result.stderr);
  const report=JSON.parse(readFileSync(evidence,'utf8')) as {status:string;execution:{completed:boolean}};
  assert.equal(report.execution.completed,true);assert.equal(report.status,'BLOCKED');
});
