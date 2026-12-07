import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {DurableCheckpointStore} from './durable-checkpoint.mjs';
const [root,stage]=process.argv.slice(2);
const input=JSON.parse(readFileSync(join(root,'input.json'),'utf8'));
const store=new DurableCheckpointStore(join(root,'store'),{fault:point=>{
  if(point===stage){process.stdout.write('FAULT_READY\n');process.kill(process.pid,'SIGSTOP');}
}});
try {
  store.save(input.manifest,input.artifacts,input.epoch);
  process.stdout.write('SAVED\n');
} finally {store.close();}
