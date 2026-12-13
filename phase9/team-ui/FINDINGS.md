# Findings — Phase 9.4 UI skill / handoff

Cập nhật 2026-12-12. Release bị chặn; native và merge tắt.

## Quyết định kỹ thuật

- Chọn bộ skill được duyệt theo từng role trong draft do main sở hữu. Renderer chỉ gửi draft/option ID và hash;
  không được gửi context, policy, permissions, Agent khác hoặc bỏ skill bắt buộc. Preview đọc nội dung context thật,
  catalog/profile/policy và giải thích selected/skipped/evaluation. Tạo fresh run có pins bất biến; không tự launch.
- Schema không đổi. Journal cần opt-in taskSkills/teamRoutes/handoffs; kiểm chứng tích hợp dùng schema29 có reports.
  Default22/devsolo25/managed không tự mở tính năng. Provider/account/role/Agent tiếp tục độc lập.
- Accept dùng port readback main, bỏ expectedReadback trước khi gửi packet. Port trả đúng Agent, readOnly và audit
  sessionRef không chứa credential; backend so với goal/criteria/pins hiện tại. Đây là trusted host contract,
  không chứng minh model hiểu hoặc read-only OS enforcement trên provider thật.
- Session metadata là optional field của durable handoff decision, không đổi DDL hoặc nâng schema. Receipt lịch sử
  kiểm hash/static links; đọc ACK không renew current artifact/admission authorization và không gọi port lần hai.
- Reject lưu receipt, chặn admission; sau3 lần cần owner xử lý. Nút reject không tự reroute/launch correction worker.
  QA-failed/requirements-conflict của source execution đi theo graph đã pin, có E2E riêng. Recipient=null là owner
  review tách biệt, không giả Agent/owner identity, không phê duyệt merge.

## Lỗi do QA tìm và sửa

1. DTO từng nhận available với criteria/artifacts rỗng, hoặc role preview thiếu requirements context.
   Đã kiểm coverage, purpose, mandatory selection và đủ4 context cho Designer; giữ log FAIL trước sửa.
2. operationHash từng phụ thuộc thứ tự property JSON. Request và per-role Choice nay canonical rõ từng field,
   cùng requestID/nội dung reorder đọc lại được durable receipt.
3. Context reader bị đổi trong enrollment authority callback từng vẫn commit run cũ. Backend nay kiểm lại
   taskSkills.inspect +route integrity bên trong transaction sau các callback; stale source rollback toàn create.
4. Lifecycle mới vượt ngưỡng listener mặc định của cửa sổ. Dùng một relay WeakMap cho Team và Review; giữ đủ
   navigation/in-page/crash/destroy/closed fences, không tăng limit hoặc bỏ kiểm tra. Có invariant test và hồi quy.
5. Catalog effect từng xóa preview vừa click sau refresh. Không reset request mới từ effect đồng bộ lựa chọn;
   refresh vẫn bỏ plan cũ, giữ option hợp lệ và khóa lựa chọn không còn trong catalog.

## Kiểm thử và tooling

- Root E2E đã chạy9case (hai nhánh3/4role, QA fail→fix→retest, third QA pause, ACK/reopen, quota/auth/cancel,
  lifecycle relay). Quota/auth là event từ adapter giả; cancel dùng coordinator.cancel thật trên fake stream.
- UI team9case: actual renderer/preload/main/core/journal; 3/4role previews, native cancel/duplicate,
  stale context rollback, Promise ACK giữ thật và retry cùngID, reject/admission, wrong readback,
  4role+QA repair, owner gate, compactEnglish/padding16. Stale chờ16s thực và Enter/Tab qua CDP.
- Timeout ACK UI120000ms được mapping150ms trong renderer fixture để kiểm Promise-never-settle trong GUI cap50s;
  không claim đã chờ120s thực, không thay deadline production hoặc main120s guard.
- Giữ các FAIL fixture: raw JS trả function gây clone error; const el ở global bị redeclare khi nhập reason lần2;
  artifact được sort theo UUID nên assertion vào first pre không xác định; evidence fixtures dùng decision/evidence
  shape không đúng (thay vì thay business code, đã sửa fixture theo actual-state routing và valid ref IDs).
- GUI instrumentation bọc chính handler được window đăng ký, không tạo handler/lifecycle listener thứ hai.
- Supplemental design-correction E2E chạy8step: QA requirements-conflict→Analyst→Designer review→Dev→QA, reports8,
  cùng mục tiêu và QA verified. Nhóm này ghi riêng, không cộng vào tổng Node mặc định.

## Rủi ro / gate giữ nguyên

Readback thực/model comprehension, external permissions/OS/supervisor, real owner/Git, managed migration/backup/
update/rollback và ký/notarization/release còn gate riêng. Correction sau user reject cần owner resolution, không
ngầm sửa active graph. Không cài skill/provider, tải mạng, đăng nhập, xoay account hoặc đổi ngưỡng level mặc định.
Không dùng PASS fake-provider để tuyên bố toàn P9-01–22 hoặc whole Phase9 đã hoàn tất.

## Finalqualification — GUI-only readiness amendment

Full Node1084/130 đã PASS với source đóng băng, rồi21legacy177 và reports13 PASS. Team GUI gặp timeout ở
preview sau keyboardrefresh. Fixture cũ có thể nhận trạng thái ready cũ rồi gọi click khi preview vẫn disabled.
Chỉ sửa tests/team-desktop-smoke.mjs: đếm actual catalog IPC sau Enter và đợi preview enabled trước click;
giữ mọi assertion,16s stalewait,50s GUIcap và production/Node*.test nguyên vẹn. Original exact event ordering
không được khẳng định từ timeout; đây là readiness guard để loại bỏ click quá sớm trong fixture.

Before/after producer bytes+SHA/mode tại results/team-producer-readiness-amendment; FAIL được chuyển nguyên
sang developer-team-before-readiness-amendment. Final team9 đã PASS trên amendedproducer. QA snapshot484inputs
trước amendment nên final qualification phải ghi staged source change đúng1producer; không gán allsource unchanged
trong cảlượt. Không lặp Node vì producer không được Node test/production import; mọi input còn lại được so hash.
