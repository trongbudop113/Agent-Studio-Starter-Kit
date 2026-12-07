# QA độc lập — Agent/Role UI

Reviewer `/root/phase5_gate_review`, ngày 2026-12-02. **SCOPED PASS AFTER TEST-HARNESS SCALE ADJUSTMENT** cho CRUD metadata Agent/Role với global authorization, revision CAS, durable dedupe và detail refs. Không kết luận hoàn tất Phase 6 hoặc mở native/merge. QA không sửa production code.

## Baseline và phạm vi quyền

Checkpoint worktree-registration được kiểm tra trước implementation: 30 requirements, 520 source hashes, 186 artifacts và predecessor khớp; SHA256 `957544ef0c5fb936e904eb9bdb50d5a4f3345d04c9f1bdcf8dd65889be4f0227`. FR-03 và docs/06 yêu cầu Role/Agent UUID ổn định, CRUD và detail. Registry toàn ứng dụng theo schema; memory/checkpoint refs chỉ current project, binding IDs/timestamps là global history và được ghi rõ.

Registered project/root grant không tự cấp quyền sửa global registry. Main synchronous authorization hook độc lập mặc định thiếu trong production, UI chỉ đọc và vô hiệu hóa mutation. Native confirmation là UX, không owner identity proof. Không expose account/auth/bind/rebind/execution/skill/level API.

## Kết quả kiểm chứng cuối

QA dùng **bản sao thứ hai mới**, `qa-isolated-final`, gồm 305 source files và 20 copied installed dependency trees. `scripts/check.mjs` mặc định hiện tại đạt build/C compile/typecheck/tests: **722/722 PASS**, không fail/cancel/skip. Test command chạy 59.028 ms, **declared cap 90.000 ms**, concurrency 4; ba bước build/C/typecheck vẫn cap 60.000 ms. Records có timeoutMs và errorCode/signal (null khi thành công). Đây không phải tuyên bố PASS bằng harness 60 giây ban đầu.

C helper compile mới trong check, source/binary SHA manifest được đối chiếu; bundle desktop mới đạt. **106/106 checks Electron thực tế** trên 14 chế độ đạt, gồm 13 chế độ cũ 93 và Agent/Role mới 13. Đã xem ba ảnh độc lập hiện tại `registry-readonly.png`, `agent-detail.png`, `roles-compact.png`: scope toàn cục, trạng thái thiếu authority, detail project/global labels, disclaimer refs-only và focus/compact layout đọc được. Injected main hook/dialog không qualification owner hoặc human native confirmation.

Source và dependency không đổi trước/sau final run. 20 dependency trees gồm 1.099 regular files + 14 symlinks được đối chiếu version/hash/size/mode/link; không phải cold npm ci, independent download hoặc publisher signature proof. Electron 45.5.0 chạy trên host được cấp quyền, HOME riêng, synthetic SQLite/provider fixtures, sandbox/security flags giữ nguyên. Không auth store, tài khoản thật, production data hoặc network install.

## Các failure và phương pháp retest

