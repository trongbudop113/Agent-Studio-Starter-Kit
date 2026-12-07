// Only synthetic JSONL. Never authenticates, reads credentials or calls a model.
const [dialect,mode='complete']=process.argv.slice(2),session='fixture-session';
const emit=event=>process.stdout.write(JSON.stringify(event)+'\n');
if(mode==='invalid'){process.stdout.write('NOT_JSON\n');}
else if(mode==='oversized'){process.stdout.write('x'.repeat(300000));}
else{
  if(dialect==='claude-code'){
    emit({type:'system',subtype:'init',session_id:session});
    if(mode==='quota'||mode==='auth')emit({type:'system',subtype:'api_retry',session_id:session,error:mode==='quota'?'rate_limit':'authentication_failed',error_status:mode==='quota'?429:401,message:'SYNTHETIC_PRIVATE'});
    else if(mode==='tool')emit({type:'stream_event',session_id:session,event:{type:'content_block_start',content_block:{type:'tool_use',name:'Bash',input:'SYNTHETIC_PRIVATE'}}});
    else{
      emit({type:'stream_event',session_id:mode==='wrong-scope'?'other':session,event:{type:'content_block_delta',delta:{type:'text_delta',text:'FIXTURE_OUTPUT'}}});
      if(mode==='subagent')emit({type:'stream_event',session_id:'other',parent_tool_use_id:'subagent',event:{type:'content_block_delta',delta:{type:'text_delta',text:'SYNTHETIC_PRIVATE'}}});
      if(mode!=='hang'&&mode!=='abrupt')emit({type:'result',subtype:'success',session_id:session,is_error:false});
    }
  }else{
    emit({type:'init',session_id:session,model:'synthetic'});
    if(mode==='tool')emit({type:'tool_use',tool_name:'run_shell_command',parameters:{command:'SYNTHETIC_PRIVATE'}});
    else if(mode==='error')emit({type:'result',status:'error',error:{type:'Error',message:'SYNTHETIC_PRIVATE'}});
    else{
      emit({type:'message',role:'assistant',content:'FIXTURE_OUTPUT',delta:true});
      if(mode!=='hang'&&mode!=='abrupt')emit({type:'result',status:'success'});
    }
  }
  if(mode==='trailing')emit({type:'message',role:'assistant',content:'SYNTHETIC_PRIVATE'});
}
if(mode==='nonzero')process.exitCode=1;
if(mode==='hang')setInterval(()=>{},1000);
