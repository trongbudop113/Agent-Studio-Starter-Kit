# Phase 6 — Bounded Git helper startup retry

Tiếp tục qualified operator checkpoint661/77. Evidence trước có actual first-helper500ms timeout, warm retry thành công; không sửa hoặc xóa kết quả đó. Native/merge/operator production enablement không đổi.

1. Chỉ reader instance's first physical spawn attempt đủ điều kiện cho tối đa một retry. Eligibility tiêu thụ trước spawn, không reset ở request/review/diff tiếp theo, không global cache hoặc constructor option do renderer chọn.
2. Chỉ exact ETIMEDOUT + statusnull + SIGTERM + stdout/stderr là Buffer hiện hữu, đều0bytes. Node spawnSync đã trả về sau process closure. Partial/missing/string buffers, exit2/3, ENOBUFS, signal/error khác không retry.
3. Trước retry revalidate current root/project/selected-worktree và helper FD/hash/dev/inode/size/mtime/ctime. Same immutable args/request; không reprepare authority mới hoặc fallback từ security denial.
4. Giữ500ms/lần,2s tổng,84physicalcalls,16MiB và object/pack/text bounds. Retry và revalidation dùng cùng timer/counters; hết budget không spawn. Sau final identity check cũng kiểm deadline trước return. Không out-of-budget executable warm-up.
5. Deterministic negative tests với process-only builtin/clock interception, actual first-use5privatehelper paths/inodes và concurrency4 full default check/77Electron regression. Giữ mọi failure và ghi rõ finite samples không chứng minh OS rootcause hoặc universal cold-start reliability.
