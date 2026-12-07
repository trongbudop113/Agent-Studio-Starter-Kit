# Independent design review — source-qualified task evidence references

Reviewer `/root/phase5_gate_review`, ngày2026-12-01. Baseline631checkpoint verified30requirements/453source/133artifacts hashes và predecessor match. Scope readonlyrecordedhandoff references/digests, không filesystemartifactmaterialization/URLs/execution/testresult/ownerverification. Native/merge OFF.

## Source classification

workflow_step_finishes gồm normalWorkflowHandoff VÀ recovery-entrycontrolreceipt (khácbody/hashformula). Khôngparsemọifinishashandoff. Classify bằng trustedrelationalrecoveryentryjoin+verifiedidentity, hoặc explicitproducerhandoff-only query/count/label; legitimate recoveryrecord phải có clearcontrolmarker/omittedreason thayvìfalseevidence/wholetaskcorrupt. Khôngtrust arbitraryrawkind field đểskipvalidation.

## Historical integrity và coherence

Project/run SQL scope check trước parse/materialization/count/joins. OneTXsnapshot tiescurrentrunrevision, total/latest20/deterministicordering/truncation flags. Verify stepchecksum/fullscope/run/task/node/sourceRevision; handoffhash exacthash({runId,revision:step.revision,receipt}), finishrevision=transitionrevision, finishnode=afterstatesnapshotnode. Exactworkflowevent `step-executionId`/transitiontype/source andafterrevision constraints; nofuture/impossible/misalignedrecords.

Historicalparent memory.get(parentRevision) +parentHash/requirementsHash, khônglatest; initialimmutabletaskspeccriteria hash khiavailable matchesrootproof. Laterlegitimateknowledge/rulemigration/agentstatuschanges khôngretroactivelyinvalidate validpastrecord. Execution/project/task/agent identity, terminalactualstate, exactreceiptsequence/lastSequence, immutableinput/context/rulesadmissionpins vàcleanupref agreecurrentpersistedproofs. Khôngcurrentaccount/profile/authlookups đểqualifypastevidence.

Requesteddecision và appliedCondition là factsriêng: failed/cancel/quota/auth execution khôngapplycompleted chỉvìproducerreceipt requestedcompleted. Inferactualcondition fromrecordedterminalstate +exacttransitionevent, verifyparent/source lineage. Recoveryfinish chưa WorkflowHandoff cầnseparatequalification.

## Minimal DTO và redaction

Expose minimalstableexecution/node/source/finishrevision, requested/appliedsafeenums, historicalrequirementsHash và boundedchanges/tests opaquevalidId+SHA256refs. Ref chỉplaintext/code, khônghref/filepath/open/externalfetch/blob/artifactloader; no contentdecode, genericURLschemes, commanddispatch. KhôngreceiptcleanupRef/approvalRef/account/binding/rawcontext/request/actor/hostpath/errorstack. Ref/digest verifiedsyntax/lineage khôngartifactcontent/QApassed/owneridentity proof; producer assertions label rõ.

Latest20/truncated/totals explicit đúngsourceclassification. Boundperrecord arrays/refstrings theohandoffcontract vàaggregateUTF8serializedDTO budget; overbudget failwhole hoặc explicitlimitedprojection/truncation withcounts, khôngsilentomitcriticalevidence. Dense/canonicalcopied/frozenrows, uniqueexecution/revisions/order; malformedextra/rawpayload/sparse/crossproject/enum/count/boolean flags rejectbridge. Nonmaterializedverificationflags false, no blanket verified/QA_PASS.

## Main/UI

Fixedreadonly task-evidence(runId) exactboundedrequest; currentregisteredproject/pathgrant beforequery andstale/postreadfences whereasync. Legacyunregistered policy phải consistentexistingmetadata-onlyreads, khôngintroducefspermission. UI selectedrungeneration/refresh/error clearsoldrefs; plaintextopaque IDs/digests/readableunknown/empty/truncated. Khôngclickablepseudoartifactlinks hoặc positive greenpass misleading sourcequalification.

## Independent negatives

Foreigncorruptrows deniedbeforeparse; correctreceipt then mutatehash/linkage/sequence/executionstate/input/rules/cleanup/parent revisions withunchangedouterproof; recomputedhashdeepcoherence attacks; validhistoricalparent afternewmemoryrevision; recoveryentrydiscriminator andnomislabel; requestedcompleted onquota/error mapsactualpause; >20records/count/order/truncation; SQLoneTXsnapshot androllbackreaderror; DTOsparse/rawsecret/refsURLs/flags/crossscope/overbudget; actualElectroncontrolledhandoff→refs andcorrupt/error/refresh/stale, noartifactreads/links/exec. Onlysyntheticprivatefixtures, no realsecrets/providerCLI.

No categoricaldesignblocker ifthesehold. Evidenceview addressespartialbaseline tasktest/changeevidence visibility, không fullPhase6closing/artifactverification/humanapproval/release qualification.
