# Phase 10 — UI cấu hình đội Agent

Owner kích hoạt ngày 2026-12-13 (Asia/Saigon): “Bắt đầu Phase 10: hoàn thiện UI cấu hình đội Agent, nối project, role, skill, policy và tài khoản rồi kiểm thử QA độc lập.” Nhánh `codex/phase-10-team-configuration`. Phase9 local đã được owner đóng và push tại `e86f006adbdfe37a6484e2e43fecf02a6043dc40`.

## Phạm vi và thiết kế

1. Màn hình cấu hình đội dùng warm theme và shared Team panel 16px; VI/EN, keyboard, loading/error/empty/stale và unknown-ACK retry. Project cố định theo cửa sổ đã được main cấp quyền. Ba chức năng analysis/development/qa bắt buộc; design tùy chọn; role/Agent/account/provider không đồng nhất hoặc hardcode theo tên hiển thị.
2. Catalog main đọc metadata registry và published policy/profile/catalog đã duyệt. Không instruction text, profile path, auth token, renderer authority hay automatic sample accounts. Giới hạn 128 role/Agent/policy, tối đa 100 account, 4 thành viên/32 skill. Vượt giới hạn fail closed, không cắt ngầm.
3. Renderer chọn ID/policy hash/skill ID; backend kiểm role-Agent, skill bắt buộc/subset/budget số lượng, purpose và tài khoản. Status là recorded metadata, không live provider verification. Pending auth/active execution/quota/auth pause và account bound Agent khác bị chặn. Unverified/unbound có thể lưu cấu hình nhưng có blocker rõ.
4. Preview chỉ đọc. Native confirmation gắn project/catalog hash/revision; reauthorize sau dialog và trong transaction. Store SQLite metadata riêng `team-configuration.sqlite` dưới private state directory, immutable versions và request receipts/CAS, không đổi journal schema hoặc active run pins/bindings. Không lưu credentials hoặc tự approve policy.
5. Host đã có approved task drafts có thể tiêu thụ saved configuration: exact Agent/role/account binding/policy/task-selected skill set, join/skip Designer theo draft, context pin config revision/hash. Không match/stale thì không có draft khả dụng. Đây là ràng buộc lựa chọn trên host hiện có; không tạo context/readback/session/host từ UI. Main không có trusted TeamUiHost tiếp tục UNAVAILABLE, không tự bật provider hoặc chạy task.
6. Kiểm thử developer và QA độc lập: contract/service/SQLite/IPC/consumer, hồi quy Node và actual Electron. Checkpoint lưu hashes/changed files/evidence; lỗi ban đầu giữ nguyên.

## Acceptance

Q10-01 catalog có project scope, metadata tối thiểu và stable IDs. Q10-02 skill/policy/profile refs đã duyệt. Q10-03 recorded account state không auth giả/credential exposure. Q10-04 preview không side effect. Q10-05 confirm/save/reopen. Q10-06 stale project/role/Agent/account/profile/policy chặn. Q10-07 fixed IPC/document/cancel/busy/timeout. Q10-08 request replay/conflict/CAS. Q10-09 saved config consumer giữ draft/old run/binding bất biến. Q10-10 Electron VI/EN/compact/keyboard/failure/unknown retry và regression. Chi tiết và kết quả tại QA report sau thực thi.

## Gate giữ nguyên

Release BLOCKED; native execution OFF; merge OFF. Không official login/CLI/account tests mới, install, policy publication, level thresholds, binding/rebinding, execution launch, managed rollout, ký/notarization/deploy/merge. Flutter SDK/device/app/API/DB thật NOT_RUN; owner chưa có project test. Không gọi metadata configuration là đội Agent thật đã vận hành hoặc whole Phase10 production qualification. Host provisioning/real execution thuộc công việc tiếp theo, không được báo PASS từ fixture.
