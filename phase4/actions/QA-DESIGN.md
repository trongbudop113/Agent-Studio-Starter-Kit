# Independent QA design audit — Durable action ledger/reconciliation

Ngày2026-11-29, same reviewer `/root/phase0_qa`. Trước implementation, chưa runtime signoff hoặc approved-requirement change. Không business edits, native/provider/model/auth/network/command thật.

## Reservation và persistence

Reservation cần same SQLite writer transaction, current execution/project/task/epoch lease, stored effective pin và controls/tools; commit trước external effect. Unique effect scope spans executions/action IDs trong cùng project/task. Canonical effect digest không chứa execution/action IDs; policy xác định semantic payload rõ ràng, không tự infer external exactly-once. Privileged write/command/network là effects; read baseline không bị permanent unique-effect lock như write. Merge vẫn denied trước reservation.

Schema/permission/allowlist/preabort denials không tạo durable pending intent hoặc sẽ gây persistent no-effect task lock. Sau reserve nhưng trước effect/crash hoặc sau effect mất ack thì conservative pending/unknown. Outcome completed chỉ sau actual result validation/noabort/FD close confirmed và durable DB acknowledgment; ack failure không trả completed. All IDs/digests permanent, kể cả reconciliation not-applied, không auto replay/reset.

Không persist raw write text, URL query/tool args/results/exceptions: digest canonical payload trong RAM, lưu typed metadata/scope/epoch/pin/effect/intent hash. Refs bounded identifiers, không credential/evidence dumps. Ledger interface shared/pure hoặc structurally compatible; DB/core không import provider implementation.

## Fencing và reconciliation

Unresolved pending/unknown chặn new task admission và privileged dispatch bằng DB query, không chỉ gateway memory. Gateway reserve/outcome method refs snapshot; pending gồm reservation/effect/ack nếu async. Optional absent ledger phải explicit memory-only/unsupported durability; không gọi legacy path durable.

Reconcile exact intent hash + source epoch sau DB-fenced source/no active task và trusted approval/supervisor/evidence refs. Reconcile chỉ pending/unknown, không completed→not-applied contradiction. Outcome/reconcile CAS cùng writer transaction; late old outcomes sau reconciliation phải reject. Duplicate outcome policy explicit, không unknown→completed silent upgrade. Completed/unknown/reconciliation rows immutable, no reset reservation/effect uniqueness.

DB fence/supervisor ref không chứng minh OS worker/uncooperative callback đã dừng. Caller phải thực sự supervise resources; docs không hứa physical stop, signed authority hoặc external exactly-once. Không clear quota/auth pause, claims/proofs/policies/account history để reconcile.

Recovery nên kiểm unresolved trước coordinator count/readback/claim và trong claim transaction, không chờ begin cuối làm consume recovery claim vô ích. Migration/adoption metadata không được xóa/unlock durable action ledger; unresolved vẫn block new execution.

## Negative QA dự kiến

- Reserve canonical scope/epoch/pin/tools mismatch, expired lease/terminal source, wrong action/intent hash, duplicates qua new action/execution và gateway/reopen.
- Pre-effect permission denial zero durable intent; durable commit failure zero handler dispatch; crash after reservation, after effect, before/after outcome ack.
- Completed/unknown outcome immutability, same/contradictory duplicate ack, pending task gate xuyên process; unknown handler/output/redaction và DB ack failure.
- Supervisor-reconcile preconditions, wrong/stale refs/hash/source epoch/active task, applied/not-applied permanent consumed marker, no quota/claim reset.
- Outcome vs reconciliation concurrency và old writer late result; no model/provider rerun dù not-applied.
- Genuine schema11→12/reopen, SQL rollback/immutability and raw ledger snapshots, recovery preclaim gate.
- Independent isolated source copy/new build + verified installed dependency trees/fresh workspace links; no cold npmci/publisher claim.

Trusted JS host/refs và OS/native enablement gates không đổi; không Phase5, release/merge/deploy hoặc production data.
