# QA design review — Bounded live memory adoption

Reviewer `/root/phase0_qa`, same account, fixture-only Phase3. Đây là review thiết kế trước implementation, không runtime signoff hoặc thay approved requirements. Chưa sửa business code hoặc chạy real CLI/model/network/auth.

## Thiết kế được khuyến nghị

Adopt vào đúng existing project/agent/task scope trong live fixture journal, có expected current context revision/hash và exact imported digest/manifest digest/plan hash. Chỉ thêm immutable context revision và durable adoption receipt; không đổi identity, accounts/bindings, execution history/policy, pauses, checkpoints/claims/proofs/retention. Imported backup không chứa ledger đầy đủ: không thể gọi source claims là preserved hoặc unclaimed; target ledger được giữ, source ledger là unknown. Không auto-execute, native session resume, recovery claim/reset hoặc physical delete.

Plan cần pin trạng thái quyết định eligibility: context, task execution epoch/state, claims/pauses và adoption barrier. Recompute CAS trong writer transaction trước atomic context+receipt insert. Pin binding/account metadata nếu chúng tham gia authority/eligibility; không đề xuất thêm production approval system ở mốc này. Reject running hoặc chưa reconcile pauses/auth operations theo eligibility policy rõ ràng; tuyệt đối không clear chúng để làm import thành công. Trusted receipt là contract, không signed authority proof.

Không coi approvalRef cho plan là phê duyệt ngầm sửa approved requirements. Với context hiện hữu, kiểm requirements/approved decisions/rules/workflow theo authority đã duyệt; xử lý completed side-effect/pending-action regression bằng policy/reconciliation rõ ràng. Exact source digest/receipt idempotency phải durable để retry không tạo revision thứ hai hoặc làm mất marker. Backup integrity chứng minh bytes/schema/scope, không chứng minh provenance đáng tin hoặc thực tế side effects.

## Finding thiết kế cần giải quyết

Context revision mới làm checkpoint cũ không match nhưng **chưa đủ** để đòi fresh execution. `MemoryRepository.publish` hiện đối chiếu latest revision và terminal/current-epoch execution; có thể ghép context mới vào terminal execution cũ nếu epoch chưa đổi. Cần durable adoption barrier (last admitted task epoch/execution hoặc tương đương) để checkpoint publication chỉ chấp nhận execution được admit sau adoption. Không biến old terminal run thành proof đã xử lý imported context.

## Negative QA dự kiến

- Wrong scope/digest/unknown fields/changed approved authority: không mutation, không execution.
- Stale plan sau context update, execution begin, claim/quota transition: atomic reject, ledger không reset.
- Retry cùng receipt/bundle: exact idempotency hoặc explicit duplicate error; không duplicate revision.
- Crash/rollback boundary: context và adoption receipt xuất hiện cùng nhau; no partial adoption.
- Claimed marker/policy/quota/auth metadata trước/sau không đổi; source claims absent không thành unclaimed.
- Old terminal execution không publish imported revision; fresh admitted terminal fixture mới được publish.
- Cross-provider process fixture: source/target khác provider/account, stable agent/task, approved binding, policy/readback/proof controls fenced; no auto retry/account rotation với quota/cancel/mismatch.
- Isolated source copy build/typecheck/full suite, offline install với pinned local cache; no real provider/account.

Các đề xuất trên cần phản ánh API/PLAN cuối trước signoff; chưa có test result cho code adoption chưa tồn tại.
