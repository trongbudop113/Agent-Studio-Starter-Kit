# Phase 6 — Desktop Electron/React chỉ đọc

Đã xây desktop shell theo ADR001/016 trên branch codex/phase-6-development-studio. Native và merge vẫn tắt. Không gọi CLI/model, đăng nhập, đọc token, dùng dữ liệu production, deploy hoặc mở Phase7.

## Triển khai và phát hiện kỹ thuật

apps/desktop chứa main/window/policy, sandbox preload và React renderer. Main dùng SQLiteExecutionJournal/StudioReadService hiện có với project từ cấu hình host; renderer không có lựa chọn project authority hoặc write route. Cấu hình APP_STUDIO_STATE_DIR phải là đường dẫn tuyệt đối/private hợp lệ; APP_STUDIO_PROJECT_ID mặc định local-project. Chưa có project registry hoặc UI tạo/chuyển project.

Mỗi cửa sổ được tạo với session riêng không persistent, sandbox/contextIsolation/webSecurity bật và Node integration tắt. Custom protocol chỉ cho GET đúng ba URL asset; không nối path từ renderer. File asset phải regular, không symlink, bounded4MiB. CSP default-none và session filter chặn kết nối ngoài; permissions request/check đều deny. Navigation/frame navigation/redirect/webview/popup/download bị chặn trước khi cấp quyền. Handler chỉ cho đúng webContents và mainFrame với document URL chính xác, trước decode và journal access. Payload JSON tối đa2048 UTF8byte; lỗi fixed/redacted.

Preload được bundle CJS cho sandbox; bundle chỉ require('electron'), các runtime SDK không cần thiết đã tree-shake. Bridge chỉ expose read và giữ validation hai chiều của mốc502. Renderer bundle chỉ React/ReactDOM/scheduler và source JSX, không Node/database/workspace runtime. UI hiển thị run/workflow/version/node/cursor/QA count, detail project/revision, trạng thái loading/error/empty. Không biểu diễn cursor là liveness hoặc phần trăm tiến độ.

Chính sách áp dụng theo [Electron security](https://www.electronjs.org/docs/latest/tutorial/security), [context isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation), [IPC](https://www.electronjs.org/docs/latest/tutorial/ipc) và [React createRoot](https://react.dev/reference/react-dom/client/createRoot). Runtime assertions kiểm các flag và Node absence; đây không phải chứng nhận toàn OS sandbox hoặc authority của owner.

## Dependency và cách chạy

Electron45.5.0, React/ReactDOM19.3.1 và esbuild0.28.2 pin trong package-lock.json. Dependency npm được cài bằng npm11.6.2 bootstrap đã pin/integrity-check, HOME/config trống, --ignore-scripts --no-audit --no-fund. Binary Electron tải từ release chính thức, SHA256 khớp SHASUMS256.txt; evidence results/electron-install.json. Không tuyên bố publisher-signature/notarization hoặc cold-install QA nếu chỉ reuse cây đã cài.

Trên macOS arm64 với Node24: python3 scripts/install-desktop-dev.py để cài dev bằng network đã cho phép; node node_modules/typescript/lib/tsc.js -b; node scripts/build-desktop.mjs; node_modules/.bin/electron apps/desktop/main.mjs. Có thể đặt APP_STUDIO_STATE_DIR và APP_STUDIO_PROJECT_ID từ trusted host. Lệnh khởi động app cần quyền filesystem phù hợp; không dùng auth/profile thật trong integration.

Regression: node scripts/check.mjs phase6/desktop/results/developer. Actual integration: python3 scripts/test-desktop.py <output-directory>. Harness dùng fixture journal, HOME/profile riêng và Electron sandbox bật; không thêm debug IPC vào app. Main-process fixture executeJavaScript và controlled IPC latency phục vụ QA, không expose cho renderer production.

## Kiểm thử và các lần sửa

Developer regression build/typecheck và506/506tests PASS,0fail/cancel/skip:502baseline+4independent policy negatives. Actual Electron45.5.0/Node24.22.3 integration10checks PASS tại results/developer-runtime-visual/summary.json. Ảnh workflow/loading/error/empty được capturePage và kiểm trực quan. Independent final QA và checkpoint được ghi riêng tại QA-REPORT.md và results/checkpoint.json sau khi reviewer hoàn tất.

Source review bắt copy 'gần nhất' sai vì listRuns sắp run_id, đã sửa thành 'Tối đa100 lượt'. Actual startup lần đầu timeout do chờ app.ready trong top-level module; chuyển sang readiness callback/async fixture không chặn module initialization. Electron --version probe PASS; giữ evidence timeout/probe. Hai assertion test CSP sai ban đầu (cho rằng frame không tồn tại hoặc URL sẽ khác target khi bị chặn); sửa kiểm actual securitypolicyviolation và did-fail-load ERR_BLOCKED_BY_CSP. Navigation test cần nghe will-frame-navigate vì policy đã chặn trước will-navigate. Không hạ sandbox hoặc mở quyền để đổi FAIL thành PASS. Visual QA còn phát hiện capturePage có thể lấy frame cũ dù DOM assertion đúng; thêm chờ hai animation frames và100ms trước capture, chạy lại riêng integration10checks và kiểm ảnh cuối tại results/developer-runtime-visual.

Runner yêu cầu summary PASS cùng exit0: một lần app thoát khi fixture chuyển cửa sổ đã phát hiện exit0 không đủ evidence. Fixture giữ window-all-closed listener; final10checks chạy đủ. Các log FAIL giữ nguyên dưới results/developer-runtime-*; profile/cache/empty fixtureDB là transient và được gitignore, không là deliverable.

## Giới hạn, rủi ro và bước tiếp

Chỉ chứng minh trên macOS arm64/Node24, chưa packaging, Windows/Linux hoặc release hardening. Trusted host hiện chọn project bằng config; chưa authenticated project/worktree registry. Chỉ có workflow read view, chưa task dashboard đầy đủ hoặc approval/operator actions. Một owner window/IPC registration mỗi app; multiwindow cần thiết kế lifecycle riêng. Asset service cấm symlink cuối file; distribution integrity và filesystem access của main vẫn thuộc trusted host.

Read service không gây mutation workflow; journal initialization hiện vẫn mở SQLite/migration theo backend sẵn có, không phải OS-level read-only DB handle. Permissions và CSP ở desktop không thay cho sandbox CLI/tool enforcement. Native tokenizer/CLI/credential/real-provider/owner/Git gates vẫn giữ riêng và native/merge tắt. Chưa blocker cho milestone read-only khi QA độc lập đạt; các giới hạn trên không được gọi là whole Phase6 PASS.

Bước tiếp: project/worktree registration và read view dựa dữ liệu thật, với path validation và permission boundary tại main; sau đó approval/operator UI và Git read/review theo milestone/QA riêng. Không tự mở mutation hoặc phase tiếp theo.
