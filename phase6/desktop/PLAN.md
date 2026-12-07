# Phase 6 — Desktop Electron/React chỉ đọc

Phạm vi được tiếp tục từ ADR016 và checkpoint502. Native/merge tắt; không mở Phase7, đăng nhập, provider thật hoặc Git mutation.

1. Pin Electron45.5.0, React/ReactDOM19.3.1, esbuild0.28.2 trong workspace/lock. Cài npm với HOME/config trống, bỏ install scripts. Tải binary macOS arm64 từ release Electron chính thức và đối chiếu SHA256 trước giải nén.
2. Main giữ journal/project authority. Private nonpersistent session, sandbox/contextIsolation/webSecurity bật, Node renderer tắt. Chỉ GET ba asset cố định qua custom protocol; CSP và session mặc định chặn mạng, permissions, navigation, popup, webview và download.
3. IPC studio:read kiểm đúng webContents/mainFrame/document URL trước decode2048byte và read service. Preload CJS chỉ expose read, validate DTO hai chiều. React chỉ hiển thị trạng thái lưu và gate native/merge; loading/error/empty rõ ràng.
4. Kiểm policy âm tính, chạy toàn bộ regression, actual Electron journal→IPC→React và capturePage. Independent QA chạy fresh source copy/build, ghi provenance dependency reuse và các lần FAIL.
5. Lập checkpoint nối phase6/results/checkpoint.json. Mốc này chưa đóng toàn Phase6: project/worktree registry, approval/operator UI có kiểm soát và Git read/review cần mốc riêng.
