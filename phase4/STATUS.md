# Trạng thái Phase 4 — Headless đạt, native/product gates giữ riêng

Ngày 2026-11-29, Asia/Ho_Chi_Minh. Owner đã cho triển khai E05 theo ADR013–014 và các milestone tiếp theo. **E05 headless cùng G05 đã đạt scoped QA400/400. Owner yêu cầu “nếu done thì tiếp tục phase 5”; điều kiện headless được hoàn tất trước khi bắt đầu E06. Không tuyên bố toàn bộ native/product Phase4 đã qualified.** Không sửa approved requirements để biến native/OS/approval gaps thành PASS.

## Đối chiếu E05 / docs11

| ID | Yêu cầu | Kết quả và bằng chứng | Phần chưa được chứng minh |
|---|---|---|---|
| R01 | Global/project/role/workflow/task scopes | PASS headless: pure resolver; authoritative repository derive live role và kiểm task/workflow. [Rules tests](../tests/rules.test.ts), [persistence tests](../tests/rule-persistence.test.ts) | Workflow ID selection là trusted contract, chưa workflow graph/project authorization service |
| R02 | Mandatory constraints không override; conflict chặn | PASS cho typed permissions và cùng instruction key; default deny, ordinary/mandatory conflict và mandatory archive/weakening guards. [QA rules](../tests/qa-rules.test.ts), [lifecycle tests](../tests/rule-lifecycle.test.ts) | Không suy semantic conflict hoặc security intent từ prose khác key |
| R03 | Version/hash immutable, pin effective rules | PASS headless: catalog/SQL immutability, stored execution pin và checkpoint source fences. [Persistence report](persistence/REPORT.md) | Không signed provenance hoặc chống DB owner sửa file/drop trigger |
| R04 | Preview trước run; stale/missing pin chặn | PASS headless: preview hash; recompute sau capabilities await trong begin TX. [Persistence tests](../tests/rule-persistence.test.ts), [QA](persistence/QA-REPORT.md) | Adapter capability flag vẫn là trusted assertion trước qualification thật |
| R05 | Rules mới áp dụng new run; migration phải approved | PASS headless: draft approve/discard, optional archive, old pins giữ nguyên, exact-plan context migration/new revision/fresh execution barrier. [Lifecycle report](lifecycle/REPORT.md), [QA](lifecycle/QA-REPORT.md) | Approval refs chưa là owner authentication/signature; chưa product authoring UI |
| R06 | Adapter maps instruction sang supported format, không overwrite repo | PARTIAL: deterministic immutable JSON envelope + synthetic child integration, không tự ghi AGENTS/CLAUDE/GEMINI. [Host tests](../tests/host-rule-integration.test.ts), [host report](host/REPORT.md) | Codex/Claude/Gemini chưa được qualify mapping/enforcement; native adapters reject rules. Chưa PASS toàn yêu cầu provider mapping |
| R07 | Write/commands/network enforced ngoài prompt | PASS trong trusted headless gateway: rules AND host floor, exact allowlists, tools default none, bounded private file IO. [Host tests](../tests/host-rules.test.ts), [QA](host/QA-REPORT.md) | Chưa OS sandbox, credential isolation hoặc real command/network handler enforcement; same-UID TOCTOU còn mở. Read dùng explicit host baseline riêng |
| R08 | Approval/merge enforced ngoài prompt | SAFE-DENY: merge luôn chặn; không có đường merge vô điều kiện. [Host tests](../tests/host-rules.test.ts), [QA rules](../tests/qa-rules.test.ts) | Chưa dịch vụ xác thực owner/exact-commit approval và Git merge. AC08 chưa được kiểm chứng bằng positive approved merge |
| R09 | Templates | Templates được giữ tại [rules/](../rules/ROLE-TEMPLATES.md), mandatory baseline tại [global rules](../rules/GLOBAL-RULES.md) | Chưa UI/template import service hoặc tự chuyển prose thành machine permissions; các chức năng đó không được suy là đã có |
| R10 | Recovery/replay durable; không lặp effect đã hoàn tất | PASS cho canonical typed payload/project/task: schema12 receipts, reservation-before-effect, SIGKILL/reopen, permanent digest, unresolved admission/recovery gates. [Actions tests](../tests/action-ledger.test.ts), [QA](actions/QA-REPORT.md) | Không external semantic exactly-once/cross-task dedupe; supervisor refs không chứng minh worker đã dừng. Not-applied vẫn không auto retry |
| R11 | QA/checkpoint/evidence | PASS scoped: five milestones có independent QA/checkpoint; current source/evidence/requirements và predecessor hashes khớp. [Review evidence](review/results/baseline-verification.json) | Lượt review không chạy lại build/tests; kết quả tại mốc review là383/383; G05/context sau đó400/400 developer + isolated QA. Không cold npm ci mới |

