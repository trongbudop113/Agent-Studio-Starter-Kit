# Independent acceptance/gate review — Phase 4

Ngày2026-11-29; same reviewer `/root/phase0_qa`. **Headless candidate có scoped evidence; chưa phê duyệt wholePhase4, release hoặc Phase5.** Audit source/docs/evidence, không business edits, tests mới, model/auth/network/command thật hoặc runtime suite mới.

## Kết quả đối chiếu

Đã đọc docs11/16, ADR013–014 và toàn bộ Phase4 PLAN/REPORT/QA/source/tests liên quan. Năm milestone309→325→341→362→383 có scoped QA phù hợp. Không xác nhận business bug mới; không suy thành chứng minh không còn bug. `phase4/STATUS.md` mô tả đúng kết quả/gates, đặc biệt R06PARTIAL, R08SAFE-DENY và G05.

| Docs11 / acceptance | Evidence hiện có | Kết luận và phần thiếu |
|---|---|---|
| Five scopes, mandatory/ordinary conflicts | rules.test, qa-rules, persistence/lifecycle tests | HEADLESS PASS cho typed permissions/cùng key. Role DB-derived; workflow refs chưa workflow graph/authorization service; không semantic inference từ prose |
| Immutable version, preview, effective pin | SQL triggers/CAS, capability-await publish/role/mutation tests, execution snapshot | HEADLESS PASS. ApprovalRef/hash không signed authority hoặc chống DB owner forge schema |
| New runs và approved migration | qa-rule-lifecycle, exact-plan rule-hash-only migration, old-pin/fresh-execution barrier | HEADLESS PASS; không auto-run, rewrite checkpoint hoặc reset claims/policy |
| Supported provider mapping, no silent overwrite | Host envelope + JSONL child/core/journal; native direct-rules rejection | PARTIAL: structured data mapping đúng scope, chưa AGENTS/CLAUDE/GEMINI native qualification. Không overwrite repo không đồng nghĩa vendor-compatible |
| Permissions outside prompt | host-rules/qa-host-rules, action-ledger/qa-action-ledger, SIGKILL/reopen/core integration | HEADLESS PASS trong trusted JS gate. Read là host baseline riêng; sameUID TOCTOU, OS/process/credential và real handlers vẫn chưa verified |
| Merge approval | Gateway always-deny merge, typed merge không có allow | SAFE-DENY; chưa positive owner exact-commit approval/merge service. Không gọi AC08 full feature PASS |
| Templates | rules/GLOBAL-RULES.md và ROLE-TEMPLATES.md hiện diện | PROVIDED ARTIFACTS; chưa import/bootstrap/UI service. Docs11 không tự yêu cầu auto-loader, không invent requirement mới |

Không dùng383tests để tuyên bố toànAC01–13. AC04 chỉ scoped checkpoint/canonical effect replay proof, không external semantic exactly-once; AC06 unsupported/default-disabled còn đúng; AC09 không được qualify từ path checks; AC10 quota không bị reconciliation xóa; AC12 Claude/native vẫn disabled; AC13 release còn blocked bởi external gates. AC01/02/03/11 có historical evidence, review này không reauthenticate/requalify. AC07 retry loop≤3 thuộc docs12/E06/Phase5 chưa triển khai/authorize; action-ID limits không thay thế nó.

## Concrete integration/test gaps

**G05 — full-app AC05 chưa chứng minh cho normal fresh input.** RunInput nhận input/rulePin/controls, chưa bắt buộc authoritative memory revision/approved-decision input binding. Core hash input; RuleRepository.admit kiểm rule hashes/workflow; recovery riêng mới có claim/proof inputHash/contextHash gates. Vì vậy rule pin không chứng minh mọi fresh prompt mang approved decisions/requirements. Đây là source-backed cross-phase integration limit, không captured failing test hoặc guessed regression của resolver. Owner cần quyết định timing/scope trước full-app AC05; audit không tự mở feature scope.

**Nonblocking coverage gap:** chưa tìm thấy focused fault-injection tại cuối insert execution_rules/task-workflow để trực tiếp chứng minh execution/lease/identity/policy/pin rollback cùng nhau. Existing append atomicity, prelease negatives và lifecycle/action rollback tests PASS; source begin dùng same writer transaction/rollback nên chưa xác nhận bug. Khuyến nghị thêm khi sửa admission tiếp, không tự biến thành mandatory test mới hoặc rerun383 cho docs-only audit.

Native instruction/control/tokenizer (G01), OS/process/credential boundary (G02) và owner/exact-commit authority (G03) còn riêng. Catalog limits1000/256KiB, SQLite latency/UI/E2E qualification cũng không được suy là đã đạt; không phát minh performance target hoặc coi UI chưa có là regression headless.

## Evidence verification và recommendation

`results/verification.json`: năm Phase4 checkpoint predecessor links tới Phase3 completion và referenced artifacts khớp; actions baseline244 source paths khớp trước docs update. `verification-final.json`: chỉ README/CHANGELOG khác baseline theo docs-only update; runtime source/tests/scripts/locks/config, approved requirements, QA139source+11evidence và installed dependency252files vẫn khớp.

Runtime gần nhất **383/383PASS, build/typecheckPASS** tại actions/results/qa-isolated-final/check; không chạy lại trong review. Provenance giữ nguyên isolated source build + hash-verified installed dependencies, không cold npmci/registry authenticity mới. Historical FAIL/checkpoints không đổi; final review doc hashes ghi riêng.

Đề xuất owner review candidate headless E05 với G01–G03/G05 rõ ràng. ADR013 chỉ cho Phase3→4 sau headless QA/native-disabled exception; ADR014 ghi activation, không closure/Phase5 approval. Không thay approved requirements, bật native/merge hoặc tự chuyển phase. Nếu owner chọn tiếp E06 cần explicit approval/scope theo docs15, kèm quyết định thời điểm xử lý G05.
