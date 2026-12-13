# Independent findings — Phase9.3A

Reviewer `/root/phase93_qa`,2026-12-10. ReleaseBLOCKED/native+mergeOFF.

## Actual defects / fixes verified

AR14: actual three-role Fake core/handoff chain, required criterion PASS and last QA report contains
host-verified extra regression FAIL. Original summary incorrectly returned QA_STEP_VERIFIED.
Before evidence qa-adversarial-initial.log; root checks verified test verdicts/pending/typed QA output/cleanup
before readiness. Typed producer verdict PASS +matrix/regressionrefs fixture still correctly BLOCKED for
host-testFAIL after fix, avoiding a false pass merely caused by absent role details.

AR18: after deliberately removing immutable UPDATE trigger, change only derived report criteria PASS→FAIL
and recompute stored body hash. Original get() still claimed currentEvidence valid against actual unchanged
PASS offer checks. Root now compares derived snapshot (policy/criteria/artifacts/blockers/actions/authority)
against actual current offer before current verification. This is consistency under synthetic manual DB
corruption, not a boundary against arbitrary SQL/OS owner. Before actual failure retained in
qa-adversarial-role-details.log / corrected-fixtures-v2; final case denies contradictory verification.

AR16 measured old full-record list exceeding the newly selected128KiB output budget. This was an observation
against the agreed new bounded-read contract, not an external security vulnerability. Root now dynamically
pages full list records with continuation and uses compact summary rows; large requests preserve limited flags.

## Fixture/type corrections

Initial QA declared inferred UUID-literal offer/ref types and inferred claimedStatus PASS too narrowly;
explicit exported HandoffOfferRequest/AgentReportRequest annotations correct typechecking, no runtime gate change.
Typed role details added by root require valid QA detail shape before testing kind spoof; corrected payload
reaches KIND_MISMATCH rather than earlier strict field guard. Corrupt body{} is denied by stricter
TASK_SKILL_FIELDS before REPORT_CORRUPT wrapper; assertion tests rejection without requiring a wrapper code.
A temporary unmatched parenthesis during that edit failed typecheck and was corrected; logs preserved.
Summary compact-item cast was initially needed while API inferred unknown[]; root exported typed summary DTO.

## Final focused scope

18cases cover strict data/options/callback capture/Promise/defaultdeny, actual source/kind/pins/evidence,
unsafe text, reentry/drift, immutable SQL/trigger preflight, admitted identity versus current Agent name,
append-only versions/page coverage, incomplete and failed QA readiness, cancelled/auth/error observations,
actual QAFAIL→Developerfix→QAPASS preserving history, bounded128KiB reads and rehashed derived contradiction.
18/18 final PASS with global typecheck; cases belong in full1042 count, not added a second time.

Manual checkpoint scope probes under results/qa-checkpoint-scope.mjs exercise foreign project/Agent/rootTask
in place of actual childTask and malformed checkpoint ID/digest. These are synthetic corruption probes,
not real credential/process/filesystem isolation proof; count separately from Node test count.

Report callback approvals/verifiers remain trusted host contracts. No actual command execution is inferred
from command metadata. Generic narrative is producer data; typed role references are bound to actual source
artifacts but do not independently prove semantic design/code/business correctness. Source-terminal-only
failures cannot become verified PASS. UI29/managed rollout/provider/readback/OS/owner/supervisor/release
remain separate gates. Full clean-copy/GUI/matrix/pixel qualification pending at time of this notes draft.

## Late findings and qualification reset

First independent full1042/focused18/freshrenderer passed; legacyGUI office timed out50s after agent-progressPASS.
Separate instrumented copy pinpointed a stalled unbounded two-requestAnimationFrame screenshot wait after
confirmed assignment assertions had passed. Visibility diagnostic then passed with visible/focused window;
original occlusion/throttling cause is NOT proven. Original FAIL and diagnostic44files archived/hashverified
at qa-isolated-before-final-fixes; no skipped or weakened functional assertions/caps.

Root repaired test-only Office screenshot readiness: explicit show/focus, background-throttling disabled only
for test window, require two actual paint frames under main-side2500ms deadline; original outer50s/state checks
remain. Product window defaults unchanged. Independently review source diff and fresh full GUI still required.

Root also reproduced late strict publish-grant replay mismatch: fresh grant bound materialized-body hash,
while cached retry used request hash. Root fixed cached authorization to exact persisted body excluding
approvalRef. Independent supplemental qa-replay-grant.mjs verifies identical grant hash/body through retries,
including later artifact drift while get reports currentEvidence unavailable. This does not renew verification.

Those late source/test-tool fixes invalidate first frozen qualification as final. Root and independent full
Node/GUI qualification must rerun on new frozen source; no blind Office retry is used as final evidence.
An initial QA setup mkdir destination fix occurred before ANY test and is logged separately.

## Closed speculative concern

A possible summary ordering issue was considered for unadmitted/reconciled reservations at the same revision
as the admitted QA worker. Existing supported reconcileUnlaunched contract (QA-WR01) advances run revision;
planStep forbids unresolved duplicate reservations. The proposed same-revision normal-path scenario was not
reproduced and no SQL forgery was used to invent it. No production change or qualification block is justified.

## Final staged qualification

Current backend/root tests frozen: fresh1042/18focused/21legacyGUI177 PASS. Only the inherited matrix producer
then needed a QA-tool amendment after a Registry Tab boundary assertion; document boundary wrap was observed,
exact original mixed-native/CDP race was not proved. Same-CDP ShiftTab-first/Tab-forward and bounded foreground
paint preserve real keyboard assertions. All4matrix/artifact/pixel stages reran on that producer:40PASS/8NAs,
40decodedcomposites reconstruct exactly56retained normalizedviewporttiles. No product/Node*.test/legacy21GUI
input changed between the successful stages;453metadata keys checked, only the approved producer changed,
30dependencytrees checked. sourceUnchangedAfterRun is deliberately FALSE; original/current metadata and
qualificationAmendments/commandHistory preserve honest staged provenance. No further heavy retry used.
