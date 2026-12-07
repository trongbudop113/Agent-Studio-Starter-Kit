# Independent QA — Controlled workflow/core handoff

Ngày2026-11-29, same reviewer `/root/phase0_qa`. **SCOPED PASS** cho explicit one-step fake-provider workflow/core admission và typed handoff. Không business edits/real provider/model/auth/network/command/Git merge. Không automatic scheduler/wholePhase5, native/OS/real approval qualification.

## Audit và provenance

Persistence436 predecessor checkpoint được đối chiếu278source/all artifacts trước audit. Review design đã chỉ ra root effect namespace, raw cursor bypass và exact child admission; implementation có root-task ledger mapping, sticky controlled mode và unique step/runvisit proof. Child memory copy giữ parent requirements/decisions/task state, current role rule hash/scope riêng; parent không bị model tự sửa. Workflow ceiling đi qua lease→adapter/gateway và stored ledger permission check, không chỉ prompt.

Candidate **453PASS/1FAIL trên454tests**: own WH01 regex chỉ chờ CONTROLLED/STEP nhưng implementation đúng reject WORKFLOW_HANDOFF_REQUIRED. Sửa expected regex, không business guard. Candidate FAIL giữ nguyên, không gọi là business bug. Không actionable business finding khác trong final scope.

Isolated lượt đầu test suite455PASS nhưng runner **FAIL source stability** vì root thêm schema14→15 test vào tests/workflow-handoff.test.ts trong lúc copy/run; chỉ file đó khác, không business source. Không gọi lượt đó final isolated PASS. Lượt fresh copy thứ hai bên dưới kiểm frozen source cuối.

## Independent negatives

| Case | Expected và actual cuối |
|---|---|
| WH01 | Unique visit reservation, controlled raw advance và ordinary child execute không bypass; cursor chưa đổi. PASS |
| WH02 | workflowEnforcement unknown chặn trước lease/provider launch;0calls và reservation không tự reset. PASS |
| WH03 | Changed request reject; live worker role revision đổi qua capabilities await fence trước execution. PASS |
| WH04 | Adapter idle=false sau completed giữ cleanup unconfirmed, finish không advance. PASS |
| WH05 | Finish insert SQL fault rollback XState revision/event/finish cùng TX; exact retry idempotent, changed receipt decision conflict. PASS |
| WH06 (3cases) | Caller decision completed không đổi journal quota/error/cancel thành success; đúng pause state. PASS |
| WH07 | Same command effect qua development→QA-failed→development có distinct child tasks nhưng root digest consumed; fake handler chỉ1effect. PASS |

Developer11 cases bổ sung cross-role workers/next handoff/context, parent memory mutation await, selector/bypass/native support, workflow ceiling, evidence/cleanup mismatch, actual child SIGKILL + source fence/explicit supervisor cleanup và genuine14→15 migration/legacy mode/immutability. Native direct workflow guards được source-review ở Codex/headless; không chạy CLI thật. Fake/typed process tests không chứng minh vendor obeys instructions.

## Final isolated verification

Runner `python3 phase5/handoff/results/qa-isolated-final2/run.py`. Fresh private copied source/build/workspace links, không developer dist; four installed dependency trees TypeScript5.9.3/@types-node24.10.1/undici-types7.16.0/XState5.33.4 checked lock version/file hash/size/mode/tree hashes unchanged. Empty HOME/envallowlist/TMPDIR=/private/tmp; không npm/network/user auth configs. **Không cold npmci/tarball/publisher proof**; skipLibCheck compatibility limitation của predecessor giữ nguyên, source strict vẫn checked.

Build/typecheck exit0; full TAP **456PASS/0FAIL/0skipped/0cancelled** =436baseline+11developer+9QA. Logs thực `results/qa-isolated-final2/check/`; reproduction.json/source-hashes ghi copied source unchanged. `results/qa-final/source-hashes.json` pin code/tests/PLAN/DECISIONS/design+evidence; historical candidate/stability failures giữ nguyên.

## Giới hạn và remaining gates

Coordinator chỉ execute một step khi caller gọi; không provider loop/account fallback. Full stream consumption và manager local-idle confirmation là điều kiện auto-cleanup receipt; early consumer return hoặc callback không settle không tự advance. Low-level confirmStepCleanup là trusted supervisor contract, không signed process-stop proof.

Unlaunched reserved step bị authority/capability thay đổi có thể stuck fail closed: chưa operator reconciliation/reset API, không tự tạo executionID mới để retry cùng visit. Đây là liveness gate được công bố, không fabricated success hoặc replay. Actual crashes có thể cần fence source và trusted cleanup; DB không tự chứng minh OS worker đã dừng.

Handoff requirements hash/ref arrays/cursor decision là trusted application assertions; refs/hashes không verify real artifacts hoặc authenticate owner. Error/quota/auth/cancel route derive journal; completed decision vẫn trusted handoff caller, không model authority. Parent decisions/completedSteps không tự mutate từ handoff. Root digest chống exact canonical effect replay trong task, không semantic equivalence/cross-task exactly-once.

No operational automatic development/QA retry scheduler hoặc whole AC07/E2E proof, UI/Phase6/release/merge/deploy. Native instruction/control/tokenizer/isolation/owner approval G01–G03 vẫn disabled/gate riêng. Scoped PASS cho phép checkpoint và milestone tiếp được owner authorize, không tự mở production/native scope.
