import {readFileSync,writeFileSync} from 'node:fs';
import {stableDesignScan} from '../../../scripts/design-inventory.mjs';
import {designHash} from '@agent-studio/studio/design-consistency';
const config=JSON.parse(readFileSync('phase9/consistency/app-scan.json','utf8'));
const scan=stableDesignScan({...config,root:process.cwd()});
if(scan.unsupported.length)throw Error('ACTUAL_INVENTORY_UNSUPPORTED');
const files=new Map(scan.files.map(f=>[f.path,f]));
function reaches(from,to,seen=new Set()){
 if(from===to)return true;if(seen.has(from))return false;seen.add(from);
 return files.get(from).imports.some(p=>reaches(p,to,seen));
}
const masters=scan.files.filter(f=>f.path.endsWith('.master.json')).map(f=>{
 const m=JSON.parse(f.content);
 const consumers=scan.screens.filter(s=>reaches(s.path,m.implementation));
 const modules=scan.files.filter(f=>f.path!==m.implementation&&reaches(f.path,m.implementation)).map(f=>f.path);
 for(const ref of [m.implementation,m.design,m.tokens])if(!files.has(ref))throw Error('ACTUAL_MAPPING_MISSING_SOURCE');
 return {...m,mapping:f.path,implementationHash:files.get(m.implementation).sha256,designHash:files.get(m.design).sha256,tokensHash:files.get(m.tokens).sha256,consumers,modules};
});
writeFileSync('phase9/consistency/results/app-inventory.json',JSON.stringify(scan,null,2)+'\n');
writeFileSync('phase9/consistency/results/app-impact-audit.json',JSON.stringify({status:'STATIC_MAPPING_PASS',inventoryHash:designHash(scan),screenConvention:'all *-view.jsx/tsx except registered master implementation',screenCount:scan.screens.length,sourceFiles:scan.files.length,masters,visualInteractionAccessibilityAllStates:'NOT_RUN',approvedRuntimeConsistencyContract:'NOT_ENROLLED',scope:'Static mapping/import graph audit only; no new design baseline approval or all-state UI consistency certification',release:'BLOCKED',native:false,merge:false},null,2)+'\n');
console.log(JSON.stringify({files:scan.files.length,screens:scan.screens.length,masters:masters.map(m=>({id:m.masterId,consumers:m.consumers.map(s=>s.path)})),matrix:'NOT_RUN'}));
