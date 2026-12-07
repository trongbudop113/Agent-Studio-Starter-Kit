# Thiết kế QA độc lập — Rules editor/lifecycle

Reviewer `/root/phase5_gate_review`, ngày 2026-12-03. Chỉ design/source audit trước implementation; không sửa production, không runtime PASS mới.

Baseline Rules read-only checkpoint kiểm tra: 30 requirements, 572 source hashes, 231 artifacts và predecessor khớp; SHA256 `619fe1e53b13fa09f226f93fac7986a42dc296f9ef89fc9b6ba5a15639bf6354`. Phase 6 tiếp tục, Phase 8 planned; native/merge OFF.

## Kiến trúc transaction đề nghị

Schema21 immutable lifecycle receipt keyed `(projectId, requestId)` phải cùng transaction với create draft/approve/discard/archive. Reuse RuleRepository validation/immutable storage, không fork resolver hoặc copy #publish policy.

Một private RuleLifecycleRepository có thể giữ RuleRepository trên cùng connection với transaction adapter `fn => { if (!db.isTransaction) throw; return fn(); }`. Chỉ gọi adapter trong outer journal BEGIN IMMEDIATE; không dùng bare fn=>fn hoặc expose instance/raw SQL/transaction ra service/renderer. Legacy repository giữ adapter cũ. Cách khác là factor narrow internal in-transaction helpers có assert tương đương. Không lồng public legacy #tx.

Plan và commit đều normalize canonical snapshot request. Hash bind action, project, scope, body/expectedVersion hoặc draftHash/target version/hash, selected role và source-state cần thiết. Trong commit transaction, đọc lại scoped targets/current catalog/archive/pending decision; so exact plan hash và final synchronous document/root guard trước mutation. Main authorizer riêng, snapshotted synchronous boolean, default missing; Promise sai contract bị từ chối và drain rejection. Native confirmation exact plan/text/scope không phải owner identity proof.

## Scope/identity

Global/Role có ảnh hưởng nhiều project, phải công bố rõ và được trusted rule-authorizer duyệt; project grant không tự cấp global write. Project chỉ current ID; workflow/task dựa authoritative current-project records. Share private SQL scope/preflight helpers của read projection nếu cần, không gọi các public view methods có #tx từ outer transaction.

Draft ID lookup phải SQL scoped trước body parse. Với existing rule ID, kiểm tra cả identity/scope đã tồn tại và proposed scope; không cho renderer tạo draft current-project trên ID thuộc foreign project. Existing scope/kind/key identity phải giữ theo core approval policy. Nếu cho lưu draft chưa publishable thì báo rõ lý do, không gọi saved draft là published/effective.

Core createDraft kiểm schema/version nhưng một số identity/mandatory checks chỉ chạy khi approve/#publish. Approval bắt buộc kiểm lại pending draft hash, latest-version CAS, archive, role availability, stable identity, mandatory weakening. Archive cấm mandatory và phải exact latest version. Không tự discard draft khác hoặc sửa rule đang pin để giải conflict.

## Durable replay/receipts

Create draft replay phải trả exact original draft ID/hash/body, không tạo draft thứ hai. Approve receipt liên kết draft decision → published version/hash và main-generated approval ref; discard liên kết exact decision với rule_hash null; archive receipt liên kết archive target/version/verified nonmandatory rule. Mọi receipt body/hash/request hash/project/action/source/target phải được đối chiếu, không tin hash column đơn độc.

Historical replay không yêu cầu catalog vẫn ở latest version cũ sau các thay đổi hợp lệ tiếp theo; kiểm immutable original lineage. Same request với key order khác vẫn original outcome, changed payload conflict. Current project/root policy vẫn được kiểm trên lookup; deterministic refs/request IDs không phải owner proof. Không trả approval refs/policy/supervisor refs ra renderer.

SQL failure ở bất kỳ insert draft/version/decision/archive/settings/receipt phải rollback toàn bộ. Guard/source state đổi trong gap trước SQL phải bị CAS trong transaction chặn. Post-commit navigation/read failure không được báo CANCELLED giả; lookup authoritative receipt cho phép recover lost response.

## UI/API và gate

Fixed mutation IPC có discriminated create-draft/approve/discard/archive fields, exact bounded schema. Không generic invoke, publish-direct bypass, migrateContext, provider-file write, account/action/execution controls hoặc renderer-supplied approval ref. Context migration vẫn unavailable/gate riêng. Không auto refresh memory.ruleVersionHashes, quota/auth/recovery reset hoặc launch worker.

Read-only Rules UI cần mở bounded scoped draft list/detail và capability status; default thiếu authorizer thì editor/lifecycle disabled rõ ràng. Canonical editor body, immutable identity fields, scope labels, version/plan hash và plaintext diff/confirmation; keyboard/compact/loading/error/cancel/pending/dedupe UX. Native/merge false kể cả declared permission rule có allow hoặc approval-required.

## Negative QA matrix

- Outside-transaction adapter invocation phải fail; atomic receipts với SQL fault tại từng lifecycle write và settings, schema20→21 migration không giả old receipts.
- Current version/draft decision/hash/source role/archive/scope thay trong dialog, callback hoặc gap trước SQL; final CAS trong BEGIN IMMEDIATE, không host-only check.
- Mandatory true→false, mandatory permission deny→allow, mandatory archive; identity scope/kind/key đổi; archived role/rule, duplicate approvals/discards, competing drafts cùng expectedVersion.
- Foreign project/workflow/task rule/draft trước body materialization; existing foreign ID với proposed current scope; malformed/unclassifiable JSON và corrupt archive fail closed.
- Exact retry/reopen/key permutation/lost response, conflicting request IDs/payloads, corrupt receipt body/hash/lineage, historical replay sau legitimate later version/decision.
- Default absent/false/throw/Promise authorizer, revoked current root, global scope authorization, native dialog không tự authorize; foreign window/subframe/reload same URL/expiry/singleflight/shutdown/postcommit truth.
- Dense bounded DTO/editor text/permission enums/hash/correlation/redaction; no approval/auth refs, no unsafe HTML/links or instruction execution.
- Actual Electron editor/create draft/review/approve/discard/archive/error/cancel/readonly/keyboard; historical execution pin/memory/rules enforcement không bị rewrite, migration/native/merge vẫn disabled.

Heavy tests chỉ sau source freeze/rootDONE; independent QA ghi FAIL evidence và final hashes, không sửa business code hoặc thay test/production caps. Scoped lifecycle checkpoint không đóng toàn Rules feature/Phase 6 hoặc kích hoạt phase khác.
