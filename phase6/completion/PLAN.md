# Phase 6 — Đợt hoàn thiện và đóng E07

Ngày 2026-12-04. Owner yêu cầu hoàn thiện toàn Phase6 rồi tiếp Phase7; không tách tiếp thành các gate tự đặt. Branch codex/phase-6-development-studio. Baseline checkpoint rule-lifecycle-ui cd1212aecdd6d6be1392e0e50a9780a0f77f5a7bc8c0dbff4c6bc9b4efea34f0; 30 tài liệu yêu cầu không đổi.

Đối chiếu yêu cầu gốc tại ACCEPTANCE.md: hoàn thiện Dashboard/status/last-read, sidebar Projects/Tasks/Workflows/Logs/Settings, visual node/edge workflow editor kiểm graph trước controlled publish, recovery dialog metadata/validation/missing data/confirmation availability, VI/EN labels và system states. Reuse các panel project/task/account/Agent/Role/rules/Git đã QA.

Workflow publication dùng validator/repository hiện có, guarded private adapter trong outer IMMEDIATE transaction và schema22 immutable receipt. Version/baseHash/active catalog/plan CAS, main authorization mặc định unavailable, exact native confirmation và document/root/singleflight/expiry fences. Không đổi run đã pin; task mới chọn version đã publish; không auto launch.

Dashboard/Logs/Recovery là bounded project-scoped projections, không raw diagnostics/approval refs hoặc auth store. Timestamp là thời điểm đọc; source event/checkpoint timestamp không có thì ghi unknown, không dựng số tuổi. Recovery confirmation disabled nếu thiếu trusted supervisor, native restore chưa verified. Settings hiển thị cấu hình main thực tế, không toggle quyền từ renderer. i18n chỉ nhãn/trạng thái hệ thống, không dịch requirements/rule/artifact literal.

Chạy một đợt QA đóng phase: focused, build/typecheck/C/default full suite, tất cả actual Electron modes, fresh isolated independent source/dependency copy, acceptance matrix và hash-bound checkpoint. Giữ source-conversion/fixture corrections và superseded/failure evidence, không tăng cap để chốt.

Không tự thêm requirements editor, universal cold-start/rootcause hoặc generic artifact verifier làm E07 blocker. Các kiểm chứng native/live account/OS/credential/real owner/Git/release giữ gate riêng theo ADR013–016 và Phase7; không đổi thành PASS. Phase8 skill/level/office/solo vẫn planned.
