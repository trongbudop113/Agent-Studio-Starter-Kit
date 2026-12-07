import {completionFixture} from './workflow-completion-helpers.ts';
import {StudioReadService} from '@agent-studio/studio';
import type {StudioTaskEvidence} from '@agent-studio/studio';
export async function evidenceFixture(){const f=await completionFixture(),run=f.advance(f.run,{type:'next'}),worked=await f.work(run,f.agents.analyst);return {...f,evidenceRun:worked.run,evidenceStep:worked.step};}
export function evidenceView(service:StudioReadService,runId:string):StudioTaskEvidence{const response=service.handle({requestId:'evidence',kind:'task-evidence',runId});if(!response.ok||response.kind!=='task-evidence')throw Error('EXPECTED_EVIDENCE:'+JSON.stringify(response));return response.data;}
