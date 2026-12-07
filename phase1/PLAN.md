# Phase 1 — Provider SDK/core

Ngày 2026-11-28. Owner đã duyệt chuyển phase và hoãn Claude vì chưa có account, ghi tại ADR-009. Không biến kết quả Phase 0 BLOCKED thành PASS, không tự cài/test Claude.

## Implementation và acceptance của milestone

1. TypeScript contract: profile reference không chứa credential; capabilities có unknown, event union chuẩn, auth/status/execute/cancel và native resume/usage optional.
2. Registry injected: core không import provider cụ thể; provider disabled/unknown/unsupported phải báo rõ, không simulate success. Composition root chỉ bật fake.
3. Fake adapter thực thi contract: stream ordered, cancel theo execution ID, auth fixture, deterministic error/quota; không gọi model/network/shell.
4. Execution core: giữ agent/task/binding độc lập provider; validate protocol và capability, deadline/cancel kể cả stream treo; quota pause + retry-after, không retry/rotation tự động.
5. SQLite journal: atomic execution lease/fencing và event/status update; event IDs/sequence/idempotency, redacted metadata persistence, restart/reconcile interrupted execution không tự replay side effects.
6. Build và typecheck thật, Node contract/integration tests dùng DB tạm. Independent QA cùng checkpoint/report tiếng Việt; ghi blocker nếu reviewer không khả dụng.

## Giới hạn phạm vi

Không UI/Electron, role/account CRUD hoặc workflow engine Phase 2+, không chuyển PoC thành production release, không merge/deploy. Claude disabled. Không bật provider thật hoặc untrusted workload nếu chưa có enforcement được xác minh. Chỉ development toolchain được pin; không cài toàn cục hoặc chạy dependency install scripts.

## Milestone Codex adapter candidate — đã thực hiện

Port official App Server qua stdio, managed profile/process factory, capability detection và official login/status; fixture tests cho transport, error/quota, cancel/resume và adversarial boundaries. Chạy smoke được phép trên đúng test-b, không fallback/rotation. Tách evidence developer thật khỏi QA fixture độc lập. Giữ registry mặc định disabled và sandbox unknown/null; không nhận untrusted workload. Kết quả/giới hạn tại CODEX-REPORT.md, checkpoint tại results/codex-checkpoint.json.

Bước tiếp để hoàn thiện E02: tích hợp adapter với execution journal qua fixture (thay vì gọi trực tiếp), kiểm tra pause/cancel/durable metadata qua boundary; native resume hiện chỉ ở adapter và session reference chưa được persist. Không kéo account/role CRUD hoặc UI của Phase 2 vào mốc này.

## Milestone integration — yêu cầu owner 2026-11-28

Đã nối CodexAdapter/ExecutionService/ExecutionJournal qua package runtime với registry opt-in rõ policy. Toàn luồng chạy process server fixture + SQLite thật, kiểm persist-before-delivery/reopen/redaction, quota pause 3600/0/unknown và chặn launch sau restart, selected cancel/peer, consumer return/abort/deadline, auth/provenance error. Xem INTEGRATION-REPORT.md, INTEGRATION-QA.md và results/integration-checkpoint.json. Native resume persistence không nằm trong yêu cầu đợt này; khả năng adapter giữ nguyên, chưa đưa vào core. Không mở Phase 2.
