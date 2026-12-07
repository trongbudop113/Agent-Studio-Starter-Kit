# QA độc lập — Claude/Gemini candidates và Phase 2 lifecycle

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Scope theo ADR-011: thêm candidate parsers/transport và stale-operation/lifecycle, **không Phase 3**. Cùng reviewer/account; không đổi để né giới hạn. QA chỉ sửa QA tests/report/evidence, không business code và không sửa các báo cáo/checkpoint cũ.

QA tự review source, chạy compiler/typecheck/regression và thêm `tests/qa-providers-lifecycle.test.ts`. Không cài hoặc chạy CLI Claude/Gemini/Codex thật, không login/model/network, không đọc auth/control/profile thật. Node binary chỉ dùng làm child fixture với explicit environment; Node hash không phải bằng chứng vendor CLI.

## Kết quả thực thi độc lập

| Command | Expected | Actual | Evidence |
|---|---|---|---|
| `node scripts/check.mjs phase2/providers/results/qa-initial` | Candidate/regression trước QA negatives đạt | Build/typecheck PASS; **136 tests, 0 FAIL** tại thời điểm đó | qa-initial/summary.json và logs |
| `node scripts/check.mjs phase2/providers/results/qa` | Bao gồm negative cases sau fixes đầu | PASS; **146 tests, 0 FAIL**, interim trước watchdog case | qa/summary.json và logs |
| `node scripts/check.mjs phase2/providers/results/qa-final` | Watchdog classification và QA negatives đạt, trước ownership guard bổ sung | PASS; **148 tests, 0 FAIL** | qa-final/summary.json và logs |
| `node scripts/check.mjs phase2/providers/results/qa-ownership-final` | Source cuối sau single-journal ownership guard và toàn suite đạt | **Build PASS, typecheck PASS, 149 tests PASS / 0 FAIL**, exit 0 | qa-ownership-final/summary.json, build.log, typecheck.log, tests.log |

Environment: Node v24.22.3, macOS arm64. Hash source/test/lockfile/plan/policy và final logs tại `results/qa-ownership-final/source-hashes.json`; snapshot 148 trước đó giữ nguyên. 149 có regression cũ; không coi đó là 149 case provider mới hoặc số AC hoàn tất.

## Claude và Gemini candidates

Đã đọc shared headless process/parser, wrappers, fixture và POLICY.md. `HeadlessHost` vẫn là trusted injection boundary, chưa có managed host production/native status/login implementation. Khi không có status callback hoặc policy chưa verified, không giả identity/auth ready. Provider default disabled; SDK sandbox null và core tiếp tục block untrusted.

Actual JSONL child fixtures được chạy qua adapter/account manager/core/SQLite cho hai dialect: text stream, native result + exit status, malformed/oversized/incomplete/nonzero/trailing output, tool rejection, policy guard, cancellation và cleanup. Message/tool args/diagnostic thô không vào audit metadata. Claude thinking/subagent text không được xuất; Gemini quota code không được suy đoán từ arbitrary error text.

QA source review dẫn tới các sửa sau; Developer sửa **trước khi QA negatives tương ứng được thực thi**, nên đây là static findings → retest PASS, không phải pre-fix runtime FAIL đã ghi:

| Finding | Sửa đã review | Negative QA cuối |
|---|---|---|
| Claude api_retry được xử lý trước session scope | Yêu cầu initialized + đúng session trước quota/auth classification | QA-PL01 PASS: wrong-session retry thành PROVIDER_ERROR, không false quota pause |
| text_delta thiếu check inner discriminator | Chỉ content_block_delta hợp lệ; fixture cập nhật đúng discriminator | QA-PL02 PASS: unknown inner type không lộ private marker |
| Gemini bỏ qua explicit conflicting session_id | Field xuất hiện thì phải khớp; không ép field ngoài official schema khi absent | QA-PL03 PASS |
| Chỉ child stdio closed chưa chứng minh process-group exit | Bounded TERM/KILL + ESRCH/group check trước confirmed close | QA-PL08 PASS: không nhận false cleanup confirmation khi leader thoát trước descendant; conservative false được chấp nhận |
| Watchdog timeout dùng cùng classification cancel | Own watchdog timeout phân biệt DEADLINE_EXCEEDED | QA-PL09 PASS: deadline failure, không giả caller cancellation |

QA-PL04 chạy riêng cả hai dialect: sau result mà còn output thì error, không emit private payload hoặc completed. QA-PL05 xác minh close không được confirm thì provider không báo idle. Các test không chứng minh tool bị chặn **trước** thực thi; quan sát tool event không hoàn tác tool bên trong CLI. Host thực tế phải enforce config/hooks/tools/OS policy trước enablement.

