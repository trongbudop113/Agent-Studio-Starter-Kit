# Phase 9.4 — UI chọn skill, nhận/từ chối handoff và E2E

Ngày 2026-12-11. Parent: ../report-ui/results/checkpoint.json.

1. Main cung cấp draft task và các bộ skill đã duyệt theo role; renderer chỉ chọn ID, không cấp facts/quyền.
2. Preview kiểm policy/catalog/profile/context thực tế, lý do chọn/bỏ và evidence; xác nhận native tạo fresh team run
   với pins bất biến. Không sửa run đang chạy, tự cài skill, dispatch hoặc đổi account.
3. Handoff UI đọc bundle thực tế đã bounded/hash/criterion verified. Accept yêu cầu main lấy readback từ đúng Agent
   qua port chỉ đọc; reject ghi lý do. Recipient=null là owner review riêng, không giả Agent/owner identity.
4. Commit có CAS/project/document lifetime guard; request retry đọc receipt bền vững trước mọi readback/effect mới.
5. E2E ba/bốn role, Designer join/skip, fail→fix→retest, reject/readback mismatch, restart/ACK lost/cancel/quota và
   artifact drift. QA độc lập, GUI thực, source đóng băng và checkpoint. Native/merge OFF; release BLOCKED.

Không tự mở schema mới hoặc managed rollout. Native confirmation không thay backend authority/supervisor/OS.
Không chứng nhận model hiểu nội dung hoặc chất lượng suy luận tuyệt đối từ structured readback.
