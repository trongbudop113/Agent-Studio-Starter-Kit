# QA độc lập — Rules UI chỉ đọc

Reviewer `/root/phase5_gate_review`, ngày 2026-12-03. **SCOPED PASS** cho scoped catalog/history/detail, parent-context current-catalog preview và historical child-execution pin. Không mở lifecycle/editor/migration/provider-file mutation hoặc kết luận toàn Rules feature/Phase 6 đã hoàn tất. QA không sửa production code.

## Baseline và kiểm chứng cuối

Trước implementation, Accounts checkpoint SHA256 `69662f6574d7bf264db21b66d8412e0d31e9094bfabc426e9ce1e6d7afe9bd6a` khớp 30 requirements, 556 source hashes, 213 artifacts; planning Phase 8 có 5 artifacts và historical Agent/Role có 319 artifacts giữ nguyên. Baseline owner-approved ADR-017 được giữ, Phase 8 vẫn planned.

QA fresh private copy có **327 source files** và 20 copied pinned dependency trees. Default `scripts/check.mjs` đạt build/C compile/typecheck/tests: **754/754 PASS**, không fail/cancel/skip, test command 63.401 ms. Declared test cap 90.000 ms, concurrency 4; build/C/typecheck cap 60.000 ms, errorCode/signal null. Developer first-default cũng đạt 754/754 trong 64.013 ms. Không cap change/fallback/retest full suite để chốt mốc này.

Helper C được compile mới, source/binary SHA manifest kiểm chứng; fresh bundle đạt. **122/122 Electron checks** trên 16 chế độ đạt (15 chế độ cũ 114 + Rules mới 8). Đã xem ba ảnh độc lập current: rules-compact, execution-pin và preview-blocked; labels readable, focus thấy được, historical pin/parent preview tách rõ, conflict chặn preview và lifecycle controls disabled. Quyền hiển thị là declared rules, không quyền OS/provider; native/merge OFF rõ ràng.

Source/dependencies không đổi sau chạy. 20 dependency trees gồm 1.099 regular files + 14 symlinks được đối chiếu version/hash/size/mode/link; không phải cold npm ci hoặc independent publisher verification. Electron 45.5.0 dùng HOME riêng, synthetic fixtures và host-approved execution, giữ sandbox/security flags. Không auth store, provider/account thật, production repo hoặc network install.

Đối chiếu riêng 15 core source files thuộc agent-core/runtime/rule-engine/account-manager và RuleRepository/WorkflowRepository không đổi so với Accounts checkpoint. SQL schema block đối chiếu source copy predecessor không đổi, schema vẫn 20. Chỉ thêm read projection/DTO/service/UI, không đổi resolver/admission/enforcement hoặc lifecycle headless.

## Hai business failures được giữ và sửa

**QA-RU01:** valid JSON nhưng scope.type không phân loại được của một mandatory global rule bị SQL filter bỏ qua; catalog không fail. Evidence `qa-unclassifiable-before-fix.log/json` giữ source/dist/test hashes. Fix preflight SQL xác minh scope object/type và non-global ID trước filtering; unclassifiable scope fail whole, valid-known foreign scope vẫn được lọc trước body materialization.

**QA-RU10:** corrupt archive của mandatory global rule làm parent preview vẫn ready và thiếu rule bắt buộc. Evidence `qa-archive-before-fix.log/json` ghi expected blocked, actual ready. Fix read preflight yêu cầu archive target tồn tại, version đúng latest và mandatory có JSON boolean false; mandatory/dangling/stale archive đều chặn toàn bộ projection/preview. Không sửa core archive API hoặc tự xóa archive.

Sau fixes, **10/10 focused QA +typecheck PASS**, cùng 7 developer cases trong full suite cuối. Initial own run 8/9 PASS có một fixture error: spread RuleVersion.hash vào RuleInput khi publish version mới; sửa fixture bỏ hash, không bỏ assertion. Developer initial fixture dùng sai tên immutable trigger cũng được phân biệt với business bug. Không báo các lỗi fixture thành bypass quyền.

## Coverage độc lập

- Scoped SQL classification/detail/history: known foreign project scope với malformed non-scope body bị lọc trước rules.get; global/role vẫn shared. Workflow/task scopes chỉ thuộc authoritative current project, foreign detail không materialize.
- Actual controlled fake-core execution: parent preview dùng current root-owner role/root task; historical pin dùng worker role/derived child task. Owner/root-task rules không bị nhầm thành worker pin. Publish worker rule v2 không rewrite historical effective pin hoặc workflow cursor.
- Foreign project/run bị từ chối trước parse corrupt execution_rules; corrupt pin và mismatched immutable execution role identity bị chặn.
- Root grant đổi trong read loại toàn bộ result. Mandatory conflict trả blocked/effective null, không sửa memory hoặc rules.
- Toàn bộ selected effective set vượt 1.000 rules hoặc 256KiB bị limits/effective null; catalog phân trang 100 không làm preview silently truncate.
- Strict sparse/schema/scope/flags/approval-ref extras, permissions/DTO shape, correlation và error redaction; fixed bridge không nhận approve action. Main từ chối foreign sender/subframe.

Rule text là untrusted plaintext. Approval refs không transport. Hash/version rows được verifier hiện có kiểm; effective view là refs và declared permission projection, không fresh execution admission, current liveness hoặc owner/OS proof. Read preflight phát hiện các inconsistency đã kiểm, không phải tamper-proof store chống compromised host/DB writer.

## Gate và giới hạn

Lifecycle actions unavailable: chưa có create draft/approve/discard/archive/context-migrate write endpoint hoặc permission grant từ UI. Không gọi RuleRepository mutation, không sửa memory pins, không ghi AGENTS.md/CLAUDE.md hoặc provider files. Latest catalog preview không phải execution pin đang enforced; thay catalog có thể làm admission sau đó stale, UI không tự migrate/reset quota/auth/recovery.

Native provider, merge và các real owner/OS/release gates giữ nguyên. Phase 6 vẫn tiếp tục, Phase 7/8 không tự kích hoạt. Historical timing/cold-start/Account/AgentRole limitations không bị đổi thành PASS mới.

Evidence: results/qa-focused-final.log/json; hai before-fix FAIL log/hash JSON; qa-isolated/reproduction.json, check logs/summary, helper manifest, 16 runtime summaries và ba ảnh đã xem. Final source/reference/evidence manifest: results/qa-final/source-hashes.json.
