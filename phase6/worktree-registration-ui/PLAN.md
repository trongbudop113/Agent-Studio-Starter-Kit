# Phase 6 — Đăng ký thư mục worktree hiện có

Tiếp checkpoint review-control688/85; owner đã cho tiếp tục Phase6, ADR016 không đổi. Nhánh codex/phase-6-development-studio, native và merge tắt; không Phase7 hoặc real-provider/auth/deploy.

Phạm vi FR04: name-only fixed IPC, main-owned folder picker và confirmation, strict descendant của registered project, owner/permission/symlink/dev/inode checks. Chỉ lưu metadata cho thư mục có sẵn, không Git CLI/create/isolation verification hoặc execution grant. Không remove/rebind/delete/switch project.

Request ID tạo stable worktree ID từ project+request bằng SHA256. Exact retry sau restart/current grant trả existing minimal receipt không picker; cùng request đổi name conflict. Renderer không chọn directory path, root, project ID, worktree ID hoặc command.

Pin selected directory trước native confirmation; kiểm lại current project/root/all existing trees và immutable list snapshot trước commit. List CAS phải kiểm trong BEGIN IMMEDIATE transaction để chặn append đồng thời ở khoảng giữa host check và repository insert. Giữ atomic rollback/max100; không sửa schema19 hoặc C helper/check harness.

Fencing document/frame/URL/generation/120s/single-flight và cancellation ở cả hai dialogs. UI name form, states và persistent list; unavailable khi grant/identity thay đổi. Test focused/negative/persistence/atomicity +actual Electron và full regression, independent copy QA/report/checkpoint. Giữ logs failure, không đánh dấu chưa chạy là PASS.