- **QA-AR01 business contract FAIL**: sparse memory/checkpoint/binding arrays được nhận do map bỏ qua holes; rule hashes cũng cần dense validation. Giữ `qa-sparse-before-fix.log/json` với source/dist/test hashes. Fix kiểm tra own indices/dense digests; regression cuối đạt.
- Guard mutation ban đầu dùng column workflow_steps.agent_id không tồn tại (developer capture); hardening worker/root-owner tiếp theo dùng JSON path double quotes bị SQLite DQS từ chối. QA-AR05 độc lập capture biến thể SQL thứ hai: 8/9 PASS, operation hợp lệ bị unavailable. Giữ `qa-focused-first-nine.log` và `qa-guard-sql-before-fix.json`. Fix single-quoted json_extract trên body_json; không báo là bypass quyền. Current focused **10/10 +typecheck PASS**.
- Bản sao QA đầu dùng **cap 60 giây**: build/C/typecheck đạt, test command bị dừng ở 60.006 ms, 677 PASS tạm thời, không not-ok hoặc final TAP counts. `qa-isolated/reproduction.json` vẫn FAIL; original source copy/log/hash không bị ghi đè. Bundle và 106 Electron checks trên copy đó chạy tiếp riêng, đạt, không biến full suite thành PASS.
- Sau khi suite tăng lên 722 và root run đã mất 59.612 giây, developer điều chỉnh **test infrastructure**: test-command cap 60→90 giây cùng timeout/error/signal diagnostics. Không đổi test assertions, requirement, concurrency, build caps hoặc production Git 500 ms/call, 2 giây/operation, Electron runtime cap 50 giây. Final root default90 đạt 722 trong 59.034 giây; QA tạo fresh second copy và đạt kết quả cuối bên trên. Không che initial60 FAIL hoặc gọi đó là nguyên nhân OS đã được chứng minh.
- Root tasks Electron mode đầu bị BLOCKED sau 50 giây với empty log, không assertions/final counts; exact same-source/same-cap retest đạt 6 checks, cùng các mode khác đạt 106. Giữ original BLOCKED và retest riêng; nguyên nhân chưa xác định. Cả hai QA copies đạt tasks mode trong tập 106 của mình.

## Coverage độc lập

Mười QA cases nằm trong suite cuối, cùng chín developer cases gồm schema19→20 migration/receipt immutability và legacy-safe display labels. QA kiểm tra:

- Dense detail/refs schema, global authority mặc định absent, false/rejected Promise không authorize và rejection được drain; current root bị thu hồi trong callback ngăn commit.
- Create/update/archive giữ UUID, tăng revision; historical exact replay sau thay đổi tiếp theo, reversed key order và conflicting payload; receipt body tamper với old hash không được dedupe.
- Selected role revision đổi sau prepare hoặc bound account operation xuất hiện trước commit phải chặn; receipt insertion fault rollback cả entity và receipt, cùng request retry hợp lệ sau bỏ fault.
- Navigation cùng URL trong native confirmation, foreign sender và post-commit navigation truthfulness; replay không mở lại confirmation.
- Detail prefilter current project trước parse foreign corrupt memory, redaction account/profile/provider/receipt refs; transport không được nâng artifact verification hoặc đổi scope.
- Keyset pagination giới hạn 100, page cursor đúng và không duplicate; renderer account/path extras bị từ chối trước transport.
- Unresolved workflow và entered recovery ở **project khác** chặn thay đổi worker, distinct workflow root-owner và role của owner. Không tạo fence/cleanup/supervisor proof từ UI. Guard mới chỉ áp dụng luồng UI quản lý; không âm thầm đổi legacy registry semantics.

## Giới hạn và gate còn mở

Detail chỉ hiển thị journal refs/hashes/recorded metadata; không đọc hoặc attest artifact contents, portable checkpoint restore, worker liveness hoặc account identity. Binding history chỉ IDs/timestamps, không credentials/provider/account controls. Archive là soft-delete, giữ lịch sử; không tự launch agent hoặc migrate workflow/rules/context đã pin.

Global write hook production vẫn unavailable; human identity/permission qualification là gate riêng. Native provider, merge, production operator supervisor và recovery mutation không được bật. Historical timing/cold-start limitations giữ nguyên; mốc này không lặp first-use qualification. Whole Phase 6/release gate theo `phase6/COMPLETION-GATES.md`.

Evidence cuối: `results/qa-isolated-final/reproduction.json`, default check logs/summary, helper manifest, 14 runtime summaries/ảnh; evidence cũ giữ trong `results/qa-isolated`, sparse/SQL before-fix artifacts và developer tasks BLOCKED/retest. Manifest source/reference/evidence: `results/qa-final/source-hashes.json`.
