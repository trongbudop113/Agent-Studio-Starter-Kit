# Findings — Phase 9.3B

Ngày 2026-12-11. Release BLOCKED; native/merge OFF.

- Main service/project grant hiện tại và repository report authority cùng kiểm scope; renderer không chọn project,
  actor, reader, verifier hoặc command. Fixed read channel, no publish/report write IPC. Managed/default composition
  vẫn22/devsolo25; existing configured host có29 mới đọc reports. Không tự migration/managed enablement.
- Agent index mới dùng immutable workflow_steps.body_json Agent ID, không suy worker từ workflow owner. QA tìm lỗi
  truy vấn nhầm s.agent_id (không có cột): initial12/14PASS; sửa json_extract và actual source integrity recheck,
  focused16/16PASS. Giữ initial log tại results/qa-focused-initial.log. Không đổi schema29.
- Detail bound project/run/execution/version/hash và Agent filter nếu có; projection không gửi account/binding/profile,
  approval references, raw artifact content hoặc filesystem paths. Role narrative/metadata không thành authority.
- Host blockers/handoff nextactions/criteria/tests/publication pins/checkpoint observations tách khỏi Agent narrative;
  currentEvidence phân biệt historical receipt. Owner summary là read-only recordedfacts, không signed identity hoặc
  workflow/merge approval. Summary bổ sung consistency guards chống wire READY mâu thuẫn.
- Một master ReportsView dùng tại Task/Registry/Office. Refresh/loading clear prior payload; key by scope và epochs
  ignore late response. Stale15s masks current quality; role labels Vietnamese/English; React text không renderHTML.
  Refresh restore focus chỉ khi user chưa chuyển; close detail quay nút nguồn. Exact8pins/role labels/ref sets validated.
- Local tool npm không có PATH; không install, dùng pinned local Node/TypeScript scripts. First restricted Electron
  attempt thoát không summary; local GUI phải chạy qua sandbox escalation đã được phép. Giữ log không gọi PASS.
- Fixture failures được giữ: host thiếu usesJournal; Registry/task selectors sai; CDP Enter thiếu text '\r';
  assertion current detail trước khi async read xong; legacy fixture thiếu requireBindings. Đây là test setup/ordering,
  không bỏ assertion hoặc nới50s cap. After-fix actual states/full regression sẽ ghi riêng ở REPORT/QA.

## Giới hạn

Đây là read report UI trên synthetic configured host. Skill selector/handoff mutation UI, report-dependent mandatory
workflow gates, managed migration/rollback, runtime consistency enrollment và real provider/OS/supervisor/owner/Git
qualification còn9.4/gates riêng. Không claim whole9.3/Phase9 complete. Không network/install/auth/sign/deploy/merge.

## Full regression inventory finding

First fullcheck build/typecheck PASS, shard1 FAIL actual-repo inventory với4 unresolved external imports từ2report
exports mới. Current shared config phase9/consistency/app-scan.json nâng generation2 và allowlist đúng2known
reports-ui/reports-service exports. Không sửa scanner/assertions hoặc bỏ coverage. Historical checkpoint JSON và
old results giữ nguyên; current config bytes là changed source. Fullfailed evidence archived developer-inventory-failure.

## Staged GUI API expectation amendment

Root Node1059/128PASS, then legacyGUI first3modesPASS vàdesktopmodeFAIL vì exactpreload APIallowlist chưa
baogồm readReports mới. Search exact API expectations còn4legacyproducers projects/tasks/project-registration/task-creation; cả5producers thêm đúngreadReports vào expectedkeyarray; không bỏ
oldkeys/sandboxassertions, không thayprod/Node*.test/inputscủaNode. Originalfullsource manifest giữ trước/sau
5producerhashes; full21legacyGUI và13reportGUI sẽ kiểm lại trên finalproducer. QA đãcopy/runNode trướcamendment,
phải ghi stagedqualification rõ, không gọiallsourceunchangedfromstart. Giữ originalfailed rootGUIevidence.

## Independent visible-master defect (closure halted)

Actual computed styles: Registry master/detail20px, Office18px, Task16px. Parentsectionselectors overrode
low-specificity master classes; prior node/GUI functionalPASS did not prove stylecontract. QA-only probes
qa-padding-before/ retain3screens+metrics; supplemental tool PASS meant successfulmeasurement, not16pxcompliance.
Fix component-owned section selectors, uniform panel margins/button spacing/focus. New13reportGUIchecks assertactual
16px root/detail in3consumers; QA own supplement asserts16px too. Complete oldqualification archived unchanged
qa-before-master-padding-fix; finalfresh source/fullNode/GUI/matrix required, no stagedproductCSS claim.

Additional keyboard boundary reproduced beforefix: close detail after parentrefresh lostoriginDOMnode and focusedBODY
(activeclass empty, expectedopen-report). Evidence developer-close-after-refresh-before. Component now finds current
button for same reporthash withinitsmaster, fallsbackrefresh onlyifsourcegone. Same13GUI suite includes thisassertion.

## Legacy operator timeout trong fresh qualification

QA fresh fullNode1059PASS, then operator Electron50s timeout (first operator-unavailable PNG retained). Root same
sourceoperator đã8PASS trong21legacy. QA-only logging diagnostic8/8, hai actual two-rAF screenshots đều hoàn tất,
visible/focused=true ởdiagnostic. Không xác định được exactstage/rootcause của timeout gốc; không claim rAF hayOS
đã được chứng minh. Cho phép một lượt rerun đầyđủ21legacy producer không đổi/freshfixtures; không sửa code/caps/
assertions hoặc lặpNode. Originaltimeout vàdiagnostic giữ riêng; finalQA phải kiểm lại468metadata/30deps vàcomplete
remaininggroups. Diagnostic8 không cộng vào177/13/1059. Khôngclaim genericGUIflakefix.
