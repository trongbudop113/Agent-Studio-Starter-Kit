# Phase 6 — Đăng ký project/worktree tại main

Tiếp tục ADR016 từ checkpoint desktop506. Phạm vi FR04 là đăng ký thư mục hiện có và view chỉ đọc; không tạo/xác minh Git worktree, không cấp quyền thực thi, không mutation IPC. Native/merge tắt.

1. Thêm schema18 với project/worktree registration bất biến, exact retry idempotent, batch transactional và kiểm scope/unique/giới hạn. Migration giữ workflow/schema17 và lịch sử hiện có.
2. Tách StudioProjectHost vào main-only package subpath. Main cấu hình danh sách root được cho phép hiện tại; kiểm đường dẫn tuyệt đối/canonical, mọi ancestor không symlink, owner/mode trong root và device/inode đã pin. Không đọc nội dung repository hoặc credential.
3. Kiểm lại mỗi read; project đã đăng ký nhưng grant bị thu hồi, path bị đổi hoặc mất quyền phải unavailable và chặn workflow read. Không fallback legacy. Unregistered chỉ xem metadata, chưa có filesystem permission.
4. Nối read-kind project vào fixed IPC/bridge, DTO chỉ ID/tên/trạng thái và worktree ID/tên. UI phản ánh registered/unregistered/unavailable/error rõ ràng, xóa rows cũ khi bị chặn.
5. Kiểm persistence/migration/transaction rollback, path/root/inode/symlink/permissions, cross-project và DTO. Chạy regression, Electron thật, independent isolated QA, visual review và checkpoint.

Mốc sau: project/task views rộng hơn, approval/operator UI và Git read/review tooling theo QA riêng. Không mở Phase7/release.
