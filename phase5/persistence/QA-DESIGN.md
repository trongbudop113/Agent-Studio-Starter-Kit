# Independent design review — Workflow persistence/XState

Same reviewer `/root/phase0_qa`, headless Phase5 metadata-only. Pre-code audit, không business edits hoặc runtime signoff. Không provider/core auto-launch, model/auth/network/command/Git merge.

Run pins exact workflow version/hash/project/task/agent, không latest upgrade hoặc mutable graph. Catalog từ live registry; task/memory/first-admitted workflow authority phải match. Transactional guards tại create, proposal và transitions: active hoặc expired-unfenced execution, unresolved action/quota/auth state không bị workflow reset. Pauses/done terminal; không resume quota/auth trong scope này.

Event ID/payload idempotency: exact same event replay return original durable result trước stale-revision rejection, không duplicate counters/events. Same ID khác canonical payload/run/scope/type/proposal/receipt reject. Snapshot/result + revision + event + counter/approval change atomic CAS writer transaction. Actor work chỉ pure transition, no invokes/timers/side effects; failure/rollback không báo committed success.

Global QA-failure count monotonic across nodes/backedges/reopen/restore; third failure pause owner trước retry thứ4. Per-edge retry counters cũng không reset khi quay node. Duplicate events không increment. Runtime metadata counter proof không được gọi full operational AC07 trước core-launch integration.

Approval proposals immutable, bind run workflow/hash/node/purpose + visit/revision + exact artifact/commit. Approved/rejected receipt phải khớp current pending proposal cho current visit; old proposal không được reuse khi quay cùng node. Approval refs trusted app contract, không real owner signature hoặc merge permission. Không lưu raw artifact/prompt content.

Restore phải dùng trusted DB persisted snapshot và verify pin/state/revision/counter coherence, không accept caller-supplied arbitrary XState machine/snapshot/actions. Run revisions/events/proposals append-only, no migration/reset active run. Expected revision/hash/signals metadata strict schema, no hidden provider/account selector extension.

Negative QA: two-connection/process event CAS, exact idempotency after cursor advance, changed payload, rollback insert faults, actual restore/reopen/crash, third QA failure/edge exhaustion/counter monotonicity, approval mismatch/old visit/rejection, terminal pause no resume, live task/unresolved/quota guards, genuine schema13→14, immutable history/pins/new Designer version.

Final isolated source build needs fourth dependency XState5.33.4 tree hash/version in addition existing3; preserve official registry install integrity evidence independently. Reused tree build không cold npmci hoặc publisher signature proof. Native/OS/authority gates và no Phase6 scope unchanged.
