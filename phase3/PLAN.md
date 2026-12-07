# Phase 3 — Memory và portable checkpoint/recovery

Owner approved “bắt đầu Phase 3”, ADR012. Nhánh codex/phase-3-memory-recovery. Milestone headless E04, không Phase4.

1. Immutable context revisions scoped project/agent/task: authoritative requirements/approved decisions/rule hashes/workflow version; knowledge/task state/completed/pending/test evidence/artifact content do caller cung cấp rõ. Không lấy hidden reasoning hoặc tự copy credential/workspace.
2. Context builder giữ mandatory requirements/decisions verbatim, source IDs/revision/hash; budget overflow chặn, không silent truncate. Không nhầm summary/knowledge là approved authority.
3. Immutable content-addressed blobs + manifest fsync rồi SQLite commit index cùng journal DB; lease/execution sequence/checkpoint writer validation. Crash-before-commit không valid, stale writer/idempotency/conflict và corruption fail-closed. Không fallback silently sang decisions cũ.
4. Recovery kiểm scope/hash/latest context + manifest/artifacts, expired execution phải được fence và external side effects/worker reconciled qua trusted receipt. Structured readback khớp decisions/completed/pending trước tạo portable new execution request; stable agent/task, binding mới chỉ khi Phase2 explicit approval và policy hợp lệ.
5. Durable one-shot recovery claim ghi trước execution launch; reopen không auto replay hoặc chạy lại claim. Quota/auth/binding/sandbox vẫn đi qua AccountManager/core. Không native cross-provider resume promise.
6. Tests version scope/budget/tamper/mismatch, migration/restart/forced process kill/duplicate publication/recovery replay, authorized synthetic rebind; independent QA + checkpoint tiếng Việt. No real accounts/model/network, không mutate workspace Git/external effects.
