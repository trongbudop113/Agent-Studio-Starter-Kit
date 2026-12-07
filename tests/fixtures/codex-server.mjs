// JSON-RPC process fixture. Only synthetic metadata; never real auth or network.
import {createInterface} from 'node:readline';
import {spawn} from 'node:child_process';
const mode=process.argv[2]??'complete';
const thread='fixture-thread',turn='fixture-turn',loginId='fixture-login';let authenticated=!['signed-out','login','bad-login-url','api'].includes(mode);
const output=value=>process.stdout.write(JSON.stringify(value)+'\n');
const notify=(method,params)=>output({method,params});
const base={threadId:thread,turnId:turn};
if(mode==='ignore-term')process.on('SIGTERM',()=>{});
createInterface({input:process.stdin}).on('line',line=>{
  const request=JSON.parse(line),{id,method,params={}}=request;
  if(id==='server-approval'){
    if(request.error?.code===-32601)notify('item/completed',{...base,item:{type:'commandExecution',status:'declined'}});
    return;
  }
  if(method==='initialized')return;
  if(mode==='invalid-json'){process.stdout.write('NOT_JSON\n');return;}
  if(mode==='oversized'){process.stdout.write('x'.repeat(10000));return;}
  if(mode==='hang')return;
  if(mode==='ignore-term'){if(method==='initialize')output({id,result:{ready:true}});return;}
  if(mode==='rpc-error'){output({id,error:{code:-32000,message:'SYNTHETIC_PRIVATE_DIAGNOSTIC'}});return;}
  if(method==='initialize'){
    if(mode==='descendant'){
      const child=spawn(process.execPath,['-e',"process.on('SIGTERM',()=>{});process.send('ready');setInterval(()=>{},1000)"],{stdio:['ignore','inherit','inherit','ipc']});
      child.once('message',()=>output({id,result:{ready:true}}));
      process.stdin.once('end',()=>{child.disconnect();process.exit(0);});return;
    }
    if(mode==='exit'){process.exit(7);return;}
    if(mode==='out-of-order'){
      setTimeout(()=>output({id,result:{ready:true}}),id%2?10:1);return;
    }
    output({id,result:{ready:true}});
    if(mode==='queue-flood')for(let i=0;i<100;i++)notify('item/agentMessage/delta',{...base,delta:'x'});
    if(mode==='server-request')output({id:'server-approval',method:'item/commandExecution/requestApproval',params:{command:'SYNTHETIC_DO_NOT_EXECUTE'}});
    return;
  }
  if(method==='account/read'){
    output({id,result:{account:mode==='api'?{type:'apiKey'}:authenticated?{type:'chatgpt',email:'fixture@example.invalid'}:null}});return;
  }
  if(method==='account/login/start'){
    output({id,result:{loginId,authUrl:mode==='bad-login-url'?'https://example.invalid/collect':'https://auth.openai.com/oauth/authorize?state=synthetic'}});
    if(mode==='login')setTimeout(()=>{authenticated=true;notify('account/login/completed',{loginId,success:true});},5);
    return;
  }
  if(method==='account/login/cancel'){output({id,result:{}});return;}
  if(method==='thread/start'||method==='thread/resume'){
    output({id,result:{thread:{id:params.threadId??thread},approvalPolicy:mode==='bad-policy'?'on-request':'never',
      activePermissionProfile:{id:mode==='bad-policy'?'unsafe':'fixture-policy'}}});return;
  }
  if(method==='turn/start'){
    output({id,result:{turn:{id:turn,status:'inProgress'}}});
    notify('turn/started',{threadId:thread,turn:{id:turn,status:'inProgress'}});
    if(mode==='cancel'){
      notify('item/agentMessage/delta',{...base,delta:'FIXTURE_STARTED'});return;
    }
    if(mode==='wrong-scope'){
      notify('item/agentMessage/delta',{...base,turnId:'other-turn',delta:'WRONG'});
      notify('item/agentMessage/delta',{...base,threadId:'other-thread',delta:'WRONG'});
      notify('item/agentMessage/delta',{delta:'MISSING_SCOPE'});
    }
    if(['quota','quota-zero','quota-unknown'].includes(mode)){
      notify('turn/completed',{threadId:thread,turn:{id:turn,status:'failed',error:{codexErrorInfo:'usageLimitExceeded',retryAfterSeconds:mode==='quota-zero'?0:mode==='quota-unknown'?null:3600,message:'SYNTHETIC_PRIVATE'}}});return;
    }
    if(mode==='failed'){
      notify('turn/completed',{threadId:thread,turn:{id:turn,status:'failed',error:{message:'SYNTHETIC_PRIVATE'}}});return;
    }
    if(mode==='tool'){
      notify('item/started',{...base,item:{type:'commandExecution',command:'SYNTHETIC_PRIVATE_ARGUMENTS'}});
      notify('item/completed',{...base,item:{type:'commandExecution',status:'completed',stdout:'SYNTHETIC_PRIVATE_RESULT'}});
    }
    notify('item/agentMessage/delta',{...base,delta:'FIXTURE_OUTPUT'});
    notify('turn/completed',{threadId:thread,turn:{id:turn,status:'completed'}});return;
  }
  if(method==='turn/interrupt'){
    output({id,result:{}});notify('turn/completed',{threadId:thread,turn:{id:turn,status:'interrupted'}});return;
  }
});
if(mode==='ignore-term')setInterval(()=>{},1000);
