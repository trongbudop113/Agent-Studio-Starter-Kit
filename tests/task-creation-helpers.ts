import {randomUUID} from 'node:crypto';
import {projectFixture} from './projects-helpers.ts';
import type {TaskCreateRequest} from '@agent-studio/database/task-definition';
export async function taskCreationFixture(){const f=await projectFixture();f.host.register(f.run.projectId,f.registration);const request:TaskCreateRequest={requestId:randomUUID(),title:'Task tổng hợp',requirements:'  Yêu cầu nguyên văn\r\nDòng hai.  ',acceptanceCriteria:['Giữ đúng nội dung.','Có bằng chứng QA.'],agentId:f.agent.id,workflowId:f.version.id,version:f.version.version,workflowHash:f.version.hash};return {...f,request};}
