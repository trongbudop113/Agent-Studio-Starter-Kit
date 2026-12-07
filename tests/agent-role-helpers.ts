import {randomUUID} from 'node:crypto';
import {projectFixture} from './projects-helpers.ts';
import {StudioRegistryService} from '@agent-studio/studio/registry-service';
import type {RegistryMutation} from '@agent-studio/studio/registry-ui';
export const roleRequest=(name='New role'):RegistryMutation=>({requestId:randomUUID(),entity:'role',action:'create',id:null,revision:0,name,roleId:null,roleRevision:null});
export async function agentRoleFixture(){const f=await projectFixture();f.host.register(f.run.projectId,f.registration);return {...f,service:(authorize:(p:unknown)=>boolean=()=>true)=>new StudioRegistryService(f.journal,f.run.projectId,f.host,{authorize})};}
