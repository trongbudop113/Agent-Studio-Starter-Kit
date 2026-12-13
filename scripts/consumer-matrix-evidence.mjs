import {createHash} from 'node:crypto';
export const consumerTargets=[{id:'desktop-light-vi',width:1280,height:900,locale:'vi',theme:'light'},{id:'desktop-light-en',width:1280,height:900,locale:'en',theme:'light'},{id:'compact-light-vi',width:820,height:680,locale:'vi',theme:'light'},{id:'compact-light-en',width:820,height:680,locale:'en',theme:'light'}];
export const consumerSourcePaths=['apps/desktop/agent-progress-view.jsx','apps/desktop/office-view.jsx','apps/desktop/registry-view.jsx','apps/desktop/style.css','apps/desktop/i18n.mjs','apps/desktop/window.mjs','apps/desktop/preload.mjs'];
export const consumerStates=['loading','error','empty','history','pending','unknown'];
const hash=b=>createHash('sha256').update(b).digest('hex');
function deny(code){throw Error('MATRIX_'+code);}
export function auditConsumerMatrix(result,readPng,expectedSourceHashes){
 if(result?.status!=='PASS'||!Array.isArray(result.records)||result.records.length!==4)deny('TARGET_COVERAGE');
 const targetIds=new Set();let passed=0,notApplicable=0;const tokens=[];
 for(const record of result.records){const t=consumerTargets.find(t=>t.id===record.target?.id);if(!t||JSON.stringify(record.target)!==JSON.stringify(t)||targetIds.has(t.id))deny('TARGET_COVERAGE');targetIds.add(t.id);
  const s=record.summary;if(!expectedSourceHashes||Object.keys(expectedSourceHashes).sort().join('|')!==[...consumerSourcePaths].sort().join('|')||JSON.stringify(Object.entries(s?.sourceHashes??{}).sort())!==JSON.stringify(Object.entries(expectedSourceHashes).sort())||Object.values(expectedSourceHashes).some(h=>!/^([a-f0-9]{64})$/.test(h)))deny('SOURCE_PROVENANCE');if(record.exitCode!==0||s?.status!=='PASS'||JSON.stringify(s.target)!==JSON.stringify(t)||s.providerLaunches!==0||s.commits!==1||s.confirmations!==1)deny('RUN_STATUS');
  if(!Array.isArray(s.checks)||!['office-keyboard-enter-focus','registry-keyboard-enter-focus','pending-unknown-no-duplicate-effect','late-old-agent-response-fenced','office-focus-not-stolen','registry-focus-not-stolen'].every(k=>s.checks.includes(k)))deny('INTERACTION_PROOF');
  if(!Array.isArray(s.cells)||s.cells.length!==12)deny('CELL_COVERAGE');const keys=new Set();
  for(const c of s.cells){const key=c.consumer+'/'+c.state;if(!['office','registry'].includes(c.consumer)||!consumerStates.includes(c.state)||c.targetId!==t.id||keys.has(key))deny('CELL_COVERAGE');keys.add(key);
   const na=c.consumer==='registry'&&['pending','unknown'].includes(c.state);
   if(na){if(c.status!=='NOT_APPLICABLE'||c.reason!=='Existing Registry mounts showOperations=false; no operation route rendered'||c.png!==undefined||c.metrics!==undefined)deny('APPLICABILITY');notApplicable++;continue;}
   if(c.status!=='PASS'||c.png!==c.consumer+'-'+c.state+'.png'||!/^([a-f0-9]{64})$/.test(c.pngSha256))deny('CELL_EVIDENCE');
   const png=readPng(t.id+'/'+c.png);if(!(png instanceof Uint8Array)||png.length<33||Buffer.from(png).subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||hash(png)!==c.pngSha256||Buffer.from(png).readUInt32BE(16)<100||Buffer.from(png).readUInt32BE(20)<1)deny('PNG_HASH');
   const m=c.metrics;if(!m||m.lang!==t.locale||m.theme!=='light'||m.label!==(t.locale==='vi'?'Skill, level và lịch sử Agent':'Agent skills, level and history')||m.heading!==m.label||m.overflow!==false||!Array.isArray(m.childOverflow)||m.childOverflow.length||!Array.isArray(m.textOverflow)||m.textOverflow.length||!m.rect||!Number.isFinite(m.rect.width)||m.rect.width<100||m.rect.width>t.width||!Number.isFinite(m.rect.height)||m.rect.height<=0||m.rect.height>8192||!Number.isFinite(m.rect.x)||!Number.isFinite(m.rect.y))deny('GEOMETRY');
   if(Math.abs(Buffer.from(png).readUInt32BE(16)-m.rect.width)>1||Math.abs(Buffer.from(png).readUInt32BE(20)-m.rect.height)>1)deny('PNG_GEOMETRY');
   if(c.capture?.method!=='viewport-tiles'||!Array.isArray(c.capture.tiles)||!c.capture.tiles.length||c.capture.tiles.length>32)deny('CAPTURE_PROOF');
   let covered=0;for(const [i,tile] of c.capture.tiles.entries()){
    if(tile.offset!==covered||!Number.isSafeInteger(tile.height)||tile.height<1||tile.height>t.height||tile.png!==c.consumer+'-'+c.state+'-tile-'+i+'.png')deny('CAPTURE_COVERAGE');
    const raw=Buffer.from(readPng(t.id+'/'+tile.png));
    if(raw.length<33||raw.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||hash(raw)!==tile.pngSha256||Math.abs(raw.readUInt32BE(16)-m.rect.width)>1||raw.readUInt32BE(20)!==tile.height)deny('TILE_HASH');
    covered+=tile.height;
   }
   if(Math.abs(covered-m.rect.height)>1)deny('CAPTURE_COVERAGE');
   if(!Array.isArray(m.contrasts)||!m.contrasts.length||m.contrasts.some(r=>!Number.isFinite(r.ratio)||!Number.isFinite(r.fontSize)||!Number.isFinite(r.weight)||r.fontSize<=0||r.weight<100||r.ratio>21.01||r.ratio<((r.fontSize>=24||r.fontSize>=18.66&&r.weight>=700)?3:4.5)-.01))deny('CONTRAST');
   if(c.consumer==='registry'&&m.operations!==0||['loading','pending'].includes(c.state)&&m.refreshDisabled!==true)deny('CONTROLS');
   if(m.tokens?.padding!=='16px'||m.tokens?.radius!=='8px')deny('MASTER_STYLE_DRIFT');
   if(!m.tokens||!['font','color','border','radius','padding'].every(k=>typeof m.tokens[k]==='string'&&m.tokens[k]))deny('TOKENS');tokens.push(JSON.stringify(m.tokens));passed++;
  }
 }
 if(new Set(tokens).size!==1)deny('MASTER_STYLE_DRIFT');if(passed!==40||notApplicable!==8)deny('CELL_COVERAGE');return {status:'PASS',targets:4,logicalCells:48,passed,notApplicable,pngs:passed,scope:'AgentProgress master, warm light targets and source-applicable states only; not full-app or WCAG certification'};
}
