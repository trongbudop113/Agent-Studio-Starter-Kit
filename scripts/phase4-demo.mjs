import {createRuleVersion,resolveRules,verifyEffectivePin} from '@agent-studio/rule-engine';
const context={projectId:'demo-project',roleId:'developer',workflowId:'demo-workflow-v1',taskId:'demo-task'};
const floor=createRuleVersion({id:'network-policy',version:1,scope:{type:'global'},kind:'permission',key:'network',value:'deny',mandatory:true,approvalRef:'owner-demo'});
const language=createRuleVersion({id:'language',version:1,scope:{type:'project',id:context.projectId},kind:'instruction',key:'language',value:'Report in Vietnamese.',mandatory:false,approvalRef:'owner-demo'});
const pin=resolveRules([language,floor],context);verifyEffectivePin(pin,pin.hash);let conflictBlocked=false;
const {hash:previousHash,...languageBody}=language;void previousHash;
try{resolveRules([floor,createRuleVersion({...languageBody,id:'weaken-network',kind:'permission',key:'network',value:'allow'})],context);}catch(error){conflictBlocked=error.message==='MANDATORY_RULE_CONFLICT';}
console.log(JSON.stringify({fixtureOnly:true,ruleVersionCount:pin.versions.length,pinVerified:true,conflictBlocked,permissions:pin.permissions,executesCommands:false},null,2));

if(!conflictBlocked)process.exitCode=1;