## Acceptance liên quan

| Acceptance | Kết luận từ Phase4 | Gate còn lại |
|---|---|---|
| AC04 | Durable typed action replay/crash và recovery fences được kiểm thử tổng hợp | Không gán kết quả fixture cho mọi external effect hoặc native session |
| AC05 | Rule pins/stale checks và approved bounded migration có evidence; approved decisions giữ trong immutable memory/checkpoint | G05 đã thêm full authoritative frame + metadata registration/latest-context/input-hash admission proof cho normal memory-backed run. Không chứng minh model comprehension, native effective instructions hoặc owner authentication |
| AC06 | Unsupported native rules bị reject trước host launch, real providers disabled | Cần qualify từng provider trước khi đổi capability; không silently ignore rules |
| AC08 | Merge blocked by default | Exact-commit positive approval/merge service thuộc workflow/Git gate, chưa triển khai |
| AC09 | Metadata-only ledger/audit, protected paths và untrusted/native gates giữ fail closed | Chưa chứng minh cross-profile OS isolation bằng các file/path tests này |
| AC10 | Quota pause không bị reconciliation xóa; không account rotation | Không có scheduler/quota reset approval endpoint mới |
| AC12 | Claude vẫn disabled/deferred | Cần account được phép + policy/auth/isolation/CLI evidence trước enablement |
| AC13 | Bằng chứng runtime cuối400 PASS, 0 fail/cancel/skip; hashes được audit lại | Product/release gate vẫn chặn khi native/OS/approval requirements chưa được kiểm chứng |

Không dùng Phase4 để tuyên bố toàn AC01–13 đạt. AC02/03/11 có evidence ở phase trước, không được tái qualify chỉ bằng review này. AC07 workflow retry/QA loop thuộc E06/Phase5, chưa bắt đầu. Electron UI thuộc roadmap development studio/phase sau, không phải lỗi triển khai mới của gateway headless.

## Gate và bước tiếp

| Gate | Trạng thái | Điều kiện tiếp tục |
|---|---|---|
| G01 Native instruction/control mapping | BLOCKED trước enablement | Official format/binary qualification từng provider, full effective context/budget và tool enforcement, không overwrite repo |
| G02 OS/process/credential isolation | BLOCKED cho workload untrusted/native | External sandbox/process/network enforcement và negative isolation evidence; chmod/path checks không thay thế |
| G03 Owner/approval authority + exact commit | CHƯA TRIỂN KHAI | Trusted application authentication/approval service gắn exact artifact/commit; chỉ refs hiện tại chưa đủ |
| G04 Phase transition | CONDITIONAL HEADLESS APPROVAL ĐÃ ĐẠT | Owner “nếu done thì tiếp tục phase5”; G05 + E05 headless QA400 đạt. Tiếp E06 headless, không bật native/OS/merge hoặc gọi product gate PASS |
| G05 Fresh-run mandatory context binding | PASS HEADLESS | Schema13 core preparation + atomic latest-memory/registered-input proof, whole-frame byte cap, full recovery compatibility và rollback QA. [G05 report](context/REPORT.md), [QA](context/QA-REPORT.md), [checkpoint](context/results/checkpoint.json). Không native/model compliance claim |

Review ở review/ là lịch sử trước G05 và giữ nguyên. Sau G05 QA, E05 headless được chốt trong phạm vi đã kiểm chứng để thực hiện conditional Phase5 của owner; G01–G03 vẫn là gate trước enablement/product feature tương ứng. E06 bắt đầu bằng graph/version/validation headless; XState orchestration, persistence và positive owner approval service sẽ có milestone/QA riêng. Không cài CLI/login/thử account, bật native/merge hoặc đổi approved requirements từ transition này.
