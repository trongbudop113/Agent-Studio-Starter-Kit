# Findings — Agent reports9.3A

Ngày2026-12-10 (Asia/Saigon). Backend opt-in29; release BLOCKED/native+merge OFF.
Không reportUI29/managedmigration hoặc whole9.3/Phase9 completion.

## Source/claim/verification

Reporter không gửi identity/pins/statusnguồn: host derive từ actualadmittedterminal step, executionsequence,
immutable role/name snapshot, workflow/context/input/rules/skills/requirements/decisions pins.
Author narrative và typed roleOutput refs vẫn là Agentclaims, không semantic truth chỉ từ tên/ref/hash.
Analysis có requirements/stories/questions/verificationplan; Designer context/screens/components/consumers/review/migration;
Developer changes/diff/build/limitations; QA matrix/bugs/regression/claimedverdict. Ref scope bind actualoffer artifacts.
Test command/environment/expected/actual/exit/duration là metadata, module không execute command.
PASS chỉ hosttestverifier attested với actualmaterializedtestartifact; no implicit self-certified independentQA.

Failure/quota/cancel/auth/interrupted terminal-only reports có criteriaNOT_RUN, không fabricate offer hoặc verifiedPASS.
Cleanup/pending/checkpoint observations có hostasof; latercleanup không overwrite/historymislabel.
Historical report giữ observedsnapshot, currentEvidence valid/terminal-only/unavailable riêng;
oldreceipt retry không phụ thuộc artifactvẫnreadable, nhưng luôn currentauthorization+immutable sourcecheck.

## Actual QA defects và fixes

AR14: actualthree-role flow, requiredhandoffAC PASS nhưng một thêmregressiontest hostverifiedFAIL;
summary trước sửa vẫn QA_STEP_VERIFIED. Log qa-adversarial-initial giữ beforeFAIL.
Sửa latestQA cần nonempty allPASStests, producerQA verdictPASS+matrix/regressionrefs, no pending,
currentcleanup/no pendingeffects và exactcriteria/currentevidence. FAIL/BLOCKEDtest đưa BLOCKED.
Recordedownerreview/proposal/artifact/commithash tách quality, không signedhumanidentity/Gitverification/mergeauthority.

AR18: manualSQLcorruption dưới trustedDBowner, drop immutabletrigger, sửa derivedcriteria và recomputerowhash;
oldget còn currentEvidencevalid dùcontradictactualoffer. Sửa đối chiếu derivedcriteria/policy/artifacts/blockers/
nextactions/authority với same actualoffer; contradiction REPORT_DERIVED_CORRUPT.
Đây là consistencycheck, không cryptographic protection trước maliciousSQLowner hoặc forgedhostapproval.

## Bounds và persistence

Append-only reportversion1..64 perexecution; requestid replay/conflict/CAS và immutableSQLtriggers.
Wholepayload128KiB, storedreport64KiB; source/text/lists có cap và sharedtext-safety trướcwrite.
Read/list/summary response128KiB. List<=20records+bytebudget, continuation từ lastreturnedrow;
summary compactidentity/status/ref rows (không repeatfullnarrative), <=100steps và98KiBprefix.
Limited/missingreport/activework không READY. Oldlarge6recordlist baseline vượt128KiB ghi observation,
không gọi đó vulnerability vì budget này được chốt trongimplementation, saufixQA16 chứng minhcontinuation/bounds.

Actual QAFAIL→Developerfix→QAretest giữ cả5reports và earlierFAIL, chỉ latestverifiedQA quyết định readiness;
không lấy latest done thay lịch sử. Currentread source/test/evidence recheck saucallbacks, mutex/transaction,
rejectgetter/Proxy/Promise/reentry; SQLfault rollback không consumeversionslot.
Checkpointrefs bind project/Agent/actualchildtask/id/digest;5manualcorruptionprobes deny/no reportwrites.

Explicit schema29 requires handoffs28; default22/dev25/26/27/28 không tự enable, oldreaders refusebeforePRAGMA.
Source-only failure report không cần finish/cleanup giả; sourceunadmitted/running không eligiblepublish.
Reports không tự advance/dispatch/approve workflow; summary là readprojection, missingreport không retroactively
thay existingowner workflow gate (reportUI/integration gate còn9.3B/9.4). Native/merge vẫnOFF.

## Fixture/tooling corrections

Initial test types UUIDliteral/statusunion cần explicit exported requesttypes; không sửa assertion đểqua.
Strictkind/details và corruptbody shape có errorprecedence TASK_SKILL_FIELDS trước specificexpectederror;
QA sửa fixture đúngkind để reach intended gate, malformedbody vẫndenied.
Ownerreview trace lần đầu dùng public inspectTask bên trongreporttx → nestedtransactionFAIL;
đổi private transaction-composed inspection view giống existing routing/handoff composition, final24PASS.
Rootquota fixture đổi Fakeevent sang valid RATE_LIMIT/retryAfterSeconds thay lowercasetestcode;
không native/provider/account thửthật.

