// Synthetic SDK event process. No provider CLI/auth/network or hidden context.
let raw='';for await(const b of process.stdin)raw+=b;const {executionId,input,controls,mode}=JSON.parse(raw);
let sequence=0;const emit=event=>console.log(JSON.stringify({executionId,sequence:++sequence,timestamp:new Date().toISOString(),...event}));
emit({type:'started'});
if(mode==='hang')setInterval(()=>{},1000);
else if(mode==='quota')emit({type:'error',code:'RATE_LIMIT',retryAfterSeconds:60});
else{
 const context=JSON.parse(JSON.parse(input).recoveryContext);
 if(!context.content.requirements||!context.content.decisions.length)throw Error('MISSING_PORTABLE_AUTHORITY');
 emit({type:'message',text:'PORTABLE_OK'.slice(0,controls.maxOutputTokens)});emit({type:'completed'});
}
