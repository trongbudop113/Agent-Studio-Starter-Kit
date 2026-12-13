import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const directory=resolve(process.argv[2]??'phase1/results/developer');mkdirSync(directory,{recursive:true});
// The growing regression suite runs in two deterministic, complete sequential shards.
// Each child keeps concurrency=4 and a 90s cap. Total test budget is now 180s.
const files=readdirSync('tests').filter(f=>f.endsWith('.test.ts')).sort().map(f=>'tests/'+f);
const shards=[files.filter((_,i)=>i%2===0),files.filter((_,i)=>i%2===1)];
if(new Set(shards.flat()).size!==files.length||shards.flat().length!==files.length)throw Error('TEST_COVERAGE_INVALID');
writeFileSync(join(directory,'test-manifest.json'),JSON.stringify({files,shards,testConcurrency:4,perShardTimeoutMs:90000,totalTestBudgetMs:180000},null,2)+'\n');
const commands=[
  ['build',['node_modules/typescript/lib/tsc.js','-b','--pretty','false']],
  ['git-reader-build',['scripts/build-git-reader.mjs']],
  ['source-reader-build',['scripts/build-source-reader.mjs']],
  ['typecheck',['node_modules/typescript/lib/tsc.js','-p','tsconfig.tests.json','--noEmit','--pretty','false']],
  ['tests',[]]
];
const records=[];
for(const [id,args] of commands){
  if(id==='tests'){
    const start=performance.now(),results=[],outputs=[];
    for(const [index,files] of shards.entries()){
      const args=['--test','--test-concurrency=4','--test-reporter=tap',...files],at=performance.now();
      const result=spawnSync(process.execPath,args,{encoding:'utf8',timeout:90000});
      const output=(result.stdout??'')+(result.stderr??'');writeFileSync(join(directory,'test-shard-'+(index+1)+'.log'),output);outputs.push('# Regression shard '+(index+1)+' / '+shards.length+'\n'+output);
      results.push({index:index+1,files,command:'node '+args.join(' '),exitCode:result.status,errorCode:result.error?.code??null,signal:result.signal,status:result.status===0?'PASS':'FAIL',timeoutMs:90000,durationMs:Math.round(performance.now()-at)});
      if(result.status!==0)break;
    }
    writeFileSync(join(directory,'tests.log'),outputs.join('\n'));
    const passed=results.length===shards.length&&results.every(r=>r.status==='PASS');
    records.push({id,command:'Two sequential complete deterministic Node test shards; see test-manifest.json and shards',exitCode:passed?0:1,timeoutMs:90000,totalTestBudgetMs:180000,status:passed?'PASS':'FAIL',durationMs:Math.round(performance.now()-start),shards:results});
    if(!passed)break;
    continue;
  }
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
