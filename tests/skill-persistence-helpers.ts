import {randomUUID} from 'node:crypto';
import {SQLiteExecutionJournal} from '@agent-studio/database';import type {SkillAuthority} from '@agent-studio/database';
import {AccountManager} from '@agent-studio/account-manager';import {WorkflowCoordinator} from '@agent-studio/runtime';
import {createSkillVersion,createSkillCatalog} from '@agent-studio/agent-core/skills';
import {handoffFixture,workflowControls} from './workflow-handoff-helpers.ts';import type {FakeOptions} from '@agent-studio/provider-fake';
import type {WorkflowRun} from '@agent-studio/database';
export async function skillFixture(options:FakeOptions={},authorize:SkillAuthority=()=>({approvalRef:'synthetic-skill-owner'})){
 const old=await handoffFixture(options);await old.manager.shutdown();old.journal.close();
 const journal=new SQLiteExecutionJournal(old.directory,{skills:{authorize},requireBindings:true}),manager=new AccountManager(journal,old.providers),coordinator=new WorkflowCoordinator(journal,manager);
 const versions=Object.entries(old.roles).map(([name,id])=>createSkillVersion({id:'skill-'+name,version:1,name,kind:'instruction',sourceRef:'synthetic-reviewed-playbook',roleIds:[id],text:'Skill '+name+': literal <b>instruction</b>; merge remains denied.'}));
 const catalog=journal.skills!.publishCatalog('team-skills',0,createSkillCatalog(versions));
 const profiles=Object.fromEntries(versions.map(skill=>{const roleId=skill.roleIds[0]!,profile=journal.skills!.publishProfile({id:catalog.id,version:catalog.version,hash:catalog.hash},{roleId,version:1,purpose:'Role specific '+skill.name,skills:[{skillId:skill.id,version:skill.version,hash:skill.hash}]},0);return [skill.name,profile];}));
 const enroll=()=>journal.skills!.enrollRun(old.run.runId,Object.values(profiles).map(p=>({roleId:p.profile.roleId,profileVersion:p.profile.version,profileHash:p.hash,skillIds:p.profile.skills.map(s=>s.skillId)})));
 const plan=(run:WorkflowRun,agentId=old.agents.analyst)=>journal.workflows.planStep(run.runId,run.revision,{executionId:randomUUID(),agentId,request:'Synthetic skill task',controls:workflowControls,policy:{trust:'trusted-fixture',externalSandboxVerified:false}});
 return {...old,journal,registry:journal.registry,manager,coordinator,catalog,profiles,versions,enroll,plan};
}
