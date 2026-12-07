import {SQLiteExecutionJournal} from '@agent-studio/database';
import {RuleHostGateway} from '@agent-studio/provider-headless';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [directory,workspace,executionId,mode]=process.argv.slice(2);
const journal=new SQLiteExecutionJournal(directory,{clock:()=>1000}),rules=journal.rules.execution(executionId);
const ready=()=>{process.stdout.write('ACTION_READY\n');setInterval(()=>{},1000);};
const gateway=new RuleHostGateway({execution:{executionId,projectId:rules.context.projectId,taskId:rules.context.taskId},rules,expectedHash:rules.hash,workspace,tools:'allowed',policy:{read:'deny',write:'allow',commands:'allow',network:'deny',merge:'deny'},commandIds:['fixture-check'],origins:[],ledger:journal.actions,requireDurableLedger:true,command:async()=>{
 if(mode==='after-effect')writeFileSync(join(workspace,'marker.txt'),'SYNTHETIC_EFFECT',{flag:'wx',mode:0o600});
 ready();return await new Promise(()=>{});
}});
if(mode==='completed'){
 await gateway.dispatch({executionId,actionId:'worker-action',kind:'write',path:'result.txt',text:'SYNTHETIC_EFFECT'},new AbortController().signal);ready();
}else await gateway.dispatch({executionId,actionId:'worker-action',kind:'command',commandId:'fixture-check'},new AbortController().signal);
