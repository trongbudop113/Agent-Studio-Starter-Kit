# Ánh xạ Phase 9 sau mốc UI/E2E 9.4

Ngày 2026-12-12. PASS dưới đây chỉ trong phạm vi host cấu hình và provider giả đã kiểm; không đóng Phase9.

| Acceptance | Bằng chứng và giới hạn |
|---|---|
| P9-01–02 | Bộ skill theo role/policy/context, lý do/bắt buộc/evidence, pin vào actual admission: Node E2E3/4role +GUI9; catalog/profile rollback kế thừa baseline. Không claim tối ưu toàn cục hoặc level mặc định. |
| P9-03–04 | Exact recipient, bounded artifact/criteria, readback/session, rejection chặn admission, callback drift rollback. Correction sau nút reject vẫn cần owner resolution; không tự reroute. |
| P9-05 | Actual fake-core QA fail→Dev fix→QA retest, third QA failure→owner pause; reports/hashes giữ nguyên. Owner merge không mở. |
| P9-06 | ACK mất/reorder request/reopen/receipt retry không lặp readback/launch. Broader interrupted execution/recovery/supervisor còn gate riêng và baseline tests, không được chứng nhận mới từ UI. |
| P9-07 | Actual fake quota/auth/cancel, cleanup và binding giữ nguyên; không xoay account hoặc gọi Agent tiếp theo. Không OS-stop proof thật. |
| P9-08–09 | Reports riêng từng step và quality/owner metadata tách biệt; 3/4role và correction8step8reports. Mandatory report-dependent workflow gates chưa bật. |
| P9-10 | UI skill sets, reasons/context, receive/reject và report qua actual preload/main. Node/GUI/5readstates; owner-null review riêng, no generic command IPC. |
| P9-11 | Exact typed bounded payload, cross-scope/hash/permission guards, artifact text không renderHTML; readers/permissions ngoài model vẫn thuộc trusted host/OS gates. |
| P9-12 | Không đổi schema/default/managed rollout. Regression đọc cũ trong full suite; managed migration/backup/update/rollback qualification còn riêng. |
| P9-13–15 | Designer join/skip từ approved draft, context4kinds và skill pins bắt buộc; actual3/4role previews/E2E. Host chịu trách nhiệm design-impact semantics. |
| P9-16–19 | Master UI dùng chung, padding16px/compactEN, Reports3consumers và AgentProgress4targets40PASS8source-N/A/pixel audit. Cross-app runtime enrollment/production propagation/migration chưa được chứng nhận mới. |
| P9-20 | Supplemental actual QA requirements-conflict→Analyst→reviewedDesigner→Dev→QA,8reports, exact readback receipts. User reject không thay graph hoặc tự mở correction worker. |
| P9-21–22 | Four-role reporting/handoff/UI đã kiểm; toàn bộ solo/recovery/custom-flow/live-provider và owner review của wholePhase9 còn phải tổng kết/gate riêng. |

Các giới hạn không được đổi thành PASS bằng số kiểm thử baseline. Release BLOCKED; native/merge OFF.
