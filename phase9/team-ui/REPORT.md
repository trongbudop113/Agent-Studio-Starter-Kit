# Phase 9.4 — UI chọn skill, nhận/từ chối handoff và E2E đội Agent

Ngày 2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE — UI và tích hợp local đã kiểm chứng.**
Whole Phase9 vẫn IN_PROGRESS; xem [ánh xạ acceptance và phần còn lại](COVERAGE-MAP.md).

## Kế hoạch đã thực hiện

Main cung cấp draft task và bộ skill được duyệt riêng cho từng role. UI chọn ID/option, xem preview của policy,
mandatory/optional, lý do chọn/bỏ, evaluation chưa đo và các context/version hashes. Native confirmation chốt fresh
run cùng enrollment bất biến; renderer không được đưa facts, quyền, policy hoặc Agent tùy ý. Run không tự launch.

UI handoff hiển thị goal/criteria và nội dung artifact đã đối chiếu hash cho đúng Agent. Accept yêu cầu main lấy
readback qua port chỉ đọc, không gửi expectedReadback cho port; kiểm actor/session/goal/criteria và revalidate sau await.
Reject ghi lý do, chặn admission; sau3 lần cần owner xử lý. Nút reject không tự reroute hoặc chạy correction worker.
Delivery tới owner được hiển thị review riêng, không giả Agent hoặc cấp quyền merge.

Create/decision có project/document/revision/hash guards và kiểm context bên trong transaction sau callback.
Receipt bền vững cho phép retry cùng requestID sau ACK mất/restart, không lặp dialog/readback/launch. Receipt lịch sử
không gia hạn xác minh artifact hay quyền admission hiện tại. ReadbackSession là metadata tùy chọn trong JSON hiện có;
không đổi DDL hoặc tự nâng schema. Default22/devsolo25/managed vẫn không mở tính năng; QA dùng host schema29 rõ ràng.

## Kết quả kiểm thử

Developer và QA độc lập đều đạt 1.084 kiểm thử Node (130 tệp; 538+546), 177 kiểm tra GUI cũ, 13 kiểm tra báo cáo và 9 kiểm tra UI team. QA bổ sung 5 nhóm trạng thái đọc, 3 consumer Reports, 4 mục tiêu AgentProgress/40 PASS/8 source-N/A và pixel audit 40 PNG/56 tile. 484 input và 30 cây dependency được đối chiếu; staged amendment chỉ đổi một producer chờ GUI, không đổi runtime/Node tests. Release BLOCKED; native/merge OFF.

| Nhóm | Developer | QA độc lập |
|---|---|---|
| Build/helper C/typecheck | PASS | PASS |
| Node1.084 /130files | PASS, 123.866s | PASS, 102.246s |
| Legacy21modes | 177 PASS | 177 PASS |
| Reports UI | 13 PASS | 13 PASS |
| Team UI | 9 PASS | 9 PASS |
| Team read states | Qua checks chính | 5 nhóm PASS, ảnh riêng |
| Reports master | Qua regression | 3 consumer PASS |
| AgentProgress matrix | Legacy regression | 40 PASS/8 source-N/A,40PNG/56tile khớp pixel |
| Requirements-conflict correction | 8step/8report PASS | 8step/8report PASS riêng |

9 kiểm thử Node mới của developer và16 QA nằm trong tổng1.084, không cộng lặp. Các supplemental/ảnh và lượt chụp lại
không cộng vào199 kiểm tra GUI. Giữ concurrency4,90s/shard/180s tổng Node và50s mỗi GUI mode.

E2E qua actual fake provider/core/journal gồm team3/team4, Designer join/skip, QA fail→Dev fix→QA retest và lần lỗiQA
thứ3 dừng owner; ACK/reopen, quota/auth/cancel giữ binding/Agent và không tự gọi người tiếp theo. Supplemental
requirements-conflict đi QA→Analyst→reviewedDesigner→Dev→QA, giữ đủ8reports và mục tiêu ban đầu. Đây không phải
semantic comprehension hoặc provider/OS/owner qualification thật.

GUI kiểm source drift trong native confirmation, cancellation/duplicate, same-ID recovery với Promise ACK giữ thật,
reject chặn admission, wrong readback không commit, session receipt, owner gate, padding16px và compactEnglish.
Stale chờ16s thực; keyboard dùng Tab/Enter. Riêng deadline ACK UI120000ms được mapping150ms trong renderer fixture,
không claim đã chờ120s thực hoặc thay deadline production/main guard.

## Findings và bằng chứng trước/sau

QA tìm DTO coverage thiếu, request hash phụ thuộc thứ tự field, và stale context trong authority callback vẫn commit.
Đã sửa validation/canonicalization và revalidate context trong transaction. UI giữ lựa chọn hợp lệ qua refresh,
bỏ plan cũ, chặn unknown outcome bằng cùng requestID. Lifecycle Team/Review chia sẻ native subscriptions để giữ
đủ fences mà không tăng listener limit. [Chi tiết và log lỗi](FINDINGS.md).

Sau fullNode, một producer GUI được sửa điều kiện chờ: quan sát catalog IPC sau Enter và đợi preview enabled trước
click. Runtime/Node*.test không đổi; QA ghi rõ original source-unchanged=false, exact1 amendment và chạy toàn GUI
trên producer mới. Không coi lượt này là mọi source bất biến từ đầu. Ảnh parent có tên handoff từng chụp nhầm phần
create do selector first-match; QA giữ ảnh cũ và chụp lại đúng handoff/owner/compact, không dùng số check thay visual proof.

## Rủi ro, blocker và phần tiếp theo

Không còn blocker trong phạm vi UI/E2E local đã kiểm. Catalog/authority/readback là main-host contracts; readOnly flag
và native confirmation không là OS sandbox hoặc signed owner identity. Dependency là bản cài đã pin được copy và
đối chiếu metadata, không cold npmci hoặc kiểm chữ ký publisher mới. Không cài đặt, network/auth thật, sign/deploy/commit/merge.

Còn tổng kết P9-01–22; owner resolution sau reject và report-dependent mandatory workflow gates; broader solo/recovery/
custom flows, runtime consistency enrollment, managed migration/backup/update/rollback và các gate thật provider/
readback/credential/OS/supervisor/owner/Git/ký/notarization. Không bảo đảm tuyệt đối kết quả AI và không tự đặt level thresholds.

[Kế hoạch](PLAN.md) · [API](API.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json)
· [32 tệp code/cấu hình thay đổi](results/changed-code-files.txt). Parent9.3B và evidence cũ giữ nguyên.
**Release bị chặn; native và merge tắt.**
