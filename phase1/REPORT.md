# Phase 1 — Provider SDK/core, milestone foundation (lịch sử)

> Mốc mới nhất: [INTEGRATION-REPORT.md](INTEGRATION-REPORT.md), [INTEGRATION-QA.md](INTEGRATION-QA.md) và `results/integration-checkpoint.json`.

> Cập nhật: foundation và Codex adapter candidate đã qua QA độc lập; xem [CODEX-REPORT.md](CODEX-REPORT.md), [QA-REPORT.md](QA-REPORT.md) và checkpoint mới `results/codex-checkpoint.json`. Phần bên dưới ghi nguyên trạng lượt foundation ban đầu, gồm blocker reviewer khi đó; không phải trạng thái hiện tại.

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Nhánh `codex/phase-1-provider-core`. **Implementation milestone đã có; developer checks PASS. QA độc lập chưa thực hiện, chưa đóng milestone hoặc tuyên bố toàn Phase 1 hoàn tất/release-ready.**

## Quyền và phạm vi

Owner nói rõ: “tôi chưa có tài khoản nên test lại sau. tiếp phase 1 nha”. ADR-009 ghi nhận quyền chuyển Phase 1 và hoãn Claude, không sửa ADR-001–008 hay biến evidence Phase 0 còn BLOCKED thành PASS. Không cài/test account Claude, không tự chọn API/cloud billing. Các PoC và hạn chế cũ được giữ làm lịch sử.

Đợt này hiện thực E02 theo sprint plan: contract TypeScript và fake adapter contract tests, thêm execution/journal primitive cần cho durable events. Chưa xây UI/Electron, account/role CRUD, workflow engine XState hoặc dịch vụ checkpoint production của các phase tiếp theo. Không merge/deploy/commit tài liệu owner. Repo vẫn chưa có commit đầu tiên; branch riêng giữ nguyên mọi file untracked ban đầu.

## Đã triển khai

| Package | Trách nhiệm | Ràng buộc chính |
|---|---|---|
| `packages/provider-sdk` | Typed capabilities, profile reference, auth/status, event union, execute/cancel, optional resume/usage; injected registry | Unknown capability là null; disabled/unsupported có lỗi rõ; không nhận credential payload hoặc load plugin theo đường dẫn từ model |
| `packages/agent-core` | Execution service, snapshot context, validate stream, cancel/deadline, quota/auth pause | Chỉ import SDK, không import implementation provider; agent/task/project/binding/account độc lập provider; không retry/rotation tự động |
| `packages/database` | SQLite execution journal và lease authority | WAL/FULL, event+state atomic, sequence/idempotency, single running execution/task, expiry/fencing/restart |
| `packages/providers/fake` | Adapter thực thi contract bằng fixture có kiểm soát | Không model/network/shell/auth thật; identityVerified=false; nativeResume/usage/sandbox không được fake là supported |

Composition root nằm trong `scripts/demo.mjs`; fake enabled cho fixture, Codex và Claude đều có trạng thái disabled/reason. Đăng ký provider không verified policy bị chặn. Registry không expose raw adapter qua list; capability snapshot được pin cho execution.

Execution input được copy trước async boundary để caller không đổi binding/profile/ID giữa chừng. Stream phải đúng execution ID, sequence và event schema; duplicate started, sequence sai, kết thúc thiếu terminal và provider exception dẫn đến mã lỗi cố định. Unknown fields không được chuyển nguyên xi thành event chính thức.

Cancel theo execution ID không tác động peer. Caller AbortSignal, pre-aborted request, deadline, provider treo next/cancel/return đều có case kiểm thử. Cancel RPC abstraction được gọi ngay cả khi consumer tạm dừng đọc sau yield. Đồng hồ monotonic kiểm tra lại sau async call để không nhận completion quá deadline chỉ vì timer callback chưa có cơ hội chạy.

## Persistence và quyền thực thi

Journal lưu **metadata đã allowlist**, không tự persist message text, tool arguments/results hoặc raw exception. Đây không phải lời hứa phát hiện mọi secret trong mọi chuỗi. SDK chỉ dùng profile reference opaque; không đọc auth store/token. Tool events được biểu diễn nhưng core không tự chạy command/tool.

Event và execution state commit trong cùng SQLite transaction trước khi yield. Event ID dựa trên execution+sequence; duplicate giống nhau idempotent, conflicting duplicate bị reject. Lease TTL theo deadline + buffer; process khác không được cướp lease chưa hết hạn. Restart chỉ fence execution hết hạn thành interrupted, giữ events/history, **không tự replay provider hay external side effect**.

Task đã paused_quota không thể được chạy lại bằng execution/account/binding mới. Milestone này chưa có owner-resolution/scheduler API để bỏ pause: trả `TASK_PAUSED_QUOTA` rõ ràng thay vì âm thầm retry hoặc đổi tài khoản. Retry-after 0/unknown/giá trị lớn được giữ đúng.

Request untrusted bị chặn nếu thiếu capability sandbox và cấu hình enforcement từ caller trusted. Flag đó chỉ là guard ở core, không tự tạo sandbox OS và không được lấy từ prompt/model để tự cấp quyền. Hiện chỉ fake adapter được bật, sandbox=false nên không nhận untrusted request. Khi làm Codex adapter thật phải gắn process launcher/permission profile thực tế đã kiểm chứng; không dùng flag thay cho enforcement.

