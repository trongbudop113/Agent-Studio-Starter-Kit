import {readFileSync,realpathSync,statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {gitReviewFixture} from './git-review-helpers.ts';
import {GitDescriptorReview} from '@agent-studio/studio/git-reader';
export const readerBinary=()=>realpathSync('packages/studio/dist/native/git-object-reader');
export const readerHash=()=>JSON.parse(readFileSync(readerBinary()+'.manifest.json','utf8')).binarySha256 as string;
export async function descriptorFixture(){const f=await gitReviewFixture(),project=f.journal.projects.get(f.current.projectId)!,binding={projectId:f.current.projectId,runId:f.current.runId,proposalHash:f.current.approval!.proposalHash,commitHash:f.targetCommit};const reader=new GitDescriptorReview(f.projectHost,{projectId:f.current.projectId,baseCommit:f.baseCommit,helperPath:readerBinary(),helperSha256:readerHash()});const args=(id=f.targetCommit)=>[project.approvedRoot.path,project.approvedRoot.device,project.approvedRoot.inode,project.directory.path,project.directory.device,project.directory.inode,id];const read=(id=f.targetCommit)=>spawnSync(readerBinary(),args(id),{env:{PATH:'/usr/bin:/bin'},encoding:null,timeout:1000,maxBuffer:262144});return {...f,project,binding,descriptorReader:reader,args,read};}
