# QA độc lập — Phase 2 headless registry

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Nhánh `codex/phase-2-registry`, owner phê duyệt chuyển phase theo ADR-010. Reviewer/account độc lập giữ nguyên; không đổi reviewer để né giới hạn. QA tự đọc source, chạy build/typecheck/tests và thêm `tests/qa-phase2.test.ts`; không chỉnh business code hay báo cáo lịch sử.

Không chạy real CLI/model/network/login, không đọc control/profile/auth thật. SQLite, migration, multi-connection/process, AccountManager và transport Codex được chạy bằng dữ liệu/process fixture dùng một lần. Guard/provider identityVerified trong fixture không phải bằng chứng account thật.

## Phạm vi review

Đã đọc AGENTS, PLAN, ADR-009/010, database v2/journal/registry, account-manager, thay đổi core admission và tests CRUD/migration/concurrency/quota/status/binding. Registry metadata tách provider/account/profile/role/agent; managed flag lưu trong DB; begin validate binding cùng transaction với lease/execution và role snapshot. Account manager inject ProviderRegistry, không tự bật provider/auth hoặc nhận account override từ prompt.

## Kết quả độc lập

| Command | Expected | Actual | Evidence |
|---|---|---|---|
| `node scripts/check.mjs phase2/results/qa-initial` | Compiler/typecheck/regression và registry candidate đạt | PASS; **102 tests, 0 FAIL** tại thời điểm trước Codex managed cases/QA cases mới | results/qa-initial/summary.json và các log |
| `node scripts/check.mjs phase2/results/qa` | Build/typecheck và full suite cuối đạt | **PASS; 110 tests, 0 FAIL**, exit 0 | results/qa/summary.json, build.log, typecheck.log, tests.log |

Environment: Node v24.22.3, macOS arm64. Source/test/lockfile và evidence hashes ở `results/qa/source-hashes.json`. Tổng 110 có regression milestone cũ, không coi là 110 case Phase 2 mới hoặc số AC hoàn tất.

## Schema, metadata và migration

- UUID/revision/archive giữ lịch sử; optimistic conflict và account/profile duplicate bị reject. Designer được thêm bằng dữ liệu, role rename không sửa execution role snapshot cũ; snapshot run sau dùng revision mới.
- Migration fixture v1→v2 giữ completed execution/events, bật managed mode bền vững; adoption có legacy running/paused_quota không tự map registry mà bị chặn. Reopen bằng constructor cũ/false vẫn không bỏ managed binding gate. Đây là fixture migration được dựng lại catalog v1, không phải kiểm chứng mọi DB production hỏng hoặc mọi migration tương lai.
- Direct registry API là trusted metadata boundary; mutation dùng schema allowlist, provider extra fields không được persist. Journal audit metadata không chứa fixture account email/tool output. Labels là text do trusted caller nhập; không hứa scanner nhận diện mọi secret trong arbitrary text.

QA source review phát hiện `Account.status` ban đầu chưa biểu diễn trạng thái archive local `disabled`, trong khi provider setter còn nhận `disabled` ngoài SDK. Developer đã tách local union và SDK setter. Không có pre-fix runtime FAIL QA cho thay đổi này vì guard được sửa trước lúc chạy negative case; không dựng lại lịch sử.

## Binding, concurrency và async boundaries

Đã tự chạy lại hai-process rebind race: một winner, một CAS conflict; active binding duy nhất mỗi agent/account, old binding vẫn còn history. Running execution chặn rebind/unbind/status/archive/agent mutation kể cả lease hết hạn cho đến reconcile. Quota guard không được bypass bằng status reset, task/profile/account mới, unbind/rebind hay reopen. Manager.execute resolve từ DB và journal kiểm lại ngay trong BEGIN IMMEDIATE, không chỉ kiểm ở memory.