## Build và typecheck

Node thực tế v24.22.3/macOS arm64. TypeScript 5.9.3, @types/node 24.10.1 và transitive dependency được pin trong `package-lock.json`; không cần dependency runtime ngoài Node. Target và engine giới hạn Node 24.x (từ 24.10) cho milestone này.

Host ban đầu không có npm trên PATH. Đã bootstrap npm 11.6.2 trong private temp, kiểm SHA-512 SRI rồi cài workspace dev dependencies với user/global npm config rỗng, env allowlist, `--ignore-scripts --no-audit --no-fund`. Không global install hoặc đọc config/auth npm của owner. Script tái lập ở `scripts/bootstrap-dev.py`.

`node scripts/check.mjs` chạy compiler build thật, typecheck tests thật và Node test runner, không đánh đồng Node type stripping với typecheck. Build/typecheck cuối đều exit 0; log ở `results/developer/`.

## Contract/integration tests

**35 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** trong lượt developer cuối. Evidence: `results/developer/tests.log`, `summary.json`.

Các nhóm case có ý nghĩa:

- Registry duplicate/unknown/disabled/policy gate, capability unknown/unsupported/method inconsistency, fake auth/profile separation.
- Ordered stream, selected-run cancel, malformed identity/timestamp/sequence/retry-after và bỏ unknown payload.
- Completion durable qua reopen, quota/auth pause, error/throw/abrupt stream, terminal quota không bị completed phía sau ghi đè.
- Input mutation qua async boundary, pre-aborted/invalid signal không leak active state, arbitrary AbortSignal reason không lọt log/event.
- Timeout với provider hợp tác và không hợp tác, synchronous exception và blocking work, cancel khi consumer đang ở yield, consumer return cleanup.
- Hai connection tranh task, cross-project mismatch, ordered/idempotent append, event/state rollback, expiry fence và bảo toàn binding/agent history.
- Worker process SIGKILL sau event đã commit, mở lại DB và recover expired execution; symlink/shared-permission DB path bị từ chối.

Ba demo `complete`, `quota`, `cancel` trả lần lượt completed, paused_quota, cancelled; chỉ fixture. `results/developer/demo-summary.json` và từng log lưu actual output.

## Cài sạch và khả năng tái lập

Đã chạy bản copy mới trong temporary workspace, không copy `node_modules`, `dist` hoặc tsbuildinfo; `npm ci --ignore-scripts --offline` dùng cache pinned rồi build/typecheck/test/demo. Kết quả cuối tại `results/repro/summary.json` và logs. Đây là kiểm tra developer bổ sung, **không phải QA độc lập**.

## QA độc lập

Đã giao cùng reviewer theo yêu cầu repository. Reviewer báo chưa review source hoặc chạy bất kỳ check Phase 1 nào và dừng vì giới hạn tài khoản, không đổi account/reviewer để né giới hạn. Báo cáo trạng thái tại [QA-REPORT.md](QA-REPORT.md). Không lấy QA PASS của Phase 0 gán cho code mới.

Thông tin reviewer cung cấp: automatic approval review trước đó đã từ chối một **lượt elevated legacy regression Phase 0** do usage limit; hành động đó không chạy. Đây là lỗi khả dụng, không phải kết luận test nguy hiểm. Phase 1 independent checks chưa được thực hiện, nên milestone chưa có sign-off.

## Rủi ro và việc còn lại

1. Chưa có independent QA Phase 1; cần review code, negative cases và chạy suite trước khi đóng milestone.
2. Real Codex transport/official auth integration chưa được port từ PoC sang adapter production. Claude hoãn theo owner; capabilities không giả lập.
3. SQLite sync transactions và busy timeout có thể trì hoãn event loop dưới contention; bản desktop cần DB/process worker boundary và đo UI responsiveness. Core deadline không preempt được CPU-bound JavaScript ngay lập tức; provider thực phải là process được supervisor kiểm soát. Không load arbitrary in-process plugin.
4. TTL dùng wall-clock để phục hồi qua process; clock jump và quản lý lease dài hạn cần được kiểm chứng khi thêm orchestrator. Hiện timeout được bounded và expired worker không được ghi tiếp.
5. Schema journal v1 là schema nhỏ cho execution primitive, không thay SQL logical schema toàn sản phẩm. Final migrations/retention/delete policy vẫn cần review. Chưa có snapshot/portable checkpoint production integration, workflow approvals hoặc side-effect executor.
6. POSIX filesystem guard nhắm macOS-first; không tuyên bố Windows support, toàn bộ OS credential isolation, renderer IPC hay installer/signing đã triển khai.

## Checkpoint và next step

`CHECKPOINT.md` và `results/checkpoint.json` ghi authorization, source hashes/diff, bằng chứng, blockers và bước tiếp. Không chứa auth/profile thật. Chưa merge/deploy, chưa Phase 2.

Tiếp theo trong Phase 1: independent QA milestone foundation khi reviewer khả dụng, sửa finding nếu có, rồi port Codex transport với contract/process enforcement tests. Claude tiếp tục disabled đến khi owner có account và cho phép kiểm thử sau. Không xin lại quyền bắt đầu Phase 1 đã được owner cấp.
