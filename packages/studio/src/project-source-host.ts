import {types} from 'node:util';
/** Registered-root authority adapter. Content reader must supply approved immutable/redacted snapshots. */
import type {SourceBundleAuthority} from '@agent-studio/database';import {taskHash,taskId,taskNumber,taskRecord} from '@agent-studio/agent-core/task-skills';import type {StudioProjectHost} from './projects.js';
export function projectSourceAuthority(host:StudioProjectHost,consent:(plan:Parameters<SourceBundleAuthority>[0])=>Readonly<{approvalRef:string;revision:number}>|null):SourceBundleAuthority{
 return plan=>{host.authorize(plan.ownerProjectId);host.authorize(plan.activeProjectId);const project=host.authorize(plan.sourceProjectId),approved=consent(plan);if(types.isPromise(approved)){void approved.catch(()=>{});throw Error('SOURCE_ASYNC_CALLBACK');}taskRecord(approved,['approvalRef','revision']);taskId(approved.approvalRef);taskNumber(approved.revision,1,1000000);if(taskHash(host.authorize(plan.sourceProjectId))!==taskHash(project))throw Error('SOURCE_GRANT_CHANGED');return {approvalRef:approved.approvalRef,grantHash:taskHash({project,consentRevision:approved.revision}),directory:project.directory,readOnly:plan.readOnly};};
}
