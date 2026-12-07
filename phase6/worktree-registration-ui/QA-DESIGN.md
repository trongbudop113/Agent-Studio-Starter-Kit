# Thiết kế QA độc lập — đăng ký thư mục worktree

Reviewer `/root/phase5_gate_review`, ngày 2026-12-02. Review trước implementation, không sửa business code. Chưa có kết quả test candidate mới.

Baseline review-control checkpoint được kiểm tra: 30 requirements, 507 source hashes, 195 artifacts và predecessor khớp. Checkpoint SHA256 `57c075bbfc2db810488a715ba243dcf442b2f69ecad7abf53b48f6aadad3e76f`.

## Phạm vi phù hợp

Theo FR-04 trong docs/03 và Projects UI trong docs/06, có thể đăng ký thư mục đã tồn tại lồng trong registered project với native picker và confirmation. Không tạo/xóa/rebind worktree; không Git CLI, checkout, branch, HEAD/config/workingtree read hoặc chứng minh đây là Git worktree. Tính đúng metadata là một phần Phase 6, không đóng toàn bộ phase hoặc mở native/merge.

## Ràng buộc thiết kế

Fixed IPC chỉ nhận bounded requestId/name, canonical snapshot; không nhận path/root/projectId/worktreeId/commands. Main giữ project authority và suy ra durable ID từ project + requestId. Native picker bind owner window, chỉ chọn existing directory. Selected directory phải là strict descendant của project, không project root hoặc sibling prefix; existing host/repo hiện cho equality nên luồng mới cần enforce điều kiện chặt này.

Trước picker và sau mọi await, xác minh current document/generation/expiry/window và registered project/root cùng tất cả existing worktree identities. Pin selected path/device/inode trước confirmation, kiểm tra lại ngay trước append transaction. Không tự tạo root grant từ DB/renderer. Parent path, symlink, permission, sensitive components và path replacement phải fail closed theo host metadata policy.

Lookup durable ID trước picker: exact same project/requestId/name/current grant trả original registration không mở lại dialog. Same ID khác name phải conflict; path/ID khác không được overwrite existing rows. New attempt cần new requestId. ID/request correlation không phải owner proof. Atomic repository append giữ nguyên project và existing worktrees; duplicate ID/path/limit/fault rollback không partial rows.

Native confirmation hiển thị exact selected directory/name nhưng response/UI chỉ có bounded IDs/names, không absolute path/dev/inode. Confirmation không attest Git hoặc quyền OS execution. Cancel trước commit không ghi; navigation sau commit không biến outcome thành CANCELLED. Nếu view sau commit bị lỗi, retry theo durable identity phải phục hồi outcome hoặc báo unavailable/conflict rõ ràng, không tự đăng ký lần hai.

## Negative matrix

- Renderer extra path/root/projectId/id/command; malformed name/control chars/oversized request; foreign window/subframe hoặc forged response authority.
- Unregistered project/revoked root trước picker; existing unrelated worktree symlink/deleted/replaced/mode drift; path equality/project sibling/outside/root/sensitive component; symlink ancestor và selected inode bị thay trong confirmation.
- Reload cùng URL qua picker hoặc confirmation, expiry, closed window, simultaneous requests, cancel cả hai giai đoạn; final synchronous lifetime/grant check trước commit.
- Exact retry/lost response/reopen không gọi picker/confirmation lại; reversed key order không conflict; same requestId khác name conflict; same path khác ID conflict; cross-project durable-ID scope.
- SQL fault và 100-worktree bound; append concurrent/new metadata không mất registrations; no mutation existing project/name/path; postcommit read failure/reload không báo cancelled sai.
- Strict response schema/frozen copy/correlation/no filesystem path leak/no Git/native/merge claim; actual Electron empty/loading/error/registered/unavailable và keyboard access. Injected dialog fixtures không qualification native human consent.

Chỉ chạy full regression và actual Electron sau rootDONE/source freeze; giữ mọi FAIL evidence, source/dependency provenance và final checkpoint/independent QA. Không tăng timeout, thay yêu cầu hoặc sửa production trong vai trò QA.
