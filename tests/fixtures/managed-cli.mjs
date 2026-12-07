// Synthetic CLI contract executable. No auth-store/model/network access.
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const [dialect,...args]=process.argv.slice(2),home=process.env.HOME;
const modePath=join(home,'fixture-mode');
const mode=existsSync(modePath)?readFileSync(modePath,'utf8'):'complete';
if(args[0]==='--version'){console.log('fixture 1.0');}
else if(args[0]==='--help')console.log('--print --output-format --verbose --include-partial-messages --tools --disallowedTools --restricted --safe-mode --strict-mcp-config --mcp-config --settings --permission-prompts --no-session-persistence');
else if(args[0]==='auth'){
  if(mode==='bad-status'){console.log('NOT_JSON');}
  else{
    console.log(JSON.stringify({configDirectory:mode==='wrong-home'?'/wrong':home,authMethod:mode==='api'?'api_key':mode==='signed-out'?'none':'claude.ai',
      loggedIn:mode!=='signed-out',...(mode==='no-identity'?{}:{email:'fixture@example.invalid'}),raw:'SYNTHETIC_PRIVATE'}));
    if(mode==='signed-out')process.exitCode=1;
  }
}else{
  let prompt='';for await(const chunk of process.stdin)prompt+=chunk.toString();
  if(process.env.ANTHROPIC_API_KEY||process.env.GEMINI_API_KEY||process.env.NODE_OPTIONS||process.env.GOOGLE_API_KEY)throw new Error('MUST_NOT_INHERIT');
  if(prompt!=='Synthetic managed host prompt')throw new Error('BAD_STDIN');
  const settingsPath=dialect==='gemini'?process.env.GEMINI_CLI_SYSTEM_SETTINGS_PATH:args[args.indexOf('--settings')+1];
  const config=JSON.parse(readFileSync(settingsPath,'utf8'));
  if(dialect==='gemini'&&config.hooksConfig.enabled!==false||dialect==='claude-code'&&config.disableAllHooks!==true)throw new Error('BAD_POLICY');
  const emit=v=>console.log(JSON.stringify(v)),session_id='fixture-session';
  if(dialect==='claude-code'){
    if(args[args.indexOf('--tools')+1]!==''||args[args.indexOf('--disallowedTools')+1]!=='*'||!args.includes('--strict-mcp-config')||args[args.indexOf('--mcp-config')+1]!=='{"mcpServers":{}}')throw new Error('MUST_DENY_BUILTIN_AND_MCP_TOOLS');
    emit({type:'system',subtype:'init',session_id});emit({type:'stream_event',session_id,event:{type:'content_block_delta',delta:{type:'text_delta',text:'FIXTURE_OUTPUT'}}});
    if(mode!=='hang')emit({type:'result',session_id,subtype:'success',is_error:false});
  }else{
    emit({type:'init',session_id,model:'fixture'});emit({type:'message',role:'assistant',content:'FIXTURE_OUTPUT',delta:true});
    if(mode!=='hang')emit({type:'result',status:'success'});
  }
  if(mode==='hang')setInterval(()=>{},1000);
}
