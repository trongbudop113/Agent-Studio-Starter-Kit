import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {auditConsumerMatrix,consumerSourcePaths} from '../../../../scripts/consumer-matrix-evidence.mjs';
const out=resolve(process.argv[2]),result=JSON.parse(readFileSync(join(out,'summary.json'),'utf8'));
const sourceHashes=Object.fromEntries(consumerSourcePaths.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]));
const report=auditConsumerMatrix(result,p=>readFileSync(join(out,p)),sourceHashes);
writeFileSync(join(out,'verification.json'),JSON.stringify({...report,reviewer:'/root/phase92d_qa',sourceHashes},null,2)+'\n');
console.log(JSON.stringify(report));
