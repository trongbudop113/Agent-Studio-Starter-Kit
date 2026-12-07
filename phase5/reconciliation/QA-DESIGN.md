# Independent design review — Stale unlaunched step reconciliation

Same reviewer `/root/phase0_qa`; no business edits/effects/auth/network/model. Predecessor handoff456 checkpoint verified before review: SHA256 `51148a67a2e3efc9a7b109acf3aff89d5bafb932a2733becbf42cc3fa1581518`,288source/all artifact hashes match. No new runtime tests yet.

## CAS and permanent fence

Plan/reconcile must require **no execution row ever**, no admission/finish/cleanup/effects for candidate, no active/pending root child conflicts; expired/terminal/interrupted source is not unlaunched. Reconcile writer transaction recomputes exact plan then atomically commits tombstone+audit+same-node new run revision/event. Core begin checks tombstone/current run revision in its writer transaction. If admission wins during confirmStopped callback, operator rejects; if reconciliation wins, old delayed capability continuation cannot lease/launch.

Old child remains recognized as managed even when open-step queries exclude its tombstone: ordinary execute cannot fall through legacy. validateStep/coordinator.execute/cleanup/finish reject tombstone independently of run revision. No deletion of step/parent/root action history. Explicit new plan on new revision is separate authorization, no auto-dispatch/retry. Same node/XState counters remain byte-equivalent and snapshot coherent.

## Plan authority and callback lifetime

Source may be stale/unbound/archived: plan captures nullable current worker/role/account/binding/rules metadata without requiring old worker still executable. Include exact step/run/workflow state/revision, parent context, child/preparation/provenance, root task/action/child active facts affecting eligibility. Canonical hash, bounded metadata refs, no raw request/secret diagnostics in audit.

Coordinator snapshots plan/receipt/callback before await. Confirm result strict stopped=true + evidenceRef bound receipt; throw/false/hang/cancel/deadline/closing does not mutate DB. No late DB access after abandoned callback/manager shutdown; preparation tracking/resource lifecycle must not claim canCloseJournal while continuation can touch DB. Trusted callback assertion is not OS process-stop proof.

Exact request replay looks up original tombstone receipt first and returns original durable revision even cursor later advances; changed plan/approval/supervisor/evidence refs reject. No state-counter reset, rule/context migration or quota/auth reset. Snapshot/approval metadata of same-node visit remains consistent; new run revision is explicit operator resolution, not execution success.

## Negative QA after API

Two-connection/process admission vs reconcile race; callback false/throw/hang/deadline/late completion; stale worker/context/run/claim/action facts after plan; no-execution boundary incl terminal row; exact idempotency after future cursor, changed receipt; SQL rollback tombstone/audit/event/run; late old execute/cleanup/finish and ordinary child bypass; new explicit plan allowed once, root effect namespace preserved; genuine schema15→16/reopen/immutable metadata. Isolated fresh source+four-dependency hashes, no coldnpmci/native/wholePhase5 claims.
