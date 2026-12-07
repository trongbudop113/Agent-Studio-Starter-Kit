# Thiết kế QA độc lập — Rules UI

Reviewer `/root/phase5_gate_review`, ngày 2026-12-03. Chỉ review thiết kế/source headless hiện có; không production edits, runtime tests hoặc acceptance mới.

Baseline Accounts checkpoint SHA256 `69662f6574d7bf264db21b66d8412e0d31e9094bfabc426e9ce1e6d7afe9bd6a` kiểm tra khớp 30 requirements, 556 source hashes và 213 artifacts. Planning Phase 8 predecessor 5 artifacts và Agent/Role historical implementation 319 artifacts giữ nguyên; Phase 8 vẫn planned.

## Mốc thực tế đề nghị

Catalog/history/detail được lọc theo visible scope, cùng **parent-context current-catalog preview** gắn run hiện tại là nền tảng có ích. Sau đó thêm create draft/approve/discard/archive nếu exact plan authorization + atomic lifecycle receipt đã làm được an toàn. Mặc định main rule-authorizer thiếu thì UI chỉ đọc; không native/provider file writing, memory migration, account/execution action hoặc positive merge.

RuleRepository đã có immutable versions/hashes, draft decisions, latest-version CAS, archived rule block, role availability, fixed scope/kind/key identity và mandatory weakening/archive guards. Reuse validation đó, không tạo evaluator hoặc resolver UI riêng. Rule conflict phải hiển thị blocker, không silent precedence/last-write-wins. Draft creation hiện chưa kiểm mọi điều kiện #publish, nên draft saved không đồng nghĩa publishable hoặc effective.

## Scope/read boundary

Rules có scope trong JSON, không có scope columns. SQL cần phân loại/lọc trước SELECT body_json: global/role được công bố là phạm vi toàn cục (role không có project membership); project chỉ current project; workflow phải có authoritative version thuộc current project; task phải gắn execution/workflow/root hoặc child task thuộc current project. Không nhận arbitrary context IDs từ renderer để mở scope. Detail/history/draft ID lookup cũng phải qua scope guard trước materialization, không chỉ catalog.

Malformed JSON không thể phân loại scope chắc chắn; fail closed hoặc báo corruption rõ ràng, không parse raw foreign content hoặc âm thầm bỏ rule có thể mandatory trong current context. Có thể dùng json_valid + metadata corruption preflight, hoặc index/scope verification nội bộ có transaction; không coi SQLJSON predicate đơn độc là permission boundary.

Catalog/history/detail bounded, keyset/order/dense/coherence/DTO caps; approval/policy/supervisor refs không transport. Rule text là untrusted plaintext, không HTML, file link hoặc instruction thực thi. Verify stored version/hash bằng verifier hiện có. Effective resolution giới hạn 1.000 rules/256KiB phải fail whole, không silently truncate rule set vì page UI.

## Preview semantics cần ghi đúng

`rules.preview({projectId:run.projectId,agentId:run.agentId,taskId:run.taskId,workflowId:run.workflowId})` dùng **workflow root owner**, không phải worknode worker. `planStep` kiểm selector và dùng worker role cùng child task ID dẫn xuất `ws-` + hash(runId,revision); task-scope root rule có thể khác child rule context. Đề nghị mốc đầu chỉ parent preview và ghi rõ context/role/task/current catalog hash. Nếu thêm worker preview, main phải derive child task và validate current worknode/selector/chosen worker; không tự chọn Agent đầu tiên hoặc tạo step reservation để preview.

Immutable historical execution_rules pin là projection riêng; latest-catalog preview không phải rules đang enforced ở execution/run cũ. Thay rule có thể làm next admission stale/context mismatch; không tự sửa memory.ruleVersionHashes hoặc reset recovery/quota/auth để làm preview xanh. Không gọi metadata preview là external permission grant, provider mapping/enforcement hoặc owner proof.

## Lifecycle/transaction

Fixed discriminated IPC, canonical bounded request ID/body/expected version/hash, native confirmation exact scope/text/diff/plan. Main trusted synchronous authorizer riêng, mặc định unavailable; global/role changes ảnh hưởng nhiều project phải nêu rõ. Project root grant chỉ contextual fence, không tự cấp quyền sửa rule toàn cục. Hook snapshot một lần; Promise sai contract không được await/accept và cần drain rejection.

Durable request receipt phải atomic với draft/decision/archive và validate historical body/hash/target/lineage trên replay. Same request/key permutation trả original outcome không mở dialog lại; changed payload conflict. Latest version, pending draft, scope authority, role state, identity và mandatory guards kiểm lại trong transaction trước mutation. Không dùng host-only check để né race trước SQL.

Existing #tx không nested; factor narrow internal in-transaction helpers hoặc wrapper cùng connection được kiểm, không gọi public approveDraft/createDraft từ một outer receipt transaction hoặc expose raw SQL transaction ra renderer. Receipt SQL fault rollback cả lifecycle mutation. Final document/root/authorization guard synchronous ngay trước write; navigation sau commit không đổi outcome thành cancelled.

## Negative QA matrix

- Scoped catalog/detail/history/draft lookup chặn foreign project/workflow/task và corrupt foreign content trước materialization; global/role labels minh bạch, unknown context unavailable.
- Stored rule/hash/body tamper, dense/schema/enum/permissions/bidi/size/coherence, private approval refs/error redaction; pagination không làm effective preview thiếu rule.
- Parent vs worker context, role/task-scope differences, pinned historical execution vs current catalog, conflict/mandatory conflict, stale run/current rules and missing role.
- Draft create saved nhưng cannot approve identity/mandatory weakening; stale version/rule/draft decision/role archive; mandatory archive cấm; no auto publish/discard/migrate.
- In-transaction plan/CAS/guard race, atomic fault rollback, exact replay/reopen/key order/conflicting request/hash/body/lineage tamper.
- Default absent authorizer, hook false/throw/Promise/revoke root, foreign window/subframe/same-URL reload/expiry/singleflight; postcommit truthfulness.
- Actual Electron catalog/history/detail/effective blockers/draft/lifecycle/disabled controls/keyboard/compact/empty/loading/error; no provider/file/memory/execution side effect.

Không đóng toàn bộ Phase 6 bằng Rules UI scoped checkpoint. Native/merge OFF, owner/global authority qualification và Phase 7/8 activation giữ gate riêng. Heavy tests chỉ sau rootDONE/source freeze; QA giữ FAIL và source/dependency provenance, không sửa business code hoặc tăng timeout.
