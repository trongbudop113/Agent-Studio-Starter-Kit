// Synthetic process requests one action; host dispatcher is the permission boundary.
let text='';for await(const chunk of process.stdin)text+=chunk;const {executionId,envelope}=JSON.parse(text);
const mapped=JSON.parse(envelope.content);if(mapped.effectiveHash!==envelope.effectiveHash||mapped.instructions[0].key!=='language')throw Error('BAD_RULE_MAPPING');
console.log(JSON.stringify({type:'action',action:{executionId,actionId:'write-once',kind:'write',path:'result.txt',text:'FIXTURE_HOST_OUTPUT'}}));
console.log(JSON.stringify({type:'complete'}));
