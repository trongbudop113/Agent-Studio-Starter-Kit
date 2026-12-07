# Independent design review — atomic task creation và acceptance criteria

Reviewer `/root/phase5_gate_review`, ngày2026-11-30. Baseline614checkpoint verified30requirements/436source/121artifacts hashes và predecessor match. Scope controlledtaskmetadata+authoritativerequirementsmemory, khôngproviderlaunch/accountbind/workflowexecution/approval/merge. Native/merge OFF, extensionsdeferred.

## Atomic persistence

Ưu tiên factor private/internal transaction bodies của memory.put/createRun rồi coordinator journal.createTask bao ONEexistingtransaction. Không expose rawSQL/renderertransaction, không public skipTransaction flag hoặc nestedBEGIN; existingpublicmethods giữ owntransaction/CAS behavior. Spec/run/context/dedupe receipt allcommit hoặc allrollback; faultinjection ở từnginsert verifiesnoleftovers, run córootrequirementsmemory trướcbấtkỳexecutionadmission.

Immutable taskspec chứa stableIDs/title/verbatimrequirements/orderedacceptancecriteria vàschema/version. Canonicalcompletecontent serializer fixedkeys/encoding/linebreak semantics, không silentlytrim/truncate authoritative requirements/criteria. Initial ContextContent.requirements=canonicalcompletecontent; requirementshash runtime là exactsamebyteshash, không UIshadowfield. Memoryscope exactproject/task/agent, workflowVersion exactpinnedversion identity vàruleVersionHashes fromeffectivepreview. Evidence/handoff proofs phải bind nội dung đầyđủ, không requirements-only bỏcriteria.

## Request dedupe và confirmation

Exactboundedrequest title/requirements/criteria+agentID/workflowID/version/hash, correlation stable; no project/root/path/provider/account/controls/policy/approval/proof fields. UNIQUE(projectId,requestId)+canonicalrequesthash/durablecreatedIDs in SAMEtransaction. Exactretry sau lostresponse trảsameIDs/no seconddialog/write; conflictingpayload reject, crossproject notleak, concurrentdoublecommit atmost1. Cancel/deny khôngconsume committedreceipt; define retrycancel behavior clearly. Existingrunadvanced khôngreset/copyoldcursor ascurrentstate; receiptpointscreatedIDs, subsequentread authoritative.

Nativeconfirmation mainboundwindow hiển thị exactpinnedtitle/requirements/criteria/agent/workflowversion/hash hoặc reviewablecompletecontent; không chỉfriendlylabel/opaquehash để userduyệt nội dungchưa thấy. Capturedplan binds validatedimmutableinput+agentrole/currentarchive revisions/workflowexacthash+effective rules/currentcatalog/currentregisteredrootidentity. SameURLreload/documentgeneration/singleflight/expiry/dialogcancel fences nhưregistration; snapshotimmutableinput beforeawait, CAS revalidate latestplan AFTERconfirmation và INcommittransaction. Noawait giữafinalfence vàwrite. Planchange phải stale/error, không transparentlyacceptnewagent/rules/version.

Account/provider state độc lập taskmetadata. Agent must validactive/currentprojectpolicy nhưng không tựconnect/bind/rotate hoặc requirepaidmodel chỉđểcreate task; runtimeadmission checksprovider/capabilities sau. No fabricatedowneridentity/approvalref authority từrenderer/nativefixture; confirmationscopedcreate only.

## Catalog/read projections

Boundedproject-scopedcatalog fromtrustedmain/journal, exactIDs/versions/hashes/status vàexplicittruncated/pagination ifneeded, nosilentlymissingselection. No account/profile/credentials/permissions detail leakage. Foreignworkflowversion or archived/changedagent deniedbeforewrite. Currentrootprojectregistration gate appliedcatalog/plan/create/read, legacyunregistered cannotcreate filesystem-backed task byimplicitgrant.

Taskdetail criteria/requirements projection exactspecversion+requirementshash, title/criteria userinputplaintext/noHTML. BoundedUI khôngtruncate mandatorymemory; ifcontentcan'tfitcontextbudget runtimepause explicit. Test/changeevidence labels refs/digests/source+journalstatusonly, no artifactmaterialized/QApassedclaim từUI或terminalstate. ReadDTO scope/coherence/sparse/extra-fields strict; no rawcontext/profile/account/approvalrefs/providerdiagnostics.

## Independent negatives

Atomicfaults run/context/spec/dedupe; lostreply retry/exactconflict/crossproject/concurrentrequests; fullcanonicaltext/criteria runtimehash +executionadmission rejectsoldpin; catalogscope/bounds/agentarchive/role/rule/workflowchange duringconfirmation; rootrevoke/inodechange; sameURLreload/singleflight/dialogdeny/cancel/expiry/postcommitreadfailtruth; noauto-providerlaunch/bind; malformed/sparse/oversizedcriteria/controlsselectors; actualElectroncatalog→reviewconfirmation→create→reopen→criteriadetail withmain-onlysyntheticdialoganswers explicitnotnativehumanqualification. No realauth/userproductiondata.

Không categoricaldesignblocker nếuenforcegates. Cần actualcore test để chứngminh requirements/criteria hash nốiruntime; UI-onlypersistedfields khôngsuffice. WholePhase6closing/release/owneridentity/nativeprovider/Gitmerge gates remainseparate.
