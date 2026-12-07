# Phase 6 — Đăng ký thư mục worktree hiện có

Ngày 2026-12-02, branch codex/phase-6-development-studio; tiếp ADR016 và checkpoint review-control688/85. Không đổi baseline yêu cầu. Native/merge tắt, không Phase7/deploy/real-account/network/dependency install.

## Implementation và findings

Đã thêm name-only fixed channel studio:register-worktree và frozen preload method registerWorktree. Main giữ project scope, native directory picker và confirmation; renderer không gửi path/project/root/worktree ID hoặc command. Name dùng cùng strict bounded normalizer của project registration, request canonical theo trường cố định.

Main tạo ID bằng SHA256 của mảng [projectId,requestId]. Current-authorized exact ID/name lookup trước picker trả persisted minimal receipt sau restart hoặc lost reply; cùng request đổi name conflict. Receipt chỉ project/worktree IDs và names, không paths/dev/inode/Gitverified claims. Durable registry có immutable entries; không thêm receipt table/schema migration.

Thư mục chọn phải tồn tại và là strict descendant của registered project; project root, prefix sibling, symlink hoặc sensitive path bị chặn. Host kiểm ownership/mode/canonical path/root/project identity, tất cả old worktrees và selected directory inode đã pin trước confirmation. Max100 worktrees, exact retry vẫn hoạt động ở giới hạn. Không đọc nội dung repository/auth hoặc gọi Git CLI.

Document URL/main-frame/sender/generation/120s/single-flight fencing cho cả picker và confirmation. Cancel không ghi metadata; current permission/directory/list thay đổi thì discard prepared plan. Prepared object dùng một lần. Không await giữa final document check, host identity revalidation và SQLite commit. Navigation sau commit không đổi persisted outcome thành cancellation; lỗi đọc sau commit vẫn cần lookup/reload trước thử lại.

Independent QA-WT09 bắt business failure trước fix: host đã so danh sách cũ, nhưng append khác chen vào trước repository transaction thì candidate vẫn được ghi. Log qa-race-before-fix và hash snapshot giữ nguyên. Đã thêm optional expectedWorktrees snapshot vào repository.register và so danh sách hiện hành bên trong BEGIN IMMEDIATE trước insert. Interleaving test sau fix reject, chỉ giữ parallel winner; không rollback nhầm row của giao dịch khác. Host vẫn kiểm snapshot trước commit và pin filesystem identity; DB CAS không phải atomic filesystem/OS sandbox.

UI thêm form tên/chọn thư mục có sẵn, trạng thái busy/cancel/error/success và persisted list. Current grant/identity bị thu hồi làm project unavailable, loại stale controls; khôi phục cần fresh read. Đã xem hai ảnh actual Electron trước/sau ở1100×760: form/list/message đọc được. Không full accessibility/human dialog qualification.

## Kiểm thử

Developer6 focused +independent9 focused PASS, typecheck PASS; new actual Electron8/8 PASS trước và sau CAS fix. Native dialogs dùng main-only synthetic answers; không chứng minh human owner identity. Negative cases: request injection/foreign frame, strict descendant/symlink/sensitive paths, picker/confirm cancellation/reload/expiry, inode/oldtree/current list changes, atomic insert fault, max100, minimal DTO và idempotent reopen/reordered request.

Developer first default scripts/check.mjs giữ concurrency4/cap60s: build/Ccompile/typecheck và703/703tests PASS,0fail/cancel/skip; Node command57.365s.12modes desktop cũ85checks và mode mới8checks PASS, tổng93/93. Independent fresh copy293sourcefiles và20copied pinned dependency trees không đổi trước/sau chạy. Default build/C/typecheck và703/703tests PASS ngay lượt đầu,0fail/cancel/skip, Node command56.062s; freshbundle và13actualElectron modes93/93PASS. Không fallback/nới cap/concurrency hoặc new cold-start qualification. Dependency copies đối chiếu version/hash/mode/size/link gồm1099regular files+14symlinks, không cold npm ci/tải độc lập/publisher signature proof. Final QA/report/manifest gắn checkpoint riêng. Initial race acceptance failure không xóa hoặc biến thành fixture error.

## Giới hạn và blocker còn lại

Đây là registration metadata cho nested existing directory, không tạo hoặc xác minh actual Git worktree, branch, HEAD, worktree isolation hoặc artifact contents. Không tự chọn worktree cho Git reader/execution; trusted main composition và existing admission gates vẫn quyết định. Không rename/remove/rebind/repair directory identity hoặc project switching; stale immutable registry fail closed, không tự adopt inode mới.

Main configured root grants là quyền hiện hành, không DB tự cấp lại khi restart. Same-UID hostile host/OS race không được giải quyết bằng path checks; signing/OS/credential/native qualification giữ gate riêng. Không quota rotation hoặc provider launch.

Phase6 chưa xong: requirements version/edit, recovery mutation/trusted supervision, các màn hình agents/accounts/roles/rules/workflow/logs/settings và closing acceptance QA còn phải đối chiếu. Các extension role skills/level/office/solo tiếp tục hoãn theo backlog; không tự chuyển Phase7.
