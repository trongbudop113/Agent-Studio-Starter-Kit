# Phase 6 — Đăng ký project từ desktop

Tiếp tục checkpoint Git diff598, theo phạm vi Phase6 đã được owner duyệt. Native provider và merge tắt, chưa Phase7. Các extension skills/level/office/solo giữ trong backlog hoãn.

1. Renderer chỉ gửi requestId và tên bounded qua fixed studio:register-project; không path, root, project selector, command hoặc worktree. Bridge snapshot/validate/freeze và redaction.
2. Main xác minh đúng owner window/main frame/document, current root grant và project chưa đăng ký. Một dialog operation tại một thời điểm, expiry120s; navigation/reload/process loss làm yêu cầu cũ stale sau mỗi await.
3. Electron native directory picker + confirmation tên/path chính xác. Picker không cấp root; path phải được main admission chấp nhận trước xác nhận.
4. Prepared registration giữ root/project/worktree identity trước confirmation, single-use synchronous commit revalidate current identities/permissions và atomic DB registration. Không overwrite/rebind hoặc tự cấp quyền execution/Git.
5. UI lưu metadata rồi đọc lại authoritative state. QA độc lập kiểm cancellation/foreign/await fences/inode/root/persistence; actual Electron IPC/UI với main-only synthetic dialog answers phải ghi rõ không native human/owner authentication proof.

Giới hạn harness Node tests về concurrency4 để giảm tải đồng thời; timeout60s command và production helper/global deadlines không đổi. Failure lịch sử598 vẫn lưu, chưa chứng minh nguyên nhân.