Auth/status reservation tồn tại trong DB suốt await; bind/execution/mutation bị chặn trong lúc pending, provider diagnostics thành fixed code, operation được release khi status failure kết thúc. Approval refs được pin trước async provider lookup; metadata refs không phải hệ thống xác thực quyền approval.

| QA case mới | Expected | Actual |
|---|---|---|
| QA-P2-01 | Caller sửa approval object trong await không đổi refs đã yêu cầu | PASS: persist approval/policy trước mutation |
| QA-P2-02 | Provider `disabled` bị reject, local archive vẫn trả disabled, failure không đổi revision/rò operation | PASS |
| QA-P2-03 | Reservation chưa reconcile sau reopen phải fail-closed | PASS: chặn unbind/execute/status override; đúng trusted operation reference mới release được |
| QA-P2-04 | Resolve binding trước async capabilities không cho execute nếu connection khác đã rebind | PASS: EXECUTION_BINDING_MISMATCH trước record/launch |
| QA-P2-05 | Unbind rồi bind lại vẫn cần approval và lưu refs | PASS: không approval bị reject; approval hợp lệ tạo history tiếp theo |

Approval pinning và unbind/history approval guard được Developer sửa trước lượt test QA cuối; các case hiện PASS, không gọi đó là pre-fix QA failure đã thu được.

## Managed provider integration

Ba case complete/quota/cancel chạy AccountManager → core → CodexAdapter → actual stdio child fixture → SQLite. Account status metadata được đồng bộ qua adapter fixture, binding resolve từ DB, stable IDs/role snapshot đúng khi reopen. Quota không mở process mới khi bị pause; cancel dùng giới hạn local/cleanup của Phase 1. Không có real provider call hoặc enablement default mới trong lượt này.

## Lịch sử FAIL và giới hạn

`results/developer-first/tests.log` giữ một FAIL ban đầu do assertion sai: test đòi operation mới bị reject sau status failure dù revision không đổi và lock đã release. Developer sửa expectation thành revision giữ nguyên và operation mới có thể cấp/release; QA đã đọc log và chạy lại case cuối PASS. Không đổi log đó thành PASS, không mô tả nhầm thành implementation failure do QA tái hiện.

- Operation reservation chưa có TTL/automatic recovery; crash/hanging auth/status có thể để stale reservation fail-closed, cần trusted operator reconciliation. Test QA release bằng reference đã giữ, không chứng minh UI/operator có recovery flow hoàn chỉnh. Không tự timeout/xóa lock để giả remote login đã dừng.
- Binding guards dựa trên durable execution state/lease; local cancelled có thể có trước adapter process đóng. Caller cần consume/return và supervisor cleanup trước hành động cần worker dừng; không có remote acknowledgement/rollback proof từ registry.
- Approval ID/policyRef do trusted caller xác minh/cấp, không phải chữ ký hoặc approval authority; API cùng process/cùng UID có quyền DB không bị mô hình này chặn. Low-level registry không tự kiểm provider terms; AccountManager kiểm injected policy trước bind, core tiếp tục block disabled/untrusted.
- Account cache ready/identityVerified không bảo đảm remote session còn valid ở lần run sau; provider error/auth pause vẫn phải xử lý. Archive/disable chỉ metadata local, không nói đã logout remote.
- Chưa UI/IPC ACL, workflow/memory/native-session persistence/portable recovery Phase 3, full OS security/release hoặc hard delete. Codex mặc định disabled, sandbox unknown/null vẫn chặn untrusted; Claude tiếp tục deferred/disabled.

## Verdict scoped

**PASS cho milestone Phase 2 headless registry và managed fixture integration đã kiểm.** Không có FAIL còn lại trong 110 tests cuối; không có source finding cần sửa thêm trước checkpoint scoped. Không sign-off toàn bộ sản phẩm/release, real-account integration mới, Phase 3, merge hoặc deploy. Những giới hạn và evidence Phase 0/1 vẫn giữ nguyên.
