// QA-only instrumentation: no arguments, paths, process output or repository text recorded.
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {performance} from 'node:perf_hooks';
import {writeFileSync} from 'node:fs';
const original=childProcess.spawnSync,records=[];
childProcess.spawnSync=function(command,...rest){const watched=typeof command==='string'&&command.endsWith('/git-object-reader');if(!watched)return original.call(this,command,...rest);const start=performance.now();let result;try{result=original.call(this,command,...rest);return result;}finally{records.push({durationMs:Math.round((performance.now()-start)*1000)/1000,exitCode:result?.status??null,signal:result?.signal??null,errorCode:result?.error?.code??null,stdoutBytes:result?.stdout?.length??0,stderrBytes:result?.stderr?.length??0});}};
syncBuiltinESMExports();
process.on('exit',()=>{if(records.length>0&&process.env.STUDIO_QA_PERF_LOG)writeFileSync(process.env.STUDIO_QA_PERF_LOG,JSON.stringify({scope:'QA-only helper spawn timings; no arguments/paths/output contents; instrumentation may affect scheduling and does not prove root cause',records},null,2)+'\n');});
