import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {temporary} from './helpers.ts';
import {completionFixture} from './workflow-completion-helpers.ts';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {StudioReviewService} from '@agent-studio/studio/review-service';
import type {StudioReviewRequest} from '@agent-studio/studio/review-control';
export async function reviewFixture(){
 const f=await completionFixture(),work=await f.work(f.advance(f.run,{type:'next'}),f.agents.analyst),current=f.advance(work.run,{type:'propose-approval',artifactHash:'a'.repeat(64)}),root=temporary('review-root-'),path=join(root,'project');mkdirSync(path,{mode:0o700});const host=new StudioProjectHost(f.journal,[root]);host.register(current.projectId,{name:'Review fixture',path,worktrees:[]});
 const request:StudioReviewRequest={requestId:randomUUID(),runId:current.runId,revision:current.revision,proposalHash:current.approval!.proposalHash,artifactHash:current.approval!.artifactHash,decision:'approved'};
 return {...f,current,root,path,host,request,review:(authorize:(p:unknown)=>boolean=()=>true)=>new StudioReviewService(f.journal,current.projectId,host,{authorize})};
}
