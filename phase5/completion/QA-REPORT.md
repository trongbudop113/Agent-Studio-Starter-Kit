# Independent QA — Phase5 controlled E2E và interrupted recovery

Ngày2026-11-29, reviewer `/root/phase5_gate_review` tiếp nối read-only gate audit của cùng reviewer. **SCOPED PASS cho E06 headless closure**, không whole product/native/OS/real owner/Git qualification. Không business edits, real provider/model/auth/network/command/Git merge. Tests chỉ fake core, SQLite và synthetic child processes.

## Findings và evidence

Captured actual **WC01 FAIL** tại results/qa-negative-initial/tests.log: source worker role revision đổi sau recovery preview vẫn apply được. Summary giữ failing test/source/compiled-runtime hashes. Developer thêm nullable current worker/role/binding/account và owner/account-operation fingerprint vào plan CAS; retest PASS. Không đổi approval cũ thành valid hoặc nới source scope.

Own qa-candidate buildPASS/typecheckFAIL vì iterator.return thiếu argument undefined trong QA helper; đã sửa fixture, log giữ. Root candidate TTL10ms fixture failures không phải independently captured QA business findings; production fencing không bị nới.

## Independent cases

| Case | Expected và actual cuối |
|---|---|
| WC01 | Role revision đổi sau preview invalidate plan trước state write. PASS after fix |
| WC02 | Recovery blocks ordinary advance/plan; wrong cleanup/readback không consume resume; source không reenter/standard-finish lần2. PASS |
| WC03 | Event insert fault rollback recovery entry/source consumption/state; exact enter/resume retries idempotent, conflicting receipt và SQL deletion blocked. PASS |
| WC04 | Root unknown effect chặn entry; explicit not-applied reconciliation không giải phóng digest cho continuation/new action. PASS |
| WC05 | Untrusted source không upgrade trust; new continuation cần fresh sandbox assertion/current capability, không kế thừa old assertion thành quyền. PASS |
| WC06 | Completed/quota/error/cancelled executions không biến thành interrupted recovery source. PASS |
| WC07 | Actor recovery flag/value strict, counters giữ nguyên; owner pause sau3QA không được reenter qua recovery control. PASS |
| WC08 | Parent requirements hoặc approved rule publication đổi làm source/plan invalid, không thêm event. PASS |
| WC09 | Deliberate fixture corruption sau khi bỏ SQL immutability trigger bị checksum reject trên retry và continuation input. PASS; không signed DB-owner tamper proof |

Root6 cases đã được source-review và chạy trong isolated suite: full analysis→review→development→QA→exact-commit proposal→done với3 actual fake core executions;3development/QA failure loops với7actual executions tổng và no4thfixlaunch; reopen tại stage boundaries; actual SIGKILL/fence/cleanup/recovery/readback/resume rồi explicit new execution; trust floor; entry SQL rollback/source changes; genuine16→17/legacy snapshot preservation. Không còn chỉ metadata evidence cho hai closure gaps của audit trước.

## Final isolated verification

Runner `python3 phase5/completion/results/qa-isolated-final/run.py`: fresh private source copy158files, fresh workspace links/build, no developer dist. Build/typecheck exit0; actual TAP **489PASS/0FAIL/0skipped/0cancelled** =474baseline+6root+9QA. Reproduction manifests/source/dependencies unchanged, final logs tại results/qa-isolated-final/check/.

Four installed dependency trees TypeScript5.9.3/@types-node24.10.1/undici-types7.16.0/XState5.33.4,384files checked lock versions/file SHA/size/mode/tree digests source-copy trước/sau run. Empty HOME/env allowlist/TMPDIR=/private/tmp; không npm/network/auth configs. **Không cold npmci/publisher signature proof**. Existing skipLibCheck library-declaration limitation giữ nguyên; project source/test strict typecheck vẫn chạy. Final hashes tại results/qa-final/source-hashes.json, không pin mutable root REPORT/README/STATUS/checkpoint.

## Closure recommendation và limits

Đủ scoped E06 headless closure và thực hiện conditional Phase6 instruction của owner sau checkpoint. Không tự thêm autonomous scheduler như mandatory requirement. Phase6 vẫn cần isolated branch/plan/independent QA riêng; không native/merge/Phase7/release approval.

Recovery ở đây là **controlled workflow continuation sau interrupted-source reconciliation**, không portable checkpoint artifact restore/native-session resume. Source context/input/rules/effects digest được verify, readback là structured trusted operator contract; không model comprehension/physical worker-stop/external exactly-once claim. Old source giữ interrupted; no auto launch/replay, counters/root digest/policy không reset. Real identity/approval authority, Git merge, artifact materialization/UI, native/provider/OS isolation và release security gates còn riêng, tiếp tục disabled/chưa qualified.
