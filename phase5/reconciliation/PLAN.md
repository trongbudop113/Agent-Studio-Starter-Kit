# Phase5 — Operator reconciliation cho unlaunched reservation

Owner yêu cầu xử lý reservation chưa launch bị stale, independent QA, native/merge tắt. Predecessor handoff456, branch codex/phase-5-workflow. Không scheduler, account fallback, provider/model/auth hoặc merge thật.

Schema16 immutable reconciliation tombstone/audit. Preview plan hash bind exact step/run revision/node/counters/context/worker/rules/preparation/barriers/task facts; nullable archived/unbound worker vẫn có thể withdraw. Reconcile trong writer TX đòi **chưa từng có execution hoặc admission**, không active/pause/unresolved action, exact plan/receipt; không gọi absence-of-live-lease là chưa launch.

Operator command tăng run revision nhưng giữ nguyên XState node/counters/permissions, không tự lập plan hoặc chạy execution. Old reservation và child memory/preparation giữ nguyên, tombstone chặn late core admission và old execute/finish/cleanup. Open-step query loại tombstone khỏi blockers; child vẫn được nhận là managed để không lọt legacy path. Plan mới chỉ qua explicit planStep ở revision mới, vẫn dùng root task effect namespace.

Runtime wrapper snapshot plan/approval/callback trước await, bounded stop confirmation + cancellation/deadline/manager shutdown tracking. Callback lỗi/false/hang không mutation; callback về muộn chỉ release bookkeeping, không query DB. Supervisor refs là trusted assertions, không chứng minh OS stop hoặc xác thực owner. Core-vs-operator race serialized: core commit trước thì operator reject; tombstone trước thì old core không lease/launch.

Exact receipt retry trả original result kể cả cursor đã tiến; changed refs/plan reject. Audit+event+revision+tombstone atomic/immutable, không clear action outcomes/quota/auth/policy/claims, không reset QA retries. Tests: live callback races, late capabilities, terminal/running exclusions, SQL faults, snapshot/malformed supervisor/deadline/closing, actual concurrent-process admission race, schema15→16 và replan có kiểm soát; independent isolated4dependency trees, no coldnpmci claim.
