import {spawnSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {temporary} from './helpers.ts';
import {workflowFixture} from './workflow-persistence-helpers.ts';
import {StudioProjectHost} from '@agent-studio/studio/projects';
import {GitSnapshotReview} from '@agent-studio/studio/git';
/** Real Git format fixture, empty HOME/env/config and a disposable repository only. */
export function realGitSnapshot(contents:{before?:string;after?:string}={}){
 const root=temporary('agent-studio-git-root-'),home=temporary('agent-studio-git-home-'),path=join(root,'project');mkdirSync(path,{mode:0o700});const empty=join(home,'empty');mkdirSync(empty,{mode:0o700});
 const env={...(process.env.DEVELOPER_DIR==='/Library/Developer/CommandLineTools'?{DEVELOPER_DIR:process.env.DEVELOPER_DIR}:{}),PATH:'/usr/bin:/bin',HOME:home,XDG_CONFIG_HOME:home,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_AUTHOR_NAME:'Synthetic fixture',GIT_AUTHOR_EMAIL:'fixture@example.invalid',GIT_COMMITTER_NAME:'Synthetic fixture',GIT_COMMITTER_EMAIL:'fixture@example.invalid',GIT_AUTHOR_DATE:'2026-11-29T00:00:00Z',GIT_COMMITTER_DATE:'2026-11-29T00:00:00Z',GIT_TERMINAL_PROMPT:'0'};
 const git=(args:string[],input?:string)=>{const r=spawnSync('/usr/bin/git',['-c','core.hooksPath='+empty,'-c','core.fsmonitor=false',...args],{cwd:path,env,encoding:'utf8',input,timeout:10000,maxBuffer:1048576});if(r.status!==0)throw Error('SYNTHETIC_GIT_FAILED '+r.stderr);return r.stdout.trim();};
 const version=git(['--version']);git(['init','--quiet','--template='+empty]);const blobA=git(['hash-object','-w','--stdin'],contents.before??'synthetic before\n'),blobB=git(['hash-object','-w','--stdin'],contents.after??'synthetic after\n');
 const baseTree=git(['mktree'],`100644 blob ${blobA}\tdelete.txt\n100644 blob ${blobA}\tmain.ts\n`),targetTree=git(['mktree'],`100644 blob ${blobB}\tadded.ts\n100755 blob ${blobB}\tmain.ts\n`),baseCommit=git(['commit-tree',baseTree], 'Synthetic base\n'),targetCommit=git(['commit-tree',targetTree,'-p',baseCommit],'Synthetic target\n');
 const objects=new Map([baseTree,targetTree,baseCommit,targetCommit].map(id=>[id,readFileSync(join(path,'.git','objects',id.slice(0,2),id.slice(2)))]));
 return {root,path,home,git,version,baseTree,targetTree,baseCommit,targetCommit,blobA,blobB,objects};
}
export async function gitReviewFixture(contents:{before?:string;after?:string}={}){const f=await workflowFixture(),snapshot=realGitSnapshot(contents);let run=f.development();run=f.advance(f.advance(run,{type:'completed'}),{type:'completed'});run=f.advance(run,{type:'propose-approval',artifactHash:'f'.repeat(64),commitHash:snapshot.targetCommit});const projectHost=new StudioProjectHost(f.journal,[snapshot.root]);projectHost.register(run.projectId,{name:'Git snapshot fixture',path:snapshot.path,worktrees:[]});const reader=new GitSnapshotReview({projectId:run.projectId,runId:run.runId,baseCommit:snapshot.baseCommit},snapshot.objects);return {...f,...snapshot,current:run,projectHost,reader};}
