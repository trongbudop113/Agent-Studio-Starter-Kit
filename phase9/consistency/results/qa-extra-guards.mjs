import assert from 'node:assert/strict';
import {designFixture} from '../../../tests/design-consistency-helpers.ts';
import {designHash,designTextHash} from '@agent-studio/studio/design-consistency';
const results=[];
{
 const f=designFixture(),scan=structuredClone(f.scan);scan.screens=scan.screens.filter(s=>s.id!=='b');f.scan=scan;
 const c={...f.c,inventoryHash:designHash(scan),screens:f.c.screens.filter(s=>s.id!=='b')};
 const rows=f.rows.filter(r=>r.screenId!=='b');
 assert.throws(()=>f.gate.verify(c,rows),/SCREEN_INVENTORY/);
 results.push({id:'QAM-DC01',scenario:'scanner omitted existing orphan/nested view and caller also omitted contract/matrix',status:'PASS',expected:'DESIGN_SCREEN_INVENTORY'});
}
{
 const f=designFixture(),scan=structuredClone(f.scan);scan.files.push({path:'ui/unmapped.tsx',sha256:designTextHash('shared but unmapped implementation'),imports:[],content:null});
 for(const p of ['ui/a-view.tsx','ui/b-view.tsx'])scan.files.find(f=>f.path===p).imports.push('ui/unmapped.tsx');
 f.scan=scan;const c={...f.c,inventoryHash:designHash(scan)};
 assert.throws(()=>f.gate.verify(c,f.rows),/UNMAPPED_SHARED_COMPONENT/);
 results.push({id:'QAM-DC02',scenario:'second JSX shared source reaches two screens but has no master mapping',status:'PASS',expected:'DESIGN_UNMAPPED_SHARED_COMPONENT'});
}
console.log(JSON.stringify({status:'PASS',recordedAt:new Date().toISOString(),reviewer:'/root/phase92c_qa',results,release:'BLOCKED',native:false,merge:false},null,2));
