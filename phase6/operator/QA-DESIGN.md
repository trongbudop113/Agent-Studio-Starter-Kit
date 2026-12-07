# Independent design review — stale unlaunched reservation operator UI

Reviewer `/root/phase5_gate_review`, ngày2026-12-01. Baseline645checkpoint verified30requirements/467source/145artifacts hashes và predecessor match. Scope withdraw/tombstone ONLYnot-admittedreservation theoexistingtrustedheadlesscontract, không stoprunning/admittedexecution, replay, auth/quota reset hoặc execution/native/merge authority.

## Capability và authority

Productionmain currently no AccountManager/trustedcoordinator/supervisor: explicit unavailable withreason, không checkbox/nativeconfirm/absentlease/noaccountstate tạo stoppedproof. Injectedhostservices constructoronly, neverrenderer/env receiptsorcallbacks. Coordinator.usesJournal checks actualsamejournalidentity; inputobjectducktype không authorityproof. Synthetictrustedhost/supervisor E2E không generalOSworkerstop/owneridentityqualification.

Scopedpreview currentrun+execution SQLjoinproject/run BEFOREstep/receiptmaterialization, exactplanHash/revision/node/step pin snapshot +minimalstoredreconciliationsummary. Fixedreconcile request exactIDs/projectfrommain/requestId/expectedrevision/expectedplanHash, no approval/supervisor/evidenceRef/policy/controls/account/stop flags/path. Verifywrongrun/crossproject beforeparsingforeignstep evenifcorrupt. Nativeconfirm exactexecution/node/run/revision/hash vàscopedconsequence; nofutureworkerlaunch/newplan implicit.

## Commit fencing

Singleflight/documentgeneration/sender/window/expiry aspriornativeoperations. Mainoperation AbortController aborts onnavigation/reload/destroy/shutdown/timeout; supervisorreceivescoordinatorbounded signal. Callerconfirm alone khôngenough, supervisor musttrue stopped+validhostevidence; currentlivecoreadmissionrace mustfail journalCAS.

**Supervisorwrapper freshcheckafterawait alone isn't lastcommitfence.** Return/Promise resolution/boundedawait addmicrotaskgaps beforecoordinator resumes. Prefer optionaltrusted SYNCHRONOUS beforeCommit guard INSIDEcoordinator aftersupervisorresultprimitivevalidation+deadline/cancelcheck, immediatelybefore journal.reconcileUnlaunched call; noawait giữaguard vàSQLcommit. Guard validatescapturedproject/root/worktreeproof, documentgeneration/signal, expectedexactplan/currentgrant. Reject async/thenableguards ordocument typedvoid with runtimeenforcement toavoidfakeasyncawait assumptions. Callback noauthorityupgrade, constructor/main-only, not IPCpayload. ExternalFS atomicity stilllimited asregisteredpathmodel; scopedbeforeafterchecks not universalOSproof.

Maintainexistingcoordinator preparationtracking until evenlate/ignoresabort supervisor settles; closingUI cannot drop shutdownlock early. Late supervisortrue aftercancel neverwrite. Freshscope+plan revalidation afterresult prevents memory/role/binding/accountoperation/rules/requirements changes fromusingoldnativeconfirmation. Noauto re-preview/reconfirm acceptance ofchangedplan.

## Retry và irreversible outcome truthfulness

Dedupe viaexisting immutable reconciliation keyedexecution+plan+stablehostreceipt/requestbinding. Exactlostreply retry no secondnativeconfirm/supervisor/write; servergeneratedreceiptref stableperconfirmedrequest, never fakeowneridentity. Differentpayload/requestbinding conflict or readonlyalreadyreconciled, không silentreapply. RequestID không durablemapping nếunothingpersisted; define deterministic binding/persistedsafehash withoutnewrendererproof. Existingrunadvancedafterreceipt noreset; response distinguishes recordedtargetrevision/currentstate.

IfDBcommitoccurred andlaterUI/root/readfails, do notreturncancelled implyingnomutation; lookup/sourcequalifiedrecordedoutcome orsafeerror+authoritativerefresh. Cancelbeforecommit nomutation. Newreservation/newexecution afterwithdraw mustuseexplicitnewID/currentpins, oldIDpermanentlytombstoned; noautorotation/newlaunch/resetrootdigest/counters.

## DTO/UI

Preview/result exactboundedminimal sourcequalifiedstate, scope/expectedplan/requestcorrelation/flags coherent, denseclonedfrozen; noapproval/supervisor/evidenceRefs/profiles/accounts/context. Defaultunavailable honest, disablebuttonnotsecurityboundary; mainIPC enforcesanyway. UIgeneration/selectionrefresh invalidatesoldpreview; readonlysummarywhenalreadywithdrawn, nofalse stopped/QA/ownerverified label. Native/merge stayOFF.

## Independent QA

Defaultunsupported and forgedsupervisor/coordinator/wrongjournal; foreigncorruptSQLprefilter; staleplan/role/rules/context/accountop/coreadmission race; microtaskroot/navchange afterwrapperfreshcheck beforecommit; sameURLreload/destroy/deadline/ignoresabort/shutdownpreparationtracking; supervisorfalse/error/malformed/getterstopped; exactretry/no dialogs/differentpayload; SQLfaultatomicrollback/sourceexecutiontombstone/counters/newIDrequiresfreshpins; postcommittruthfulness. ActualElectronfixture usesrealAccountManager/fakeprovider+explicittrustedsynthetic supervisor, provesfullpath+admissionrace+tombstone, not realproviderOSstop/humanownerproof. No businessedits/native/merge enablement.

No categoricalscopeblocker ifcommitfence/capabilitytruthfulness enforced. Productionenabledoperator requiresactualtrustedhostcompositiongate; UI-onlydefaultunavailable foundation mustnotclaim operatorreadyforrealworkers or wholePhase6done.