Policy report được review như nghiên cứu/thiết kế có điều kiện, không phải QA tự xác nhận hợp đồng hay account plan. Chưa có official CLI version/hash, auth/account/profile isolation hoặc billing evidence cho Claude/Gemini. Không suy parser/fixture PASS thành subscription orchestration permission, API/Vertex billing hay quyền thu thập token. Owner chưa có Claude account; không dựng verification.

## Stale-operation recovery và migration

Đã chạy ledger recovery CAS, stopped=false/unknown proof rejection, receipt persist/reopen, late auth revision fence, hai recovery cùng operation chỉ một winner và v2→v3 migration giữ pending reservation/history/managed flag.

Recovery thành công phải có đúng account/operation/revision, approval/policy refs và trusted supervisor stopped receipt; transaction reset account về unknown, authenticated/identityVerified=false và tăng revision. Late completion cũ không ghi đè status hoặc xóa reservation mới. Recovery không đổi binding/account, không gỡ quota và không dùng tuổi lock/TTL để đoán worker đã dừng.

Supervisor callback và refs là trusted application inputs, chưa phải OS supervisor hoặc approval authority có chữ ký. Callback chưa xong không được coi là proof; chưa biết stopped thì giữ fail-closed. Không có real auth operation hoặc credential read trong các test này.

## Safe shutdown và late callbacks

Manager đóng admission, cancel/return tracked streams, bounded provider waitForIdle; thiếu/hanging idle support không được confirm. Trạng thái streamsClosed/providerCleanupConfirmed/pendingAccountOperations/pendingLocalOperations được tách rõ trước canCloseJournal.

QA phát hiện static gap: recovery có thể xóa reservation DB trong khi callback sync/supervisor cũ vẫn pending; nếu chỉ đếm row, shutdown có thể báo safe rồi callback chạm DB đã đóng. Developer thêm tracking pending sync/recovery trước các test dưới đây:

| Case | Expected | Actual |
|---|---|---|
| QA-PL06 | Old status callback còn pending dù reservation đã recovered thì chưa safe-close | PASS: canCloseJournal=false đến khi callback settle; late stale status bị fence |
| QA-PL07 | Supervisor callback cũ pending, connection khác recover row thì vẫn chưa safe-close | PASS: giữ pendingLocal; late proof không sửa receipt của winner; settle rồi mới safe |

Root lifecycle cases còn xác minh pending auth locks giữ canClose=false, shutdown khi consumer pause, work/bind đang chờ không lọt qua admission đóng, repeat shutdown và local idle unknown/hanging. canCloseJournal không tự close DB; caller vẫn quản lý manager/journal ownership. Confirmation là local cleanup, không remote acknowledgement/rollback hoặc mọi descendant tự tách session trên mọi OS.

Sau lượt 148, Developer phát hiện hai manager dùng cùng journal object có thể tách pending counters, dẫn tới verdict close thiếu callback của manager kia. QA đã đọc guard WeakSet mới và tự chạy case constructor thứ hai bị `JOURNAL_MANAGER_ALREADY_OWNED`; suite cuối 149 PASS. Đây là finding bổ sung của Developer, không phải pre-fix runtime FAIL do QA đã thu được. Ownership giữ suốt lifetime journal instance, không tự release sau shutdown; manager khác cần connection riêng. `canCloseJournal` nói về connection được manager sở hữu, không phải global shutdown mọi connection. Guard không ngăn caller trusted tự chạy raw ExecutionService/DB ngoài manager trên cùng connection; application không được phối hợp các owner độc lập kiểu đó.

## Lịch sử và giới hạn còn lại

Developer-first build PASS nhưng typecheck FAIL do test override async capabilities trên concrete FakeProvider. Đã sửa test cast sang SDK ProviderAdapter, không nới compiler; log giữ nguyên. QA không gọi đó là implementation regression hoặc pre-fix runtime failure mình đã tái hiện. Initial QA 136 PASS không chứng minh những guard bị thiếu đã tồn tại; negatives mới chạy sau source fixes được phân biệt ở trên.

Không timeout rồi tự xóa reservation, không automatic retry/account rotation/fallback, không fake quota cho Gemini. Pending hung callbacks có thể giữ canClose=false; application/supervisor cần reconcile thật, không đóng journal cưỡng bức để giả clean. API low-level cùng process là trusted boundary; không thay renderer ACL/OS permissions. Real provider enablement vẫn **BLOCKED**; workflow/memory/Phase 3/UI/release không thuộc sign-off.

## Verdict scoped

**PASS cho candidate parser/transport fixture integration và Phase 2 recovery/lifecycle API đã kiểm**, 149 tests cuối không có FAIL. Không có source finding chưa xử lý trong phạm vi cases cuối. Không sign-off real Claude/Gemini integration, production launcher, account verification, provider-policy enablement, remote cancellation, merge/deploy hoặc chuyển Phase 3. Báo cáo/evidence cũ giữ nguyên.
