# Phase 3 — Export/backup và retention có kiểm chứng

Tiếp scope ADR012 theo owner “tiếp theo”. Không Phase4 hoặc real provider enablement.

1. Export đúng checkpoint mới nhất đã verified; JSON bundle schema allowlist, chỉ context/manifest và artifact được chọn rõ + requirements/diff bắt buộc. Không recursive copy DB/profile/auth/config/locks hoặc binding/account metadata.
2. Backup file create-exclusive, fsync file/directory, private/canonical path; trả digest để caller giữ ngoài bundle. Verify/import cần expected digest, scope/hash/schema/artifact allowlist và size bounds. Không archive extraction/path traversal.
3. Restore vào thư mục sạch read-only portable snapshot, không tạo execution/claim/account/auth hoặc tự chạy side effects; copied original claim không được reset bằng import. Adoption vào execution DB cần luồng authority/reconciliation riêng, chưa bật ở mốc này.
4. Retention metadata plan + approved archive transaction: giữ latest N và mọi checkpoint có recovery claim. Plan hash phải khớp trước mutation; immutable history/artifacts vẫn giữ, không physical purge/GC hoặc tự xóa lúc startup. Đây là archive bookkeeping reversible trong tương lai, không destructive file deletion.
5. Tests secret-shaped extras/fake auth files outside selected artifacts, corruption/expected-digest/scope/name/size/private paths, clean restore+reopen; retention latest/claims/stale plans/two connections/migration. Independent QA/checkpoint, no real secrets/account/network/model.
