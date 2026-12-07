# QA độc lập — Phase 3 headless completion

## Phạm vi và gate

Scoped signoff cho **headless Phase3** theo ADR013: cross-provider process fixtures và bounded live memory adoption. Cùng reviewer `/root/phase0_qa`; độc lập implementation, chỉ thêm QA tests/evidence/report. Không real CLI/auth/profile/control/token/network/model, production DB, credential import hoặc physical purge.

Owner đã chấp nhận native disabled như gate enablement riêng; scoped headless PASS cho phép tiếp Phase4 theo điều kiện ADR013. Không gọi native qualification PASS hoặc full application/DB disaster restore. QA này không thực hiện Phase4.

## Design audit và findings

Review trước implementation ở `QA-DESIGN.md` chỉ ra context revision mới chưa đủ ngăn terminal execution cũ publish imported context. Developer thêm durable minimum-epoch barrier; tests kiểm cả reopen và fresh execution sau adoption. Đây là design finding trước code, không fabricated pre-fix runtime FAIL.

QA tìm được **semantic replay bug** trong candidate: dedupe chỉ theo backup envelope digest, nên cùng manifest/sourceDigest được reserialize bằng whitespace thành digest khác và adopt lần hai (context revision3→4). Diagnostic `results/qa-replay-observation/result.json` giữ nguyên là observation; sau developer xác nhận intent one-shot semantic snapshot, QA-C08 assertion thực tế FAIL (`Missing expected exception.`) được lưu riêng `tests.log`/summary. Fix thêm unique index scope+sourceDigest và query reject source hoặc backup digest trùng. Final C08 PASS, không đổi evidence cũ thành PASS.

Candidate suite292 PASS và isolated292 PASS được giữ, nhưng không là final source signoff sau finding/fix. Initial developer compiler/fixture-close-count/claim ordering failures thuộc evidence developer, không phải QA execution của phiên bản cũ.

## Independent negative tests

| Case | Expected và actual cuối |
|---|---|
| C01 ledger preservation | Tạo durable recovery claim và admission proof thật qua coordinator; adoption giữ nguyên row/field values executions/tasks/events/controls/policy/checkpoints/claims/proofs/archives/accounts/auth-operation/bindings, không thêm execution. sourceClaims=unknown, executable=false. PASS |
| C02 stale claim race | Public claim được tạo sau adoption plan cho checkpoint hợp lệ; CAS reject, context/audit không đổi. PASS |
| C03 paused eligibility | Fixture SQL đặt running/quota/authpaused; adoption bị chặn, retry metadata/state không bị clear. Root cross-provider quota test kiểm actual protocol RATE_LIMIT riêng. PASS |
| C04 transaction/authority | Missing/extra receipt reject; trigger fault ở barrier insert rollback context+audit+barrier cùng transaction. Sau gỡ fault retry thành công. Audit update/delete, barrier decrease/delete đều reject. PASS |
| C05 mandatory authority | Mọi requirements/decisions/rules/workflow/completed/pending mismatch và missing current context đều reject. Chỉ knowledge có thể khác. PASS |
| C06 schema8→9/reopen | Genuine drop new tables + schema8 giữ ledger; adoption barrier còn sau reopen, old terminal execution không publish; duplicate bundle reject. PASS |
| C07 execution epoch | New terminal execution sau plan làm plan stale; execution có trước adoption vẫn không publish; execution admitted sau adoption được publish context revision3. PASS |
| C08 semantic replay | Whitespace-reencoded envelope với same sourceDigest bị reject ALREADY_APPLIED; context revision không tăng. PASS |

Developer7 cases chạy source→target khác provider/profile/account bằng actual synthetic JSONL child, giữ stable agent/task và explicit approved rebind: complete/quota/cancel/readback mismatch, no retry/rotation, local close counts; adoption/preservation/CAS/fresh publication. Đây là process composition evidence, không native vendor hoặc side-effect exactly-once proof. Counter là UTF8 fixture units; fixture readback trusted synthetic, không model comprehension.

## Isolated QA và clean reproduction

Final runner: `python3 phase3/completion/results/qa-isolated-final/run.py`. Tạo private temporary source copy, excludes dist/node_modules/tsbuildinfo/.git; build mới dependencies/source. Pinned npmCLI11.6.2 theo metadata, empty HOME/user/global npm configs và env allowlist, TMPDIR=/private/tmp. Cache riêng mới seed chỉ local pinned `_cacache`, không dùng user auth/config/cache hoặc network. `npm ci --offline --ignore-scripts --no-audit --no-fund` exit0 (15 packages).

Final build/typecheck exit0; full TAP **293 PASS / 0 FAIL / 0 skipped** (baseline278 +7 developer +8 QA). Evidence thực tại `results/qa-isolated-final/check/`, không giả lặp một lượt checkout thành isolated. Đây đồng thời là clean-copy reproduction. `reproduction.json` ghi workspace/source hashes/commands/exit codes và source unchanged sau run. `results/qa-final/source-hashes.json` pin source/evidence, gồm DECISIONS/PLAN, không pin mutable developer REPORT/README/STATUS/checkpoint.

## Giới hạn còn giữ

Adoption chỉ existing same scope với approved authority bằng nhau, knowledge-only restore; không fresh/lost DB import, account/claims/proof/policy migration từ backup, hoặc executable checkpoint import. Source claims không có trong portable bundle nên unknown; chỉ target ledger được giữ. Receipt là trusted caller contract, không signed approval/supervisor/side-effect authority. SQL trigger bảo vệ app metadata, không chống owner sửa raw DB/schema. Plan/CAS không undo effect bên ngoài.

Pre-adoption terminal publication fail có thể để orphan content-addressed bytes; không tạo indexed executable checkpoint, không physical deletion. Transaction fault test không thay SIGKILL/publication baseline hoặc chứng minh power cut. Local process cleanup không phải remote acknowledgment. Native tokenizer/effective model/output/tool/sandbox/account qualification vẫn BLOCKED và providers thật không được enable. Những gate này tiếp tục riêng theo ADR013; headless PASS không đổi chúng thành verified.
