import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const directory=resolve(process.argv[2]??'phase1/results/developer');mkdirSync(directory,{recursive:true});
const commands=[
  ['build',['node_modules/typescript/lib/tsc.js','-b','--pretty','false']],
  ['git-reader-build',['scripts/build-git-reader.mjs']],
  ['typecheck',['node_modules/typescript/lib/tsc.js','-p','tsconfig.tests.json','--noEmit','--pretty','false']],
  ['tests',['--test','--test-concurrency=4','--test-reporter=tap',...readdirSync('tests').filter(f=>f.endsWith('.test.ts')).sort().map(f=>'tests/'+f)]]
];
const records=[];
for(const [id,args] of commands){
  const timeoutMs=id==='tests'?90000:60000;
  const start=performance.now(),result=spawnSync(process.execPath,args,{encoding:'utf8',timeout:timeoutMs});
  const output=(result.stdout??'')+(result.stderr??'');writeFileSync(join(directory,id+'.log'),output);
  records.push({id,command:'node '+args.join(' '),exitCode:result.status,timeoutMs,errorCode:result.error?.code??null,signal:result.signal,status:result.status===0?'PASS':'FAIL',durationMs:Math.round(performance.now()-start)});
  if(result.status!==0)break;
}
const summary={recordedAt:new Date().toISOString(),node:process.version,platform:process.platform,arch:process.arch,
  records,status:records.length===commands.length&&records.every(r=>r.status==='PASS')?'PASS':'FAIL'};
writeFileSync(join(directory,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
process.exitCode=summary.status==='PASS'?0:1;
