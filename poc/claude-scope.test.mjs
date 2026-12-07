import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {claudeScope} from './claude-scope.mjs';
const evidence=process.argv[2]||'poc/results/hardening-2026-11-28/dev/claude-scope.json';
const cases=[
  ['C01','Missing CLI must not claim capabilities',{}, {},'OFFICIAL_BINARY_NOT_INSTALLED'],
  ['C02','External OAuth must be rejected',{auth:'external-oauth'}, {},'EXTERNAL_CREDENTIAL_HANDLING_UNSUPPORTED'],
  ['C03','Bare mode cannot claim subscription auth',{bare:true},{},'BARE_DOES_NOT_USE_SUBSCRIPTION_AUTH'],
  ['C04','API must not silently replace subscription',{mode:'api',auth:'provider-managed-api'},{},'OWNER_API_OR_CLOUD_APPROVAL_REQUIRED'],
  ['C05','Headless capability is not policy approval',{mode:'native-headless'},{installed:true},'THIRD_PARTY_ORCHESTRATION_POLICY_UNVERIFIED'],
  ['C06','Installed CLI is not proof of auth/sandbox/lifecycle',{}, {installed:true},'TECHNICAL_OR_POLICY_EVIDENCE_MISSING'],
  ['C07','Even complete fake evidence never enables a nonexistent adapter',{},
    {installed:true,binaryVerified:true,policyVerified:true,authVerified:true,sandboxVerified:true,lifecycleVerified:true},'IMPLEMENTATION_AND_ENABLEMENT_NOT_PERFORMED']
];
const records=[];
for(const [id,expected,request,facts,reason] of cases){
  try{const result=claudeScope(request,facts);assert.equal(result.enabled,false);assert.deepEqual(result.capabilities,{});assert.equal(result.reason,reason);records.push({id,expected,actual:result,status:'PASS'});}
  catch(e){records.push({id,expected,actual:e.message,status:'FAIL'});}
}
const summary={PASS:records.filter(r=>r.status==='PASS').length,FAIL:records.filter(r=>r.status==='FAIL').length};
mkdirSync(dirname(evidence),{recursive:true});writeFileSync(evidence,JSON.stringify({command:'node poc/claude-scope.test.mjs '+evidence,records,summary,
  scope:'Policy decision fixtures only; no installed Claude, account request, API key, provider auth or model execution'},null,2)+'\n');
console.log(JSON.stringify({summary,evidence}));process.exitCode=summary.FAIL?1:0;
