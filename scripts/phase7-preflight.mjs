// Read-only release readiness inventory. Exit 2 means release remains blocked.
import {readFileSync,writeFileSync,mkdirSync,realpathSync,lstatSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const phase6Path='phase6/completion/results/checkpoint.json',baseline=json(phase6Path),phase6Sha=sha(phase6Path);
if(baseline.status!=='COMPLETE'||phase6Sha!=='afb8bba4596fd140b325a542cbb218c012c71f48b8b71c2b03e0d174275c66f0')throw Error('PHASE6_CLOSURE_REQUIRED');
let verifiedArtifacts=0;for(const [p,h] of Object.entries(baseline.artifactHashes)){if(sha(p)!==h)throw Error('PHASE6_EVIDENCE_CHANGED');verifiedArtifacts++;}
let verifiedRuntimeSources=0;for(const [p,h] of Object.entries(baseline.sourceHashes)){if(/^(apps|packages|scripts|tests)\//.test(p)){if(sha(p)!==h)throw Error('RUNTIME_SOURCE_CHANGED_REQUALIFY');verifiedRuntimeSources++;}}
const requirementChanges=[];for(const [p,h] of Object.entries(baseline.requirementsHashes)){if(sha(p)!==h){const text=read(p),cut=text.indexOf('\n## ADR-018');if(p!=='DECISIONS.md'||cut<0||createHash('sha256').update(text.slice(0,cut)).digest('hex')!==h||!text.includes(phase6Sha))throw Error('UNAUTHORIZED_REQUIREMENT_DRIFT');requirementChanges.push({path:p,before:h,after:sha(p),authorization:'Owner conditional Phase7 instruction recorded in ADR018'});}}
const windowSource=read('apps/desktop/window.mjs'),policy=read('apps/desktop/policy.mjs'),main=read('apps/desktop/main.mjs'),preload=read('apps/desktop/preload.mjs');
const sourceDeclarations={
 sandbox:/sandbox:true/.test(windowSource)&&/app.enableSandbox\(\)/.test(main),
 contextIsolation:/contextIsolation:true/.test(windowSource),
 nodeIntegrationDisabled:/nodeIntegration:false/.test(windowSource),
 webSecurity:/webSecurity:true/.test(windowSource),
 noInsecureContent:/allowRunningInsecureContent:false/.test(windowSource),
 fixedLocalProtocol:policy.includes("studio-app://ui/index.html"),
 denyRendererNetwork:policy.includes("connect-src 'none'")&&policy.includes('onBeforeRequest'),
 denyPermissions:policy.includes('callback(false)')&&policy.includes('setPermissionCheckHandler(()=>false)'),
 frozenNarrowPreload:preload.includes('Object.freeze(')&&preload.includes('contextBridge.exposeInMainWorld'),
 productionAuthorityNotWired:!['registryHost:','ruleHost:','workflowHost:','reviewHost:','operatorHost:'].some(s=>main.includes(s))
};if(!Object.values(sourceDeclarations).every(Boolean))throw Error('SOURCE_DECLARATION_CHECK_FAILED');
const protectedProfiles=[
 'phase6/completion/results/developer-runtime-label-final/private-profile/Preferences',
 'phase6/rule-lifecycle-ui/results/developer-runtime-initial/private-profile/Local Storage/leveldb/LOG',
 'phase6/accounts-ui/results/example/empty-state/execution.sqlite',
 'phase7/security/results/example/private-profile/Preferences',
 'phase7/results/example/empty-state/execution.sqlite'
],reviewableArtifacts=['phase6/completion/results/checkpoint.json','phase6/completion/QA-REPORT.md','phase7/PLAN.md','phase7/results/gitignore-before-fix.json'];
function ignored(path){const r=spawnSync('git',['check-ignore','--no-index','--stdin'],{input:path+'\n',encoding:'utf8',timeout:2000,maxBuffer:8192});if(r.error||r.signal||![0,1].includes(r.status))throw Error('GITIGNORE_PROBE_FAILED');return r.status===0;}
if(!protectedProfiles.every(ignored)||reviewableArtifacts.some(ignored))throw Error('PROFILE_IGNORE_BOUNDARY_FAILED');
const inheritedEvidence={tests:baseline.verification.checks.independent.pass,electronChecks:Object.entries(baseline.verification.checks).filter(([k,v])=>k.startsWith('independent')&&v.electron).reduce((n,[,v])=>n+v.checks,0)};
if(inheritedEvidence.tests!==784||inheritedEvidence.electronChecks!==148)throw Error('CLOSING_EVIDENCE_INCOMPLETE');
const releaseGates=[
 {id:'native-worker-credential-isolation',status:'BLOCKED',reason:'Native/untrusted workloads remain disabled; actual OS/profile boundary not qualified for enablement.'},
 {id:'provider-policy-account-tests',status:'BLOCKED',reason:'Real provider policy/auth/identity/account qualification remains separately gated; Claude account test deferred.'},
 {id:'trusted-owner-supervisor',status:'BLOCKED',reason:'Production authority not wired; fixture authorization is not actual owner or supervisor evidence.'},
 {id:'dependency-advisory-provenance-review',status:'OPEN',reason:'Installed pinned copies/hash reproduction exist; current advisory/support/provenance review not completed.'},
 {id:'application-package-sign-notarize',status:'OPEN',reason:'Renderer/preload bundle exists; no qualified Agent Studio installer, signed/notarized artifact or update/rollback E2E.'},
 {id:'owner-release-approval',status:'NOT_REQUESTED',reason:'Phase7 authorization does not approve distribution, deploy or merge.'}
];
const result={schemaVersion:1,phase:7,recordedAt:new Date().toISOString(),timezone:'Asia/Ho_Chi_Minh',auditStatus:'PASS',auditScope:'Static declarations and previous closing-evidence integrity; not a new native/OS/release qualification',phase6Checkpoint:phase6Path,phase6CheckpointSha256:phase6Sha,verifiedArtifacts,verifiedRuntimeSources,requirementChanges,sourceDeclarations,gitignore:{protectedProfiles,reviewableArtifacts,passed:true,profileContentsRead:false},inheritedEvidence,installed:{node:process.version,platform:process.platform,arch:process.arch,electron:json('node_modules/electron/package.json').version},releaseGates,releaseReady:false,releaseStatus:'BLOCKED',expectedExitCode:2,nativeEnabled:false,mergeEnabled:false,references:[{title:'Electron Security',url:'https://www.electronjs.org/docs/latest/tutorial/security',reviewedOn:'2026-12-04'},{title:'Electron Code Signing',url:'https://www.electronjs.org/docs/latest/tutorial/code-signing',reviewedOn:'2026-12-04'}]};
const output=resolve(process.argv[2]??'phase7/results/preflight-'+Date.now()+'.json'),allowed=resolve('phase7/results')+sep;
if(!output.startsWith(allowed)||!output.endsWith('.json'))throw Error('AUDIT_OUTPUT_SCOPE');
mkdirSync(dirname(output),{recursive:true,mode:0o700});if(realpathSync(dirname(output))!==dirname(output))throw Error('AUDIT_OUTPUT_ALIAS');
writeFileSync(output,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});if(!lstatSync(output).isFile())throw Error('AUDIT_OUTPUT_INVALID');
console.log(JSON.stringify({auditStatus:result.auditStatus,releaseStatus:result.releaseStatus,phase6Tests:inheritedEvidence.tests,phase6ElectronChecks:inheritedEvidence.electronChecks,sourceDeclarations:Object.keys(sourceDeclarations).length,protectedProfiles:protectedProfiles.length,output}));process.exitCode=2;
