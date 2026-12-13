# Findings — Phase 9.5

- Publication cycle: offer atomically archives source+finish trước reports có thể materialize proof. Giải pháp chặn mọi next business plan/admit, accept và review; không chặn lưu terminal/pause. Không claim cursor archival là quyền chạy tiếp.
- Nested transaction phát hiện ở lượt developer-focused-initial (0/3): progression gọi report transaction từ workflow/handoff transaction. Đã dùng composition transaction hiện tại với REPORT_BUSY/HANDOFF callback fences. developer-focused-second3/3 và integration37/37 PASS; kết quả cuối nằm qualification riêng.
- Nested read: reportSource cho phép đọc trong trusted composition, giữ nguyên trạng thái busy và vẫn chặn callbackActive; không mở mutation callback/reentry. Independent tests kiểm verifier/guard drift và full regression kiểm các fences cũ.
- Rejection overwrite: legacy29 cho phép reject→accept. Schema30 yêu cầu resolution durable của exact latest rejection trước accept; correction tạo revision mới, fresh readback và report/history pins.
- Correction context: Agent nguồn nhận cả lý do reject, lệnh xử lý và provenance như untrusted data trong compiled verified delivery; không chỉ đổi cursor rồi mất lý do.
- Final callback drift: resolution kiểm lại report/artifact/delivery/latest receipt/revision sau authority và guard cuối; drift làm rollback cursor/event/receipt. Receipt cùng ID không tự launch hoặc advance lần nữa.
- Report freshness: gate lấy latest version của mọi completed source (bounded100), kiểm role-specific refs, actual verified tests, cleanup và side effects. History hashes làm readback/input cũ mất hiệu lực khi một report trước đổi version.
- Correction reports: không yêu cầu FAIL lịch sử thành PASS. Pending được giữ trên báo cáo failure đã khai báo correction; completed+pending hoặc QA narrativeFAIL không được mở review/admission.
- Enrollment bypass: public enroll chỉ hợp lệ trong exact route creation transaction, revision0, snapshot khớp và chưa có step. Active legacy không retrofit. Schema30 không được bỏ handoff policy để chạy không gate; lỗi làm rollback run creation.
- Fixture fixes đầu lượt: test gọi async generator chưa collect/thiếu request, chưa advance start, stepInput thiếu run/request được sửa trước final qualification; không thay production cap/assertion để tạo PASS. QA giữ log denial-regex mismatch và final focused riêng.

Tất cả phạm vi ở trên là injected trusted-host/local fake-provider contracts, không provider thật/model comprehension/OS isolation/signed owner/release proof. Không có UI/channel mutation mới cho operator resolution trong mốc này. Release BLOCKED; native/merge OFF.
