import {projectFixture} from './projects-helpers.ts';
import {StudioAccountsService} from '@agent-studio/studio/accounts-service';
export async function accountsFixture(){const f=await projectFixture();f.host.register(f.run.projectId,f.registration);return {...f,accounts:new StudioAccountsService(f.journal,f.run.projectId,f.host)};}
