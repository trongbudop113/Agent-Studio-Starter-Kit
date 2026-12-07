# Phase 2 — Account, role, agent và binding registry

Owner phê duyệt “tiếp phase 2”, ngày 2026-11-28. Nhánh codex/phase-2-registry. Tiếp nối checkpoint Phase 1 integration; không đổi kết quả lịch sử.

1. SQLite registry cùng DB/journal để bind/unbind và execution admission được kiểm trong BEGIN IMMEDIATE; không dùng check ở memory thay transaction. Migration v1→v2 bảo toàn lịch sử.
2. Account UUID độc lập provider/profile reference; label/status metadata allowlist, không credential payload. Role/agent UUID, revision optimistic, archive thay hard delete; thêm Designer bằng dữ liệu.
3. Một binding active mỗi agent và mỗi account (profile có single-writer admission). Rebind/unbind/archive bị chặn khi có execution running, kể cả lease hết hạn chưa reconcile. Quota pause chặn đổi binding/account, không auto retry hoặc gỡ pause.
4. Managed DB bật gate binding bền vững; reopen không thể tắt gate bằng journal constructor cũ. Execution validate account/provider/profile/binding/agent trong cùng transaction, pin role revision/name vào execution snapshot; đổi tên role không đổi snapshot cũ.
5. Account manager chỉ gọi auth/status qua injected provider registry khi người dùng yêu cầu. Execution resolve binding từ DB, không nhận account/profile override. Không gọi logout không được SDK hỗ trợ; disable/archive là local metadata, không nói đã đăng xuất remote.
6. Tests CRUD/revision/restart/migration, hai connection/process tranh binding/admission, đổi role động khi run đang tồn tại, history, quota bypass và fake/Codex fixture integration. QA độc lập và checkpoint; không model/network/auth thật.

Không UI/Electron, workflow versioning, memory/portable recovery Phase 3, provider enablement, Claude, merge/deploy hoặc hard delete. Provider thật mặc định disabled, sandbox unknown vẫn chặn untrusted. Những giới hạn Phase 1 về async cleanup/local cancel được giữ.
