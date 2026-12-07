# QA độc lập — Rules editor/lifecycle

Reviewer `/root/phase5_gate_review`, ngày 2026-12-03. **SCOPED PASS** cho controlled draft/approve/discard/archive metadata với exact authorization plan và durable receipt. Không qualification owner identity, context migration, provider files, native/merge hoặc toàn bộ Phase 6. QA không sửa production code.

## Baseline và kết quả cuối

Rules read-only checkpoint SHA256 `619fe1e53b13fa09f226f93fac7986a42dc296f9ef89fc9b6ba5a15639bf6354` đã được đối chiếu trước implementation: 30 requirements, 572 source hashes, 231 artifacts và predecessor khớp. Các gate/Phase 8 planned giữ nguyên.

Sau final source freeze (bao gồm CSS wrap và runtime width assertion), QA dùng **fresh second source copy**, `qa-isolated-final`: **338 source files**, 20 copied installed dependency trees, HOME riêng. Default `scripts/check.mjs` đạt build/C compile/typecheck/tests: **771/771 PASS**, không fail/cancel/skip. Test command 70.243 ms, declared cap 90.000 ms, concurrency 4; build/C/typecheck cap 60.000 ms, errorCode/signal null. Không thay cap hoặc fallback. Developer final cũng đạt 771/771 trong 66.818 ms.

C helper compile mới và manifest source/binary SHA kiểm chứng; fresh bundle đạt. **133/133 actual Electron checks** trên 17 chế độ đạt, gồm 16 chế độ cũ 122 và lifecycle mới 11. Đã xem ba ảnh độc lập hiện tại: lifecycle-compact, retry-reconciled, lifecycle-unavailable. Receipt hash/thông báo compact wrap đầy đủ, retry hiển thị durable outcome, default thiếu trusted authorizer khóa field/actions. Synthetic injected dialogs/authorization không chứng minh human owner identity hoặc native confirmation qualification.

Source/dependencies không đổi trước/sau final run. 20 dependency trees có 1.099 regular files + 14 symlinks, đối chiếu version/hash/size/mode/link; không cold npm ci hoặc independent publisher verification. Electron 45.5.0 dùng host approval, sandbox/security flags nguyên trạng, synthetic SQLite/fake provider data; không tài khoản thật, auth store, production data hoặc network install.

## Business failure và visual correction

**QA-RLC01 FAIL trước sửa:** sau create draft, sửa riêng receipt plan.body.value rồi recompute planHash/body_hash; cùng request và immutable draft/result vẫn được lookup chấp nhận. Assertion CONFLICT thất bại với Missing expected exception. Đây là audit-plan coherence gap, không báo thành mutation/permission bypass. Giữ qa-receipt-before-fix.log/json và source/dist/test hashes.

Fix ràng buộc action-specific plan: request body/base hash/null draft hash và expected prior version cho draft; oldBody/baseHash đối chiếu immutable prior rule; approval/discard liên kết exact draft/decision; archive liên kết exact verified target. QA retest năm biến thể rehashed body/baseHash/draftHash/oldBody/immutable-old value đều bị từ chối. Nested scope key-order và frozen normalized oldBody được source audit phát hiện/sửa trước runtime repro; không gọi đó là business FAIL đã capture.

Developer visual review phát hiện long receipt notice bị cắt trong compact panel. Fix CSS overflow-wrap:anywhere và runtime notice-width assertion. Source freeze bị thu hồi hai files; QA dừng đúng process tree bản sao đầu bằng TERM descendants/INT runner. Evidence cũ lưu `qa-isolated/superseded.json`: **superseded vì freeze bị thu hồi, không phải test FAIL hoặc final PASS**. Bản sao mới phía trên kiểm source cuối. Developer fixture syntax wrapper failure trước qualified lost-ack case và lỗi typecheck do thiếu declaration cho main JavaScript import được giữ riêng; sửa wrapper/annotation test, không báo thành production acceptance bypass.

## Coverage độc lập

Focused **9/9 +typecheck PASS**, cùng tám developer cases nằm trong final 771 suite:

- Receipt rehash logical coherence; exact nested scope key permutation, original draft/approval replay sau version mới, conflicting payload.
- Competing published version hoặc draft decision sau prepare bị transaction CAS/pending guard chặn, không receipt giả.
- Receipt insertion SQL fault tại cả bốn actions rollback draft/version/decision/archive/settings/receipt; không partial writes hoặc publish ngầm.
- Foreign rule/draft SQL scoped trước malformed body parse; renderer không rescope foreign ID vào current project.
- Mandatory flag/permission-deny weakening, mandatory archive, archived role scope bị từ chối, không mutation.
- Default absent authorizer, native-dialog same-URL reload, current root thu hồi trong trusted callback; exact retry không gọi dialog lần nữa.
- Private RuleRepository adapter không cho write khi outer SQL transaction thiếu; migration/approval-ref extras bị bridge từ chối và private error redacted.
- Schema20→21 tạo empty receipt table, không giả lịch sử cũ; durable lookup hoạt động sau reopen.

Core RuleRepository validation/legacy behavior được reuse qua private same-connection adapter có db.isTransaction guard; journal outer BEGIN IMMEDIATE bao cả lifecycle và receipt. Native dialog không tự cấp quyền: main synchronous authorizer riêng mặc định thiếu; current project/root/document guard và exact plan được kiểm trước commit. Global/Role scope có label ảnh hưởng nhiều project, không suy quyền ghi từ project read grant.

## Giới hạn và gate

Draft saved không có hiệu lực; approve/archive thay current catalog cho admission sau, có thể làm context cũ mismatch. Không tự migrate memory, rewrite execution pin lịch sử, reset quota/auth/recovery hoặc launch worker. Parent current-catalog preview vẫn khác child worker admission/historical pin. Context migration và provider file writing không có action endpoint. Main-generated refs/receipts không phải signed owner identity proof.

Production thiếu authorizer vẫn read-only; fixture configured path chỉ kiểm contract. Native provider, merge và các owner/OS/release gates giữ OFF/chưa qualification. Không đóng toàn bộ Rules feature hoặc Phase 6, không kích hoạt Phase 7/8. Evidence lịch sử/timing/cold-start limitations giữ nguyên.

Evidence: qa-focused-current.log/json, qa-receipt-before-fix.log/json; superseded original run; qa-isolated-final/reproduction.json, check logs/summary, helper manifest, 17 runtime summaries và ba ảnh đã xem. Final source/reference/evidence manifest: results/qa-final/source-hashes.json.
