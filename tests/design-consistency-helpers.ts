import {designHash,designTextHash,createDesignConsistencyGate} from '@agent-studio/studio/design-consistency';
import type {DesignInventory,DesignContract,DesignCell,DesignVerifierOptions} from '@agent-studio/studio/design-consistency';
export function designFixture(){
 const mapping=JSON.stringify({masterId:'input',version:1,implementation:'ui/input.tsx',design:'ui/input.md',tokens:'ui/tokens.css'});
 let scan:DesignInventory={schemaVersion:1,projectId:'project',generation:1,scanner:'synthetic-static-v1',unsupported:[],files:[
  {path:'ui/input.tsx',sha256:designTextHash('shared input'),imports:[],content:null},
  {path:'ui/wrapper.tsx',sha256:designTextHash('nested wrapper'),imports:['ui/input.tsx'],content:null},
  {path:'ui/a-view.tsx',sha256:designTextHash('screen A'),imports:['ui/input.tsx'],content:null},
  {path:'ui/b-view.tsx',sha256:designTextHash('screen B'),imports:['ui/wrapper.tsx'],content:null},
  {path:'ui/input.md',sha256:designTextHash('approved design'),imports:[],content:null},
  {path:'ui/tokens.css',sha256:designTextHash('approved tokens'),imports:[],content:null},
  {path:'ui/input.master.json',sha256:designTextHash(mapping),imports:[],content:mapping}
 ],screens:[{id:'a',appId:'app',path:'ui/a-view.tsx'},{id:'b',appId:'app',path:'ui/b-view.tsx'}]};
 const c:DesignContract={runId:null,executionId:null,id:'consistency',version:1,projectId:'project',inventoryHash:designHash(scan),requirementsHash:designTextHash('approved requirements'),baseline:{path:'ui/tokens.css',sha256:designTextHash('approved tokens')},masters:[{id:'input',version:1,implementation:'ui/input.tsx',sha256:designTextHash('shared input'),mapping:'ui/input.master.json',design:'ui/input.md',designHash:designTextHash('approved design'),tokens:'ui/tokens.css',tokensHash:designTextHash('approved tokens'),variants:['standard'],states:['default','focus'],criteria:['AC01']}],screens:[{id:'a',masters:['input']},{id:'b',masters:['input']}],targets:[{id:'desktop-dark-vi',viewport:'desktop',theme:'dark',locale:'vi'}],apps:[{id:'app',baselineHash:designTextHash('approved tokens'),pins:[{masterId:'input',version:1,sha256:designTextHash('shared input')}],migration:null}],exceptions:[]};
 const rows:DesignCell[]=[];for(const screenId of ['a','b'])for(const state of ['default','focus'])rows.push({screenId,masterId:'input',variant:'standard',state,targetId:'desktop-dark-vi',criterionId:'AC01',status:'PASS',evidence:[{ref:'test-'+screenId+'-'+state,sha256:designTextHash('actual test evidence'),kind:'test'},{ref:'visual-'+screenId+'-'+state,sha256:designTextHash('actual visual evidence'),kind:'visual'}]});
 const evidence=new Map(rows.flatMap(r=>r.evidence.map(e=>[e.ref,e.sha256] as const)));
 const options:DesignVerifierOptions={scan:()=>scan,authorize:()=>({approvalRef:'approved-contract'}),verifyEvidence:({cell})=>cell.evidence.every(e=>evidence.get(e.ref)===e.sha256)?{status:cell.status,verifierRef:'independent-fixture-verifier'}:null};
 const gate=createDesignConsistencyGate(options);
 return {c,rows,options,gate,evidence,get scan(){return scan;},set scan(v:DesignInventory){scan=v;}};
}
