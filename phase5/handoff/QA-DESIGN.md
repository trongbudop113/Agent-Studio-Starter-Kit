# Independent design audit — Controlled workflow→core/handoff

Same reviewer `/root/phase0_qa`, Phase5 headless only. Checkpoint persistence436 verified before review: SHA256 `13c4488d564fce0e38db2481bf5f5758bfe18802e29138618903d5677b1fa0a6`,278source/all referenced artifact hashes match. Existing runtime436 evidence not rerun; no business edits/native/auth/network/command/merge.

## Critical design fences

1. **Child-task replay namespace:** action ledger currently unique(project,task,effectHash). New child task per node visit resets namespace and can replay identical external effect across retries/nodes. Need durable parent/root workflow effect scope enforced by DB/gateway, or prohibit cross-child shared external effects until mapping exists. Copying completedSteps text alone is not replay fence.
2. **Cursor bypass:** public metadata advance must not accept work-result conditions to bypass reserved step/handoff after controlled mode activated. Explicit legacy metadata mode can remain; controlled run/visit cannot move cursor while reserved/admitted or cleanup unconfirmed through alternate API/event IDs. Approval cannot be proposed before trusted finished work transition.
3. **Exact child admission:** ordinary execute on managed child rejects unless sole reserved execution/run/node visit and exact input/context/rules/control/permission binding. Unsupported permission-ceiling enforcement must reject before lease; optional request metadata ignored by adapter is not sufficient.

## Authority/scope/reservation

Plan/recompute binds parent authoritative context revision/hash, exact workflow version/runrevision/nodevisit, worker agent+selector/live role/binding/account revision, child scope and guards. Recheck after capability awaits. Parent memory/rules/role/rebind changes fence stale plan/admission. Child full-context mapping changes scoped identity/current-worker rule hashes/workflow as documented; preserve requirements/decisions/knowledge/completed/pending verbatim, immutable parent provenance. No claims/policy/action ledger copy or implicit ownership migration.

Reservation commits before launch, unique visit/child/execution; crashes do not auto launch/retry under new execution IDs. Blocked/pending step needs trusted reconciliation; task/quota/auth/unresolved-root-action guards survive step and child task changes. Node permission ceiling intersects authoritative rules/hostfloor, with DB/gateway check where effects occur.

## Finish/handoff

Terminal error route quota/auth/cancel/providererror derives only immutable latest journal state+sequence, not model handoff decision. Handoff completed/qa-failed/conflict requires execution completed and exact step/runvisit/inputproof/rulepin/source context; semantics trusted application, not hardcoded role-name authorization. Require actual local cleanup confirmation and no unresolved child/root effects. Supervisor refs alone are not physical process-stop proof.

Typed handoff bounded metadata/hashes: task/requirements revision/context, changes/tests/blockers/nextactions refs, exact artifact digest. No raw prompt/provider exception/secrets. Bind body digest+execution+visit+latestseq. Finish transaction atomically inserts immutable handoff/step completion and XState event/revision; exact replay idempotent, changed receipt/payload reject. Model result cannot independently mutate approved decisions/parent memory or workflow cursor.

## QA after API

Cross-role workers stable parent identity/history; stale planning/rebind/memory/capability races; ordinary child execute and raw advance bypass; duplicate reservations across processes; parent-scope effect replay; permission intersection end-to-end; crash before/after launch; cleanup/unknown/quota fencing; handoff schema/hash/requirements mismatch and journal-derived negative routes; SQL finish rollback/idempotency; no automatic provider loop. Final isolated source build/dependency hash evidence, no coldnpmci/native/wholePhase5 claims.
