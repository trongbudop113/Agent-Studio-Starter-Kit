# Phase10 — UI cấu hình đội Agent

Ngày 2026-12-13 (Asia/Saigon). Owner-approved implementation scope theo ADR038; UI_CONFIGURATION_LOCAL_QA_COMPLETE sau QA độc lập. Release BLOCKED, native OFF, merge OFF.

## Kết quả triển khai

Màn hình “Cấu hình đội Agent” nối project của cửa sổ, stable role/Agent, account metadata, approved task-skill policy/profile/catalog và skill subset. Analyst/Developer/QC bắt buộc theo purpose, Designer tùy chọn. Preview chỉ đọc; native confirmation lưu phiên bản immutable, có request replay/CAS/reopen. Tài khoản chưa verified/bound có blocker, không tự đăng nhập/bind/launch hoặc thay dữ liệu run hiện có.

SQLite sidecar `team-configuration.sqlite` trong state directory riêng quyền700, file600 và linked-file rejection; không migrate execution journal hoặc lưu credentials/profile refs. Đây là kiểm tra file metadata trong trusted main, không chứng nhận OS sandbox. Chỉ chọn account ID, không gửi profile path/credentials cho renderer. Metadata status không được gọi là kiểm chứng provider trực tiếp.

Saved config được existing TeamUiHost tiêu thụ tại catalog/preview/final create guard: exact Agent/role/current account binding/policy/task-selected skills; stale hoặc không match thì không đưa draft ra UI. Fresh context chứa revision/hash cấu hình; không sửa active run/pins. Scope gồm tạo run local trên approved synthetic host, chưa chạy provider thật. Không có approved host/context/readback thì Team vẫn UNAVAILABLE, không tạo host giả để vượt gate.

## Phát hiện và sửa

- Inventory thiết kế Phase9 chưa cho phép hai module mới; thêm Phase10 generation6 với đúng hai external modules, giữ nguyên scan/evidence Phase9. Current inventory: 62 files, 18 screens, unsupported=[]; actual shared consumer test vẫn giữ assertions cũ và thêm kiểm view mới.
- QA Q10-13 phát hiện nested transaction khi TeamService final guard đọc account/skill metadata. Sửa hai read-only projections dùng transaction hiện tại nếu đang trong journal transaction, standalone vẫn dùng transaction cũ. Không bỏ final freshness check hoặc chuyển writes khỏi atomic route creation. Actual configured create được QA chạy lại.
- Sandbox không chạy được Electron và clang temporary output; thực hiện local QA được phép ngoài sandbox, không tăng cap hoặc gọi account thật. Hai lỗi producer ban đầu (function không clone được, giả định fixture có1run) được sửa bằng explicit primitive return và baseline thực; retained logs không bị đổi thành PASS.

## Kiểm thử và bằng chứng

Developer build/typecheck/full regression trước sửa Q10-13: 1.197 Node/144 files PASS tại `results/developer/regression-final/`; đây là candidate trước runtime read-transaction fix. Sau fix build PASS và 63 affected Node tests PASS tại `results/developer/post-qa-fix-focused.log` (bao gồm4 config tests). Developer actual Electron:8checks PASS tại `results/developer/gui-final/` trước fix read projections. QA current-source đạt build/helpers/typecheck,1.197Node/144files (597+600),13focusedQA và38Electronchecks/4modes (8config+9team+8accounts+13agent-role), không skip/cancel/TODO; được báo độc lập trong [QA report](QA-REPORT.md); không suy kết quả candidate cũ thành full regression current-source.

Retained failures: `results/developer/regression/` sandbox compile denial, `regression-local/` inventory failure, `gui-local/` và `gui-retest/` producer failures; `results/independent/focused-13.log` nested-transaction finding. Transient Electron profiles bị ignore trước khi xét nội dung Git, screenshots/summary/logs giữ lại.

## Giới hạn và công việc còn lại

Đây là UI và configured-host composition metadata, không phải tự provision đội thật. App thiếu account/policy được duyệt hiển thị empty/missing setup; không tạo sample identities hoặc tự approve policy. Authentication/binding management mới, host provisioning, per-task context/readback thật và native/OS enforcement cần phạm vi kiểm chứng tiếp theo. Skill subset cấu hình là lựa chọn dự kiến; existing task policy/context vẫn quyết định admission, không tăng permission hoặc override run đã pin.

Managed backup/restore/rollout cho sidecar chưa qualify; store mới không được gọi là migration execution journal đã đạt. Real-provider/auth/SDK/device/Flutter/API/DB NOT_RUN; không account rotation, ký/notarization, release hoặc merge. Không wholePhase10/production certification hoặc phase tiếp theo được tự mở.

## Changed files

Runtime/backend: packages/database/src/{task-skills,accounts-view,skills}.ts; packages/studio/src/team-configuration-{ui,service}.ts và package exports. Desktop: team-configuration.mjs, team-configuration-view.jsx, main/window/preload/renderer/i18n; shared CSS không đổi. Tests/tooling: tests/team-configuration.test.ts, team-config-desktop-{launch,smoke}.mjs, scripts/team-config-desktop-seed.mjs, test-desktop.py, design-consistency current-scan test; independent tests tại phase10/tests/. Docs: phase10/, README, DECISIONS ADR038, roadmap/epics và .gitignore. `.idea/` giữ nguyên, không đọc hoặc add.
