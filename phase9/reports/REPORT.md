# Phase9.3A — Durable per-Agent reports và owner summary

Ngày2026-12-10 (Asia/Saigon). **9.3A SCOPED_COMPLETE** sau independent R01–R08 PASS. Release BLOCKED; native/merge OFF.
Scope backend schema29 opt-in, trước reportUI9.3B; không whole9.3/Phase9 completion.

## Triển khai

Reportversions append-only theo execution, sourcehost-derived identity/role/workflow/context/rules/skills/requirements,
full criterion evidence và immutablehandoff link. Không expose account/binding/profile IDs hoặc credentialstores.
Agent narrative/typedrole refs và hostverifiedtestfacts được label riêng; commands chỉmetadata, khôngexecute.
Source quota/auth/cancel/error chưaoffer chỉ terminal-only/NOT_RUN, không report-only PASS/N/A.

Typed roleOutput: Analyst requirements/stories/questions/testplan; Designer context/screens/master/consumers/review/
migration; Developer changes/diff/build/limitations; QA matrix/bugs/regression/verdict. Refs chỉ actualsourceoffer.
Refassociation là Agentclaim; actualcontent/criteriaverification do existinghandoffhost và trustedtestverifier,
không giả lập independentcommand/design/Git semanticproof từmetadata.

Publish exactrequest retry/CAS, project-scoped authorized get/list/summary, UTF8/text-safety/bounds và SQLrollback.
Storedreport64KiB; readresponses128KiB, dynamic20maxpages+exactcursor, compact100maxstepsummary/limitedflags.
Historicalsnapshot không overwrite; currentEvidence cập nhậtvalid/terminal-only/unavailable riêng,
source/derivedsnapshot contradictiondenied. Report chạy sau source terminal không tự launch/advance workflow.

Owner summary giữ toàn reporthistory, thiếucoverage/activework/limited output khôngsẵn sàng;
QA FAIL→fix→retest bảo tồn earlierFAIL. LatestQA phải có hostverifiedtestsPASS, requiredcriteriaPASS,
validproducerQA matrix/verdict, no pending/unknowncleanup/effects. Ownerreview recorded riêng
proposal/artifact/commithash; không signedhumanowner hoặc mergeauthorization.

## Kiểm thử và findings

Root6cases: actual4rolecore→reports→recordedreview; versions/replay/CAS; terminalquota; currentartifactdrift;
SQLfault/schema29reopen/byteidenticallegacyrefusal; actualQAFAIL→fix→retest historicalreports.
Independent18negative/contractcases +5manualcheckpointscopeprobes; focused24PASS trướcfreeze.
AR14falseREADY với regressionFAIL và AR18rehashedderivedsnapshotcontradiction đã sửa,
logs trước/sau và fixture/tooling details tại [findings](FINDINGS.md).
Rootfinal1042/1042Node,126files504+538,aggregate117.006s;442sourceunchanged, build/helper/typecheck PASS. Fresh renderer/preload và21legacyGUI177 PASS. Independent final1042/1042Node,18focusedwithinfull,21GUI177 và4inheritedmastertargets40/8+40decodedPNG/56tile exactpixel regression PASS;aggregate115.590s. 453qualified source/config/driver/30installed pinned dependency trees đối chiếu SHA256/size/mode/link. Staged qualification giữ nguyên backend/Node*.test/21legacyGUI; chỉ producer matrix được sửa sau lỗi Tabboundary, rồi chạy lại cả4target+artifact/pixel audit. SourceUnchangedAfterRun không được ghi true cho toànbộsource từđầulượt; qualificationAmendments giữbefore/after và groups bịảnhhưởng. Exact126file complete/disjoint2sequentialshards/concurrency4/cap90s mỗi shard/tổng180s; không skip/quarantine/nới caps. Dependency copy không cold npm ci hoặc publisher signature proof; focused không cộng hai lần.

## Phạm vi còn lại

Backendonly; reportUI/IPC29/scopedmainservice và Agent/task/office views là9.3B.
Reports chưa là mandatory workflowadmission/owner-control gate; owner projection không thay authority hiện hành.
Runtime consistency enrollment, realrestrictedreadback/provider/OS/supervisor/owner/Git/managed29releasequalification
còn riêng. Không install/network/auth thật/sign/deploy/merge; releaseBLOCKED/native+mergeOFF.

## Chốt và evidence

Không blocker trong scopebackend đã kiểm. [QA R01–R08](QA-REPORT.md), [API](API.md), [checkpoint](results/checkpoint.json) và parent9.2D giữ exactsource/evidence hashes. Current final tại results/developer-final/check/, developer-electron-final/, qa-isolated-final/. FirstOffice50sFAIL/rAFdiagnostics, setupfix và earlierrootpasses trướclateauthfix giữ trong archive, không gọi những lần đó là finalqualification. Rootinheritedmastermatrix chứng minh sourceUIkhôngđổi; independentfreshmatrix là legacyregression, không reportUI29proof.

Changed code so9.2D: database agent-reports/index/verified-handoff; roothelper/6tests,18independentQA tests; test-onlyOffice screenshotpaint helper và consumer matrix input/paint producer. Exact8paths tại results/changed-code-files.txt. Plan/findings/API/QA/report/ADR028/status/changelog/evidence và checkpoint được cập nhật. Giữ báo cáo quota/cancel/error/history; no report-onlyN/A/self-approval/native/merge hoặc autoexecution.
