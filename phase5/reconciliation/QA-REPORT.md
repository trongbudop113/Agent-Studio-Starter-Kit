# Independent QA — Operator unlaunched reconciliation

Ngày2026-11-29, same reviewer `/root/phase0_qa`. **SCOPED PASS** cho trusted operator API/tombstone, không wholePhase5/native/OS/real approval. Không business edits, model/auth/network/provider/command thật; subprocesses chỉ SQLite writer race. Predecessor456 checkpoint288source/allartifact hashes đã match trước audit, không rerun predecessor riêng.

## Audit và provenance

Plan fingerprint exact reservation/run/context/nullable worker/rules/preparation/task facts; admission/reconcile serialized writer transactions. Reconcile chỉ no execution/admission ever, giữ reservation/history và tạo immutable tombstone+event+same-node revision. Current counters/state không reset; late core/old execute/cleanup/finish bị chặn, child vẫn managed. Callback bounded/tracked; late completion chỉ release bookkeeping, không DB access sau abort/shutdown. Trusted stop refs không OS termination proof.

Không actionable business finding trong source cuối. `qa-candidate` buildPASS/typecheckFAIL là own helper đặt tên plan object đè existing plan function; sửa thành operatorPlan, không business fix. `qa-retest`464PASS chưa gồm root10test file vừa thêm; giữ là intermediate evidence, không finalcount. Developer initial fixture/compiler findings thuộc developer logs, không gọi là independently executed QA bugs.

## Independent cases

| Case | Expected và actual cuối |
|---|---|
| WR01 | Same-node state/counters unchanged; old execute/cleanup permanently fenced; explicit new plan/newexecution; exact receipt retry trả oldrev sau laterprogress, changedrefs conflict. PASS |
| WR02 | Parent/role đổi trong callback làm plan stale;0tombstone/cursorwrites. PASS |
| WR03 | Supervisor false/throw fixed redacted errors,0reconciliation. PASS |
| WR04 | Pending callback làm safe-close=false; manager shutdown abort; sau DB close late settlement0repository reconciliation calls. PASS |
| WR05 | Held capabilities: operator wins → oldcore không admission/lease. PASS |
| WR06 | Actual2process/twoDBwriters corebegin vs reconcile: đúng1winner, execution hoặc tombstone loại trừ nhau. Không provider launch. PASS |
| WR07 | Tombstone insert fault rollback revision/event/audit; completed terminalexecution không được gọi unlaunched. PASS |
| WR08 | Unbound/archived worker vẫn withdraw được, không trở thành launchable. PASS |

Root10 cases bổ sung callback admission-wins, exact replay, malformed/getter results, timeout+late cleanup, SQL rollback, stale context, explicit replan và genuine schema15→16/audit immutability. Source returns exact prior state object content on operator revision, không custom XState transition/reset. No automatic execution/retry.

## Final isolated evidence

Runner `python3 phase5/reconciliation/results/qa-isolated-final/run.py`: fresh private source/build/internal workspace links, không developer dist. Build/typecheck exit0; TAP **474PASS/0FAIL/0skipped/0cancelled** =456baseline+10developer+8QA. Logs tại `results/qa-isolated-final/check/`; reproduction.json pin copiedsource unchanged.

Four installed dependency trees (TypeScript5.9.3/@types-node24.10.1/undici-types7.16.0/XState5.33.4),384files so lockversion/fileSHA/size/mode/tree hashes trước/sau copy/run. EmptyHOME/envallowlist/TMPDIR=/private/tmp, không npm/network/authconfig. **Không cold npmci/tarball/publisher proof**; skipLibCheck limitation của XState declarations giữ nguyên. Hashmanifest `results/qa-final/source-hashes.json` pin code/tests/PLAN/design/DECISIONS/QA+evidence, không mutable REPORT/README/STATUS/checkpoint.

## Giới hạn

Coordinator maps callback evidenceRef thành trusted supervisor/evidence refs; đây không authenticated owner service. Deadline/cancel không chứng minh callback hoặc process bên ngoài đã dừng; outstandingcallback giữ cleanup pending đến settle. DB owner forge schema/history vẫn ngoài boundary.

API chỉ reservation chưa từng có execution/admission. Running/terminal/interrupted/admitted steps phải dùng operator/side-effect recovery khác, không reset về unlaunched. New revision chỉ unlock explicit new planning, không launch/copy/replay action; root action dedupe và quota/auth/claim/policy history giữ nguyên. Exact receipt retries còn được lookup trả prior result; khác request không silently rewrite.

Các callback tests dùng resource-free promises; real operator phải supervise worker/effects. Metadata fingerprint/counters không signed proof hoặc operational whole-workflow scheduler/E2E AC07. Native/merge/G01–G03 và Phase6/release gates không đổi. Không còn finding mở trong scope API cuối; checkpoint/scoped signoff không đóng wholePhase5.