## Giới hạn

Headless backend API và trusted-host attestation, không UI/IPC29/export filesystem hoặc OS/actoridentity proof.
N/A criteria chưa được sourcehandoffpolicy hỗtrợ nên failclosed; khôngreport-only waiver.
Commands/testfacts/role refs không tự là independently run realcommands/semantic design/Git proof.
Reports/checkpointmetadata không chứa auth tokens; heuristics không universal secret detector.
Provider/modelreadback, signing/notarization, managed29 backup/migrate/update/rollback/rollout giữ gatesriêng.

## Late exact-grant retry defect và Office qualification

Light strict-content-grant probe tái hiện freshpublish dùng hashfullbase nhưng cachedretry dùng requestHash,
currentauthoritydeny retry dù source không đổi. replay-authorization-before-fix.log giữ lỗi;
fix cached path authorize exactpersistedbodyexcludingapprovalRef, sameasfirstpublish.
Rootafterprobe PASS; independentqa-replay-grant xác nhận first/reordered/post-artifact-drift retries samehash/body,
trong khi get.currentEvidence vẫnunavailable nếuartifactdrift. Không reuse historical approval thay currentauthorization.

Firstindependentqualification Node1042PASS nhưng Office50stimeout, chỉoffice-roomPNG.
QA-only instrumentation tái hiện hang ở unbounded2rAF screenshot sau assignment đãassertPASS.
Visibilityprobe khác PASS với visible/focused/documentvisible; không chứng minh originalhidden/occlusionrootcause.
Fix test-only Office shot precondition show/focus/backgroundThrottlingfalse +main-side2500ms paintdeadline,
require actual2frames; giữ functionalassertions và outer50scap, không productiondefault/nativechanges.
FocusedOffice và rootfresh21modes PASS; firstFAIL/diagnostics archived, không gọi allGUIavailability đãgiảiquyết.
Sourceauthfix và testhelperfix yêu cầu rootfull1042/GUI lạivà independentfreshcopy, không lấy firstPASS thayfinalsource.

QA fresh-copy orchestration firstsetup thiếu destinationparent cho copiedmatrixdriver; mkdirfix trướcANYbuild/tests,
setup-initial-failure.log giữ riêng, không productionfailure hoặc testretry/quarantine.
Review giảthuyết staleunadmittedreservation cùngrevision được đóngnotproven: publicreconcileUnlaunched tăngrevision,
sourcecontract QA-WR01 không cho newplan sameoldrevision. Không sửa code/test để đáp ứng SQLforgery giả định.

## Staged matrix producer qualification

Freshfinalbackend1042/18focused/21legacyGUI PASS, sauđó consumer matrix fail RegistrybeforeEnter ở nativeTab→CDPShiftTab.
Controlledfocus logging chứng minh Registryrefresh là lastfocusable và forwardTab wrap về firstSELECT;
originalassertionrace exactcause vẫnunknown, không gọi productfocusrestorebug. Một diagnostic cũng treorAF,
được giữ riêng, không đánh đồng với qualifiedfailure trướcEnter.
Sửa duy nhất testproducer consumer-matrix-desktop-smoke.mjs: ShiftTabfirst→Tabforward cùngCDPbackend,
đi giữa knownpreviouscontrol/refresh; explicitvisible/focus/testthrottlingoff và boundedactual2rAF paintwait.
Không .focus() thay navigation, không bỏassertions, không đổi50scap/productUI/backend.

Stagedrequalification: giữ frozenbackend/Node*.test/legacyGUItool bytes và successful1042/18/21;
archivefailedmatrix+oldproducer, verify453trackedfileschỉ1approvedproducer thayđổi, before/afterSHA/size/mode,
rerunall4matrix/validator/nativepixel trên freshprofiles. OriginalSourcesUnchanged=false;
runtimeAndNodeTestsUnchanged=true/sourceMetadataVerifiedAfterAmendment=true. Không claim allfilesfrozenfromstart,
không rerun unaffectedheavychecks để che lỗi. qualificationAmendments/commandHistory/sourcebaselines lưu riêng.

## Final qualification

Root/independent1042Node và21legacyGUI177PASS; independent4targets40/8/40PNG/56retainedtiles regressionPASS. 453qualifiedfiles/30dependencytrees đã đối chiếu; staged testproducer amendment explicit, backend/Node tests unchanged, exact126filecoverage/disjointshards,18QAwithin1042; independentaggregate115.590s trong180s budget.5checkpointscopemanualprobes và strictgrantreplay probes riêng không cộng vào1042. Không reportUI29/managed/control/integration/realprovider certification.
