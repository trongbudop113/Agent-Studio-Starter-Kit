import {completionFixture} from './workflow-completion-helpers.ts';
import {temporary} from './helpers.ts';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {StudioRulesService} from '@agent-studio/studio/rules-service';
export async function rulesFixture(){const f=await completionFixture(),projectId=f.run.projectId;
 const base={id:'project-note',version:1,scope:{type:'project' as const,id:projectId},kind:'instruction' as const,key:'project-note',value:'Literal <b>project note</b>',mandatory:false,approvalRef:'SYNTHETIC_PRIVATE_APPROVAL_REF'};
 const v1=f.journal.rules.publish(base,0);f.journal.rules.publish({id:'worker-note',version:1,scope:{type:'role',id:f.roles.analyst},kind:'instruction',key:'worker-note',value:'Worker-only note',mandatory:false,approvalRef:'fixture'},0);f.journal.rules.publish({id:'owner-note',version:1,scope:{type:'role',id:f.roles.developer},kind:'instruction',key:'owner-note',value:'Owner-only note',mandatory:false,approvalRef:'fixture'},0);
 const completed=await f.work(f.advance(f.run,{type:'next'}),f.agents.analyst),v2=f.journal.rules.publish({...base,version:2,value:'Updated project note'},1),root=temporary('rules-ui-root-'),path=join(root,'project');mkdirSync(path,{mode:0o700});const host=new StudioProjectHost(f.journal,[root]);host.register(projectId,{name:'Rules UI fixture',path,worktrees:[]});const service=new StudioRulesService(f.journal,projectId,host);
 return {...f,current:completed.run,step:completed.step,base,v1,v2,root,path,host,service};
}
