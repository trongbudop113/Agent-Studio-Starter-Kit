# Phase 6 — Test/change evidence view

Tiếp tục checkpoint task-creation631/62 theo ưu tiên owner. Chỉ read-only evidence từ journal, schema19 không đổi; native provider/merge OFF, không Phase7. Không đọc artifact/file/network hoặc tự chạy test/provider để suy ra bằng chứng.

1. Fixed task-evidence/runId request với trusted main project; SQL scope prefilter trước materialization, one transaction cho cursor/counts/receipt/history và post-read revision/current grant fence.
2. Tách normal WorkflowHandoff khỏi recovery control finish theo relational linkage; control count riêng, không parse thành producer evidence hoặc fake test proof.
3. Kiểm receipt SHA256, step/run/source/applied revision, execution scope/state/sequence, admitted ceiling, cleanup, historical parent+child context/requirements, input revision/hash và stored effective rules; đối chiếu exact workflow event/hash/transition. Không dùng latest memory/role/rules để viết lại lịch sử.
4. DTO minimal, strict bounded/frozen, fixed source qualification và artifact/test/owner/merge flags false. Newest10handoffs, first10mỗi ref/ID list trong tối đa128sourceitems; counts/truncation rõ. Receipt và wholeDTO≤128KiB, không partial record khi corrupt.
5. React plaintext details/ref/digest view, requested decision khác applied condition. Không link/click/open/execute ref, không dấu PASS từ completed/test-ref. Refresh/loading/root revoke/reload clear stale evidence, response phải khớp selected task/revision.
6. Independent negative QA và fresh isolated fullsuite/actualElectron, checkpoint/source/evidence hashes. Chốt mốc này trước chuyển operator UI; không chốt wholePhase6 hoặc các extension đã hoãn.
