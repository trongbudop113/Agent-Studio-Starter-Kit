// Test-process-only builtin interception; never writes DECISIONS.md or a profile.
import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const original=fs.readFileSync,target=resolve('DECISIONS.md');
const sha=()=>createHash('sha256').update(original(target)).digest('hex'),before=sha();
let modifiedReads=0,rejected=false;
fs.readFileSync=function(path,options){const result=Reflect.apply(original,this,arguments);if(resolve(String(path))===target&&options==='utf8'){modifiedReads++;return result.replace('Agent Studio;','Synthetic unauthorized earlier ADR;');}return result;};
syncBuiltinESMExports();
process.argv[2]='phase7/results/qa-negative-unexpected-output.json';
try{await import('../../scripts/phase7-preflight.mjs');}
catch(error){if(error instanceof Error&&error.message==='UNAUTHORIZED_REQUIREMENT_DRIFT')rejected=true;else throw error;}
finally{fs.readFileSync=original;syncBuiltinESMExports();}
if(!rejected||modifiedReads===0||sha()!==before||fs.existsSync(process.argv[2]))throw Error('PREFIX_NEGATIVE_FAILED');
const result={status:'PASS',test:'Earlier ADR changed only in test-process read while ADR018/hash marker retained',unauthorizedChangeRejected:true,actualFileUnchanged:true,profileContentsRead:false,runtimeQualification:false,modifiedReads};
fs.writeFileSync('phase7/results/qa-prefix-negative.json',JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});
console.log(JSON.stringify(result));
