# QA thiết kế độc lập — managed preview install lifecycle

Baseline: checkpoint runtime-hardening `00864d6b9ec486dcbda51ff1d4596d471ab97d439c5ffd87cb5f01ae6e73e4bc`, immutable. Native/merge OFF. Gate quiescence/schema là công việc có sẵn trong RELEASE-CHECKLIST, không phải yêu cầu mới để kéo dài phase. Phạm vi này là managed UI process và recorded execution gate, không production worker supervisor, OS sandbox hay migration schema mới.

## Kiến trúc tối thiểu phù hợp

Control DB riêng dùng SQLite DELETE journal, không chuyển legacy install.sqlite WAL. Managed app giữ SHARED read transaction thực sự có SELECT suốt lifetime; installer BEGIN EXCLUSIVE trước pointer/state mutation. Busy/unknown fail-closed, không auto-kill, không tin PID file hoặc lease hết hạn. Guard phải có trước mở external execution journal, giữ đến process exit; kernel giải phóng lock khi crash.

Bootstrap managed bắt buộc derive installroot/generation/digest từ vị trí canonical versions/<digest>/App.app và control pointer, xác minh inode/path/current generation. Optional env không thể bỏ qua guard. Standalone preview là phạm vi riêng, không được managed installer promote artifact thiếu bootstrap/protocol tương thích. APP_STUDIO_STATE_DIR khác bound state phải bị từ chối, không silent override.

App process lock không chứng minh external worker đã dừng. Installer đọc đúng state đã bind, từ chối running/unknown execution hoặc chưa có trusted reconciliation; native vẫn tắt. Crash của app trống có thể giải phóng lock, nhưng crash với recorded unknown worker không tự cho update.

Schema compatibility hiện chỉ 22. Future/older/không đọc được schema phải bị từ chối trước PRAGMA write, create hoặc migration. Không thiết kế migration23 để giả đáp ứng gate. Existing journal phải giữ bytes/data khi refused; fresh-state creation chỉ khi explicit contract cho phép và directory/scope đã qualify.

Artifact-only validation dùng expected digest tin cậy bên ngoài, exact tree/payload/ASAR/header/helper/fuse/signature và protocol/schema compatibility. Stored SBOM/sourceSnapshot chỉ là recorded provenance: không đọc package-supplied host paths hoặc bắt rollback phải khớp current workspace. Không biến historical digest thành publisher attestation.

## Matrix QA cần thực hiện

- App thật giữ lock: update và rollback BUSY, pointer/state không đổi; startup bị chặn khi updater giữ exclusive.
- Hai updater cạnh tranh: một commit; stale generation/request conflict không được promote.
- SIGKILL app trống: lock tự release; không PID trust hoặc force kill trong installer. Recorded running/unknown worker vẫn BLOCKED.
- Kill updater trước commit: old pointer còn nguyên và rollback journal phục hồi đúng; staging orphan không thành current.
- Managed direct launch thiếu/malformed context, wrong executable version path, wrong state path, root/inode replacement hoặc symlink/sidecar alias: reject trước execution-journal write.
- Unsupported schema23 và older schema: mode/hash/marker không đổi. Current core regression được tái hiện riêng dưới đây.
- Managed install/update/rollback qua hardened ASAR thật, giữ journal/context/rule pins; rollback lịch sử sau unrelated source edit không đọc current source refs.
- Exact artifact tamper, unsupported managed protocol, invalid signature/fuse policy và native-enabled manifest đều reject.

## Finding đã tái hiện

QA-MI01, synthetic schema23 + journal_mode DELETE: SQLiteExecutionJournal ném UNSUPPORTED_JOURNAL_SCHEMA nhưng đã đổi mode sang WAL. Log `results/qa-schema-before-fix.log`; expected delete, actual wal. Không credential/production data. Cần check user_version trước PRAGMA cấu hình gây mutation; focused regression giữ trong tests/qa-managed-schema.test.ts.

Chưa chạy heavy QA hoặc tự gọi phần này production/release PASS. External Developer ID/notarization/Gatekeeper, provider/native/isolation/authority và release approval vẫn có gate riêng; không thay approved requirements hoặc mở Phase 8.
