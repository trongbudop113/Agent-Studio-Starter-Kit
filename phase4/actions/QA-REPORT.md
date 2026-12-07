# QA độc lập — Durable action ledger/reconciliation

Ngày2026-11-29. **SCOPED PASS** cho trusted headless durable metadata/action gateway integration. Same reviewer `/root/phase0_qa`, không đổi account hoặc business edits; chỉ QA worker/tests/design/evidence/report. Không provider/model/auth/profile/control/token/network/command thật hoặc production DB. Effects chỉ file tạm/callback giả; Node children chỉ SQLite/process fixtures.

## Audit và provenance

Đọc ActionRepository/schema12, shared HostActionLedger contract, gateway reservation/outcome flow, journal begin và recovery gates. Intents/outcomes/reconciliation append-only; DB binds current running execution/lease epoch, source pin/typed permissions/tools. Canonical privileged effect fingerprint do gateway tính, bỏ execution/action IDs; per project/task uniqueness giữ qua execution/gateway restart. Không lưu raw payload hoặc result. Reads không nằm trong durable effect ledger, merge vẫn blocked.

Không có actionable business finding trong scope source cuối. Candidate full383PASS và final isolated383PASS, không fabricated pre-fix QA failure. Initial developer fixture/type errors về execution projection/default param/extra record fields thuộc developer evidence; QA không gọi chúng là independently executed failures. Design review ở QA-DESIGN.md không phải runtime failure capture.

## Independent negative tests

| Case | Expected và actual |
|---|---|
| AL01 atomic reserve | SQL insert fault trả fixed ledger denial,0fake handler calls,0intents/pending; không dispatch trước committed reservation. PASS |
| AL02 payload minimization | Actual write và fake network callback để lại2 metadata intents; raw SQL tables không chứa write text/path/URL/query marker hoặc handler result. File effect chứa đúng synthetic payload ngoài ledger. PASS |
| AL03 actual concurrency | Hai Node processes/two SQLite connections reserve khác effect trong cùng task; đúng1success,1ACTION_RECONCILIATION_REQUIRED,1intent. Không actual external effect. PASS |
| AL04 repository guard | Raw repo từ chối wrong pin, expired/terminal execution và stored tools=none, không pending row; không chỉ dựa gateway. PASS |
| AL05 lost ack | Insert outcome failure sau file effect không báo success; file tồn tại, intent pending, gateway idle=false, expired/fenced task vẫn block admission. PASS |
| AL06 unknown/reconcile | Same unknown ack idempotent khi source còn live, contradictory completed conflict; malformed receipt không unlock. not-applied không xóa fingerprint; next execution/new action vẫn không replay, late completion reject. PASS |
| AL07 recovery gate | Pending/unknown chặn coordinator trước counter/driver và claimTX,0calls/0claims/proof. Sau exact reconciliation có thể claim cùng requested recovery ID: failure trước đó chưa consume claim. PASS |
| AL08 genuine11→12 | Drop new tables ở disposable schema11, migrate12 giữ source execution pin, không tự sinh intents; mới reserve có pending record đúng. PASS |
| AL09 trusted wiring | Method mutation sau gateway construction không thay bound reserve/finish; thiếu required ledger reject, optional legacy explicit memory-only. PASS |
| AL10 immutable completion | Completed không được reconcile thành not-applied; separate connection đọc cùng receipt/outcome, late unknown ack reject. PASS |

Developer11 cases bổ sung3actual SIGKILL child stages (before-effect/after-effect/after-completed-ack), reopen/replay, preabort/permissions, missing ledger, unknown/cancel/late writer, immutable schema; managed core integration completed-replay và unknown+quota giữ pause. Các stage test dùng synthetic worker marker, không real provider acknowledgment hoặc physical power-cut proof.

## Isolated build và dependency provenance

Runner: `python3 phase4/actions/results/qa-isolated-final/run.py`. Private source copy133files, loại dist/node_modules/tsbuildinfo/.git; fresh internal workspace links và rebuild source, không developer dist. Build/typecheck exit0; full TAP **383PASS/0FAIL/0skipped** =362baseline+11developer+10QA. Actual final logs tại `results/qa-isolated-final/check/`; candidate logs giữ tại qa-candidate.

Reused installed TypeScript5.9.3/@types-node24.10.1/undici-types7.16.0,3trees/252files được so lock versions và file SHA/size/mode+aggregate tree digests trước/sau copy/run. HOME rỗng, envallowlist PATH/HOME/TMPDIR=/private/tmp. Không npm/cache/network/auth configs, **không cold npmci/tarball integrity/publisher authenticity proof**. reproduction.json ghi workspace/source+dependency hashes và unchanged checks. Không demo riêng.

Final source/evidence hash manifest tại `results/qa-final/source-hashes.json`, gồm PLAN/DECISIONS/design/docs10/11/13 và actual copied source; exclude mutable developer REPORT/README/CHANGELOG/checkpoint.

## State semantics và giới hạn

Reservation tồn tại trước effect; pending/unknown cần trusted reconciliation trước admission/recovery/privileged dispatch mới. Outcome completed chỉ ack lúc lease còn live; mất ack hoặc lease hết hạn có thể để pending dù effect đã xảy ra. Supervisor phải fence DB source và thực sự supervise resource termination; API refs không chứng minh callback/OS worker thật đã dừng. Reconciliation không xóa quota/auth pause, claims/policy/history. not-applied cũng không cấp auto-retry; permanent fingerprint tiếp tục chặn.

Hash payload do trusted gateway/host cung cấp; raw repository không thể chứng minh hash mô tả đúng external operation chỉ từ digest. Stored pin/hash refs và immutable SQLite rows không là signed authority hoặc chống DB owner gỡ triggers/forge files. Injected ledger được tin là synchronous persistence contract; durability getter không tự audit storage implementation. Optional memory-only path vẫn tồn tại và không được gọi durable.

Duplicate prevention theo exact canonical payload/project/task, không semantic equivalence của hai payload khác nhau hoặc cross-task/cross-product exactly-once. Receipts là trusted bounded refs, không evidence verifier/service; unknown→reconcile không rollback external side effect. Uncooperative callback và sameUID filesystem TOCTOU còn theo host QA gate; native providers/rule mapping/OS permissions chưa verified và vẫn disabled/unsupported. Không wholePhase4, Phase5, release, merge/deploy hoặc production enablement từ scoped signoff này.
