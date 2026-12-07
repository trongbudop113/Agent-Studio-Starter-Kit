# QA độc lập — Accounts UI chỉ đọc

Reviewer `/root/phase5_gate_review`, ngày 2026-12-03. **SCOPED PASS** cho global recorded account metadata/catalog/detail. Không qualification official login, reconnect/disconnect/bind, live account identity hoặc toàn bộ Phase 6. QA không sửa production code.

## Baseline và phạm vi

Đã kiểm tra planning checkpoint Phase 8 SHA256 `f526f68e5832177b057acacbcdeb884047e46356fb87090c7998ebde879ffb87`: 30 requirement hashes theo baseline đã được owner cập nhật, 540 source hashes, 5 planning artifacts. Predecessor Agent/Role và cả 319 implementation artifacts của nó, cùng liên kết lịch sử, giữ nguyên. Planning Phase 8 không kích hoạt implementation hoặc đổi gate Phase 6.

Docs/06 và docs/08 yêu cầu provider/auth/assigned Agent cùng các luồng auth có kiểm chứng. Mốc này đáp ứng phần chỉ đọc metadata đã ghi; reconnect/disconnect/auth-refresh/bind hiển thị unavailable, không coi đó là auth integration đã hoàn tất. Global registry scope được ghi rõ; current registered project/root chỉ là read admission, không project membership hoặc quyền mutation.

## Kết quả kiểm chứng cuối

QA fresh private workspace có **316 source files**, 20 copied installed dependency trees và HOME riêng. `scripts/check.mjs` mặc định hiện tại đạt build/C compile/typecheck/tests: **737/737 PASS**, không fail/cancel/skip. Test command 63.073 ms với declared cap 90.000 ms, concurrency 4; ba bước build/C/typecheck cap 60.000 ms, records errorCode/signal null. Developer default đầu tiên cũng đạt 737/737 trong 76.009 ms. Không đổi cap, concurrency hoặc production budgets để chạy mốc này.

C helper compile mới, manifest source/binary SHA kiểm chứng; fresh desktop bundle đạt. **114/114 Electron checks** trên 15 chế độ đạt, gồm 14 chế độ cũ 106 và Accounts mới 8. Đã xem ba PNG độc lập hiện tại: accounts-catalog, account-detail, accounts-compact. Labels đọc được, global scope, auth đã ghi/chưa kiểm tra lại, verification time chưa có, quota/liveness unknown và action unavailable rõ ràng. Literal HTML trong display name được hiển thị như text; compact keyboard focus thấy được. Không coi injected synthetic auth flags là real provider identity proof.

Source/dependency bytes không đổi trước/sau. 20 dependency trees gồm 1.099 regular files + 14 symlinks được đối chiếu version/hash/size/mode/link; không phải cold npm ci, independent download hoặc publisher signature proof. Electron 45.5.0 chạy host-approved với sandbox/security flags giữ nguyên. Không tài khoản thật, credential store, production data hoặc network install. Schema vẫn 20; không thêm mutation endpoint/AccountManager/provider composition.

## Failure đã tái hiện và sửa

**QA-AC01 business FAIL trước sửa:** synthetic binding bị orphan agent_id; INNER JOIN agents loại mất row, khiến account được chiếu như chưa gán Agent thay vì báo corrupt. Assertion fail-closed thất bại với Missing expected exception. Lưu `qa-orphan-before-fix.log/json` cùng source/dist/test hashes.

Fix dùng LEFT JOIN và xác minh agent presence/UUID/name/revision, cả active assignment và bounded history; không materialize profile refs. QA xác nhận orphan active và historical đều bị chặn. Focused **8/8 +typecheck PASS** sau sửa, toàn bộ cases được chạy lại trong final suite 737.

Developer actual runtime ban đầu 4/8 FAIL do fixture chọn account-flags của row đầu thay vì account UUID đúng; chỉ sửa locator và giữ log gốc, final 8/8 đạt. Đây khác với orphan projection business bug, không được gộp làm source acceptance bypass. QA có sửa typing cho overload wrapper trong test snapshot; không sửa production hoặc bỏ assertion.

## Coverage độc lập

- Orphan active/history và raw SQL boolean ngoài 0/1 phải fail closed; không âm thầm chiếu unassigned/ready/verified.
- AccountViewRepository riêng trong WAL transaction: sau account SELECT, concurrent writer đổi name và kết thúc binding; reader vẫn thấy đồng nhất snapshot cũ. Assertion mỗi SQL nằm trong transaction và không có profile columns hoặc SELECT*.
- Strict dense DTO, raw booleans/enums, unknown/disabled/archived/auth coherence, no freshness timestamp hoặc live verification upgrade; assignment/history identity, duplicate binding, date bound và truncation được kiểm.
- Keyset catalog tối đa 100, cursor/order/no duplicate; detail history tối đa 10 và truncation rõ ràng, DTO frozen.
- Current root grant đổi trong repository read thì service bỏ toàn bộ result, không mutation account revision.
- Fixed bridge correlation/scope/native/actions/profile extras bị từ chối, errors redacted; handler chặn foreign sender/subframe/URL alias và mutation-shaped request trước service.

Repository chỉ SELECT explicit metadata columns, không token/profile/path/auth receipt, không provider calls. StatusCheckedAt null, liveStatusVerified false, native/merge false, authActions unavailable là contract bắt buộc. Pending operation và running/quota/auth flags là recorded journal states, không OS worker liveness, quota còn lại hoặc identity hiện tại.

## Gate còn mở

Official provider auth, account operation supervisor/fencing, credential/OS isolation và mutation UX vẫn cần qualification/gate riêng trước enablement. Không tự account rotation/rebind, không refresh đăng nhập từ nút đọc metadata, không quyền execution từ assignment history. Read-only Accounts checkpoint không đóng toàn bộ Accounts feature hoặc Phase 6; Phase 7/8 vẫn chưa được kích hoạt. Native provider và merge giữ OFF.

Historical Agent/Role 60-second timeout, tasks runtime BLOCKED/retest và cold-start limits giữ nguyên trong predecessor evidence; mốc này không viết lại hoặc chạy lại qualification đó.

Evidence: results/qa-orphan-before-fix.log/json, qa-focused-current.log/json; qa-isolated/reproduction.json, default check logs/summary, helper manifest, 15 runtime summaries và ba ảnh đã xem. Manifest cuối: results/qa-final/source-hashes.json.
