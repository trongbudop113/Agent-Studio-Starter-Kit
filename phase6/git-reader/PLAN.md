# Phase 6 — Descriptor-based Git object acquisition

Tiếp tục yêu cầu owner “xử lý tiếp luôn”, từ checkpoint547. Gỡ blocker hẹp của acquisition loose commit/tree objects bằng trusted helper dùng openat; không sửa historical sandbox probe BLOCKED hoặc gọi đây là general OS sandbox. Native provider/merge vẫn tắt.

1. Helper C chỉ đọc đúng object OID40hex qua descriptor walk từ /, kiểm expected root/project device/inode, O_DIRECTORY/O_NOFOLLOW/O_NONBLOCK và owner/mode. .git/objects/fanout phải directory thật; object regular/nlink1/owner/mode/size đúng, kiểm trước/sau đọc, không output trước khi validate xong.
2. Host helper là application code ngoài toàn approved root. Kiểm canonical trusted ancestors, binary/manifest descriptor metadata và hash; không nhận executable/path/hash từ renderer. Xác định rõ trusted-host assumption, không gọi pre/post hash là atomic exec pin.
3. Acquisition bounded theo OID commit/tree đã kiểm checksum, global time/byte/object/traversal caps. Không đọc config/refs/hooks/alternates hoặc follow blob/symlink/submodule entries. Parser snapshot cũ kiểm lại kết quả acquisition.
4. Main opt-in bằng APP_STUDIO_GIT_BASE_COMMIT với current registered project grant; không có base giữ reader tắt. Nguồn none/memory/repository hiển thị rõ, all blob/artifact/workingtree/merge verification flags vẫn false. Revision/project gate kiểm lại trước trả kết quả.
5. Adversarial tests gồm symlink/hardlink/FIFO/oversize, sai root/project identity, helper overlap/hash/mode, revoke,80race attempts và proposal drift. Actual repository→helper→main→IPC→UI, restart và regression. Independent fresh C/TS/desktop build, QA/checkpoint trước chuyển mốc UI tiếp theo.

Còn lại sau mốc: packed/linked-worktree acquisition, content diff/artifact proof, project/task management và operator UI; không mặc nhiên wholePhase6/Phase7/release.
