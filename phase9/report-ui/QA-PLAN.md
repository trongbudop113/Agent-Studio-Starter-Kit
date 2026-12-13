# QA độc lập — Phase 9.3B reports API/IPC/UI

Ngày 2026-12-11 (Asia/Saigon), reviewer `/root/phase93b_qa`.
Trạng thái: PLANNED, chưa có kết quả PASS. Release BLOCKED; native/merge OFF.

## Phạm vi và giới hạn

Nối durable reports schema29 với project-bound read service, fixed preload IPC và shared view trong task,
Agent registry và Office. Dữ liệu narrative/claim, lịch sử, current verification, source completion và recorded
owner approval phải hiện riêng. Không mutation/report publication/command execution/dispatch/merge từ renderer.
Default/managed schema hiện hành không tự nâng29; UI unavailable là kết quả đúng nếu host chưa cấu hình.
P9-08–11 kiểm trong scope đọc/hiển thị; không whole9.3/Phase9, real provider/OS/managed/owner proof.

| ID | Kiểm bắt buộc |
|---|---|
| U01 | Strict request keys/IDs/cursor/version/hash; getter/Proxy/prototype/arrays và authority fields bị chặn |
| U02 | Project/run/Agent/execution binding; Agent history bao gồm đúng worker thay vì run owner; foreign scope không lộ metadata |
| U03 | Response identity/requestId/type/hash và failclosed schema; UTF8/array/text/depth/page budgets, secret/ref safeguards |
| U04 | Current project grant trước/sau read, revoked/replaced roots và callbacks đổi authority không trả stale success |
| U05 | Main IPC sender/frame/URL/navigation/destroyed/bounds; fixed read only bridge không có arbitrary channel/mutation |
| U06 | Typedrole/narrative versus host tests/criteria; historical FAIL giữ sau PASS, unavailable/terminal-only không thành verified PASS |
| U07 | Real renderer keyboard/loading/error/empty/refresh/pagination/detail/late identity/stale; all three consumers use shared source |
| U08 | Frozen full build/typecheck/Node/legacy GUI+new report GUI, source/dependency provenance và readonly checkpoint audit |

## Phương pháp

Chỉ sửa `tests/qa-reports-ui.test.ts` và QA docs/evidence trong `phase9/report-ui/`; production fixes thuộc parent.
Test actual fixture/core/journal cho service scope và history; synthetic transport chỉ dành negative wire/IPC tests.
Giữ beforeFAIL/fix evidence. Không giảm assertion/cap/skip để đạt. Focused cases nằm trong full count.
Full Node và GUI chạy tuần tự, phối hợp parent tránh chồng heavy tests. Isolated copy source/dependency metadata
đối chiếu SHA256/size/mode/link; copy installed dependencies không cold npm ci/publisher signature proof.
Host callbacks và filesystem permissions là trusted contracts ngoài model. Snapshot không live worker attestation.
