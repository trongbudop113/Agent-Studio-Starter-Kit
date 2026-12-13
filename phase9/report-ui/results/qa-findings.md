# Independent findings — Phase 9.3B

Ngày 2026-12-11 (Asia/Saigon).

## QA-RUI05 / QA-RUI12 — Agent index SQL không hợp schema thực

Before: focused14cases chỉ12PASS/2FAIL. Actual service gọi `reports.listAgent` bị SQLite
`no such column: s.agent_id`; workflow_steps lưu Agent trong immutable body_json, không có scalar column đó.
Bằng chứng: qa-focused-initial.log; global typecheck vẫn đạt (qa-typecheck-initial.log rỗng).

Parent sửa query lấy actual `json_extract(s.body_json,'$.agentId')`, giữ source integrity/current evidence checks.
Không sửa assertion để qua. After: focused16/16PASS, gồm hai case mới terminal auth và default-deny authority;
qa-focused-after-sql-fix.log, global typecheck PASS qa-typecheck-after-sql-fix.log.
Chưa gọi đây final clean-copy sign-off; parent vẫn hoàn thiện GUI/harness.

## Pre-run contract review

QA review yêu cầu guard contradictory ready summary (non-QA/failed criteria/unavailable current evidence), exact
role labels/refs và8unique pins; parent thêm trước focused first run. Chưa có before-execution FAIL cho những
điểm này, không tính thành runtime defect tái hiện được. Host handoff blockers/next actions và selected skills
cũng được bổ sung projection/display theo review. Không tự gọi metadata là semantic/Git/owner proof.

## Pending actual GUI checks

Refresh disabled/loading focus continuity và close-detail focus return được gửi parent để kiểm bằng actual
Electron/keyboard. Chưa tuyên bố defect tái hiện, không dùng static review thay GUI evidence.

## Actual master padding defect — sau staged runtime/UI checks

Independent visual review của supplemental screenshots phát hiện Registry/Office lệch shared16px baseline.
Computed-style probe thực tế qua cùng createStudioWindow/preload/project29 xác nhận:

| Consumer | ReportsView padding | Report detail padding | Master16px |
|---|---:|---:|---|
| Registry Agent |20px|20px|FAIL|
| Office selected Agent |18px|18px|FAIL|
| Task |16px|16px|PASS|

Nguồn: qa-padding-before/summary.json và3PNG, QA-only qa-padding-probe.mjs/qa-padding-launch.mjs.
`summary.status=PASS` ở probe nghĩa đo thành công; master contract không đạt. Không coi actual UI13checks,
Node1059 và matrix sibling40PASS là proof master này đúng khi computed padding lệch.
CSS `.agent-reports`/`.report-detail` specificity thua `.registry-view section`/`.completion-view section`.
Parent nhận HALT closure và sửa production; first qualification được archive nguyên297nonprivate files vào
qa-before-master-padding-fix (hash verify qa-before-master-padding-fix-archive.json). Pending visual verdict giữ.
Fresh final qualification sẽ copy lại toàn bộ code/tests/config sau CSS fix; không gọi productCSSchange là
QA-only amendment, không giữ PASS cũ cho currentsource. Five legacy readReports allowlist changes thành input
của freshcopy mới, toànsource final có thể frozen từ đầu, nhưng originalstaged/FAIL evidence không mất.

Probe tooling note: initial node--check/launcher failed SyntaxError do embedded selector quote trong QA-only script;
chưa có measurement/UI checks chạy. Sửa quote rồi node--check PASS và actual3consumer measurements ở trên.
Fresh supplemental driver thêm exact16px computed assertions cho cả master/detail của cả3consumers; không sửa
production hoặc Node test từ QA.
