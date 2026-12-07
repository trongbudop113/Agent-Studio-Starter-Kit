import {join} from 'node:path';
import {journal,fence,effect,saveCheckpoint,restoreCheckpoint,validateReadback,FakeProvider,run,hash} from './harness.mjs';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const [mode,dir]=process.argv.slice(2);
const seed=JSON.parse(readFileSync(join(dir,'seed.json'),'utf8'));
const db=journal(join(dir,'state.sqlite'));
const epoch=fence(db,seed.taskId);
if(mode==='start') {
  effect(db,seed.taskId,epoch,'step-1','done');
  saveCheckpoint(join(dir,'checkpoint'),{...seed,executionId:'fake-execution-before',lastEventSequence:3,
    completedSteps:['step-1'],pendingActions:['step-2']},seed.artifacts);
  // Crash window: side effect committed after checkpoint, before its completed-step record.
  effect(db,seed.taskId,epoch,'step-2','done');
  process.stdout.write('READY_TO_KILL\n');
  setInterval(()=>{},1000);
} else if(mode==='restore') {
  const m=restoreCheckpoint(join(dir,'checkpoint'),seed);
  const git=(args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8'});
  if(git(['rev-parse','HEAD']).trim()!==m.gitHead || hash(git(['diff','HEAD','--','sample.txt']))!==m.artifactHashes['worktree.diff']) throw Error('GIT_MISMATCH');
  const provider=new FakeProvider();
  validateReadback(m,await provider.readback(seed.readbackFixture));
  const result=await run(provider,{executionId:'fake-execution-after',accountId:'fake-account-b'});
  if(result.status!=='completed') throw Error('RESTORE_PROVIDER_FAILED');
  const duplicated=effect(db,seed.taskId,epoch,'step-2','done');
  process.stdout.write(JSON.stringify({agentId:m.agentId,taskId:m.taskId,epoch,inserted:duplicated,
    effects:db.prepare('SELECT key,value FROM effects ORDER BY key').all(),provider:result.status})+'\n');
  db.close();
} else { throw Error('UNKNOWN_MODE'); }
