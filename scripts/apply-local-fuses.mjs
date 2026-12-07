// Explicit local test operation; caller must obtain owner approval for adhoc signing.
import {flipFuses,FuseVersion,FuseV1Options} from '@electron/fuses';
import {readFileSync} from 'node:fs';
const [app,plan]=process.argv.slice(2),desired=JSON.parse(readFileSync(plan));
const config={version:FuseVersion.V1,strictlyRequireAllFuses:true,resetAdHocDarwinSignature:true};
for(const [name,value] of Object.entries(desired)){if(typeof value!=='boolean'||typeof FuseV1Options[name]!=='number')throw Error('LOCAL_FUSE_PLAN_INVALID');config[FuseV1Options[name]]=value;}
await flipFuses(app,config);console.log(JSON.stringify({status:'PASS',signing:'LOCAL_ADHOC_ONLY',developerID:false,notarized:false}));
