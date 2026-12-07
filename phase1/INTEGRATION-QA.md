# QA độc lập — Codex adapter → execution core → SQLite journal

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Scope owner yêu cầu thuộc Phase 1 E02, theo ADR-009 và baseline AGENTS/docs. Cùng reviewer/account; không đổi để né quota. QA đọc source, tự chạy checks và thêm `tests/qa-integration.test.ts`; không sửa implementation hay báo cáo QA milestone cũ.

Không chạy Codex CLI/model/network, login hoặc đọc control/profile/auth thật. Tests dùng actual CodexAdapter/stdio transport/ExecutionService/SQLite và child server giả lập trong thư mục fixture dùng một lần. Các test smoke khác trong suite cũng dùng module hooks giả lập provider/CLI và control fixture mới, không account thật.

## Source review và phạm vi thiết kế

`packages/runtime` là composition root explicit opt-in, inject journal và adapter factory, yêu cầu trusted policy verification. Provider-specific import không đi vào agent-core; không tự authenticate, execute hay gọi model khi tạo runtime. Registry demo mặc định không tự bật provider thật. Policy object không tự chứng minh điều khoản và phải do application trusted cấp, không lấy từ prompt để tự mở quyền.

SDK sandbox vẫn null; core chặn untrusted trước journal begin/process open dù externalSandboxVerified=true. Account/provider/agent/binding/project/task được pin độc lập trong record; account identity metadata của server không được chép vào DB. Persisted payload là audit schema allowlist, không message/tool args/output/raw error/native session.

## Kết quả kiểm tra

| Command | Expected | Actual | Evidence |
|---|---|---|---|
| `node scripts/check.mjs phase1/results/integration-qa-initial` | Build/typecheck và suite trước QA cases đạt | PASS; 85 tests, 0 FAIL | integration-qa-initial/summary.json và các log |
| `node scripts/check.mjs phase1/results/integration-qa` | Build/typecheck và cả suite có QA cases đạt | **PASS; 91 tests, 0 FAIL**, exit 0 | integration-qa/summary.json, build.log, typecheck.log, tests.log |

Environment: Node v24.22.3, macOS arm64. Hash source, fixtures, lockfile và final logs ở `results/integration-qa/source-hashes.json`. Tổng 91 bao gồm regression trước; không gọi đó là 91 integration cases mới hoặc số AC đã đạt.

## Persistence và quota pause

Đã chạy lại các integration case Developer: connection DB thứ hai quan sát lastSequence/type/state đã commit trước delivery; reopen giữ stable IDs/capabilities và audit stream. Synthetic output/email/raw diagnostics không xuất hiện trong serialized metadata hoặc DB files được kiểm. Không diễn giải marker scan thành universal secret detection.

Quota retry-after 3600/0/unknown được map đúng vào paused_quota. Sau reopen, cùng task với execution/account/binding/profile mới vẫn bị chặn trước factory open và không tạo journal record cho retry. Không browser/login/fallback, không rotation. Chưa có endpoint tự gỡ pause khi retry-after hết; trạng thái này fail-closed theo thiết kế hiện tại.

QA bổ sung:

| ID | Expected | Actual |
|---|---|---|
| QA-I01 | Duplicate active task bị chặn trước provider launch, original không hỏng | PASS: TASK_ALREADY_RUNNING, duplicate không record/open; original completed |
| QA-I02 | Terminal quota append cùng payload idempotent; payload khác không đổi pause | PASS: giữ hai event/retry 3600, conflicting replay bị EVENT_IDEMPOTENCY_CONFLICT |

## Cancellation và cleanup bất đồng bộ

Đã chạy end-to-end selected cancel với peer ở profile khác: durable cancelled duy nhất, scoped turn/interrupt chỉ cho execution chọn, peer completed; sau confirmed close mới re-admit task với epoch mới. Caller abort/consumer return/deadline đều ghi terminal audit và process cleanup được chờ riêng.

QA bổ sung:

| ID | Expected | Actual |
|---|---|---|
| QA-I03 | Consumer return ngay sau started đã commit phải cancel mà không spawn provider | PASS: started/error durable cancelled, zero opens; task mới hoàn tất epoch 2 |
| QA-I04 | Pre-aborted không để record/process/admission thừa | PASS: setup cancelled, zero open, cùng execution retry với signal mới hoàn tất |
| QA-I05 | Deadline khi initialize đang pending không start turn hoặc rò transport | PASS: một DEADLINE_EXCEEDED durable, không turn/start, một process opened/closed |
| QA-I06 | Malformed stdio trở thành terminal error đã sanitize, không login/retry | PASS: started/error, PROVIDER_ERROR, không raw NOT_JSON hay turn/login request |

**Phân biệt rõ:** journal cancelled có thể được commit trước adapter/process cleanup hoàn tất. Remote acknowledgement và rollback external side effect không được chứng minh. Consumer phải tiếp tục đọc hoặc gọi return; adapter finally không tự tiến triển nếu consumer giữ stream vô hạn. Các test chờ `drained()` riêng trước khi khẳng định process closed/profile reuse; không che race bằng cách gọi cancelled là đã sạch process.

Core không await provider iterator.return/cancel vô hạn để giữ deadline bounded. Khi cleanup chưa xong, admission profile fail-closed; không cam kết immediate same-profile reuse từ terminal event. Caller phải quản lý journal/stream lifetime và không đóng DB khi execution còn tiến triển. Đây là giới hạn hiện được ghi rõ, không phát hiện case sai so với acceptance mốc này.

## Verdict scoped

**PASS cho milestone tích hợp qua fixture:** persistence metadata, quota pause qua restart/idempotency, cancellation/local deadline và async cleanup/admission đã có evidence độc lập; sáu QA negative cases đều PASS. Không có FAIL còn lại trong các case đã chạy, không cần sửa business code từ lượt QA này.

Không phải real-provider integration smoke mới, release-ready, mọi thời điểm crash/power loss hoặc complete remote cancellation proof. Session reference/native resume chưa được persist/expose qua core ở mốc này; portable checkpoint production/workflow/account manager chưa thuộc scope. Claude vẫn deferred/disabled, untrusted vẫn bị chặn, không merge/deploy/chuyển Phase 2 từ sign-off này. Các báo cáo/evidence milestone trước giữ nguyên lịch sử.
