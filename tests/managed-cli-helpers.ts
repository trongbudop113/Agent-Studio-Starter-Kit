import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {ManagedCliHost} from '@agent-studio/provider-headless';
import type {Dialect,ManagedCliOptions} from '@agent-studio/provider-headless';
import {temporary} from './helpers.ts';
const q=(s:string)=>"'"+s.replaceAll("'","'\\''")+"'";
export function managedFixture(dialect:Dialect='claude-code'){
  const root=temporary('agent-studio-managed-cli-'),executable=join(root,'synthetic-cli'),homeDirectory=join(root,'home'),workspaceDirectory=join(root,'workspace');
  mkdirSync(homeDirectory,{mode:0o700});mkdirSync(workspaceDirectory,{mode:0o700});
  writeFileSync(executable,'#!/bin/sh\nexec '+q(process.execPath)+' '+q(fileURLToPath(new URL('./fixtures/managed-cli.mjs',import.meta.url)))+' '+q(dialect)+' "$@"\n',{mode:0o700});
  const options:ManagedCliOptions={dialect,executable,sha256:createHash('sha256').update(readFileSync(executable)).digest('hex'),expectedVersion:'fixture 1.0',policyRef:'fixture-policy',profiles:[{id:'fixture-managed',homeDirectory,workspaceDirectory}]};
  return {root,executable,homeDirectory,workspaceDirectory,options,reference:{id:'fixture-managed',providerId:dialect},create:()=>ManagedCliHost.create(options)};
}
