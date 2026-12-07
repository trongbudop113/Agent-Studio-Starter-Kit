import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {temporary} from './helpers.ts';
import {workflowFixture} from './workflow-persistence-helpers.ts';
import {StudioProjectHost} from '@agent-studio/studio/projects';
export async function projectFixture(){const f=await workflowFixture(),root=temporary('agent-studio-project-root-'),path=join(root,'project'),tree=join(path,'worktrees','task-a');mkdirSync(tree,{recursive:true,mode:0o700});const host=new StudioProjectHost(f.journal,[root]),registration={name:'Synthetic project',path,worktrees:[{id:'tree-a',name:'Task A',path:tree}]};return {...f,root,path,tree,host,registration};}
