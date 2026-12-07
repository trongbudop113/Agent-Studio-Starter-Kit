# Phase 1 — Tích hợp Codex adapter / execution core / journal

Ngày 2026-11-28 (Asia/Ho_Chi_Minh), nhánh `codex/phase-1-provider-core`. Owner yêu cầu nối adapter với core/journal, kiểm thử persistence, quota pause và cancel toàn luồng. Phạm vi E02 của Phase 1; không chuyển Phase 2.

## Triển khai

Thêm `@agent-studio/runtime` làm composition root chủ động: `createCodexRuntime({journal, adapter, policy})` tạo CodexAdapter, registry và ExecutionService. Core không import provider cụ thể; journal do caller cấp và quản lý lifetime. Registry mặc định của demo cũ vẫn disabled cho provider thật. Policy verification phải được cung cấp rõ từ trusted application code; trường này không tự kiểm chứng điều khoản và không được lấy từ prompt để tự cấp quyền.

Luồng kiểm chứng: RunInput → ExecutionService → CodexAdapter → stdio JSON-RPC child fixture → adapter SDK events → core validate/snapshot → SQLite transaction → consumer. Test không thay adapter bằng FakeProvider; chỉ server phía ngoài là process giả lập. SQLite và transport là implementation thật. Không CLI/model/network/account thật trong mốc này.

Composition không tự login, không gọi model khi khởi tạo. `sandbox=null` của adapter giữ nguyên, core chặn untrusted trước begin/launch. Không mở native resume qua core hoặc persist session ID trong mốc này; API native resume của adapter giữ phạm vi cũ. Không thêm automatic retry, rotation hoặc endpoint gỡ quota pause.

Ví dụ trusted composition (journal/factory được application chuẩn bị và kiểm chứng riêng):

```ts
const {service} = createCodexRuntime({
  journal,
  adapter: {factory},
  policy: {status: 'verified', reason: 'Approved policy review reference'},
});
for await (const event of service.execute(runInput)) {
  // Event audit metadata đã commit vào journal trước thời điểm này.
  consume(event);
}
```

`service.cancel(executionId)` yêu cầu hủy scoped run. Caller vẫn phải consume hoặc return stream và quản lý cleanup trước khi đóng tài nguyên. Không truyền `runInput.trust`/policy từ nội dung model như một quyền thực thi.

## Kế hoạch và kiểm tra

1. Tạo composition root riêng, pin workspace/dependency bằng lockfile, giữ dependency graph core độc lập provider.
2. Chạy child-process fixture qua toàn luồng tới DB thật; dùng connection DB thứ hai quan sát từng event đã commit trước delivery.
3. Đóng/mở lại DB, đối chiếu stable agent/binding/account/project/task, sequence/capabilities và audit metadata. Kiểm marker synthetic không lọt DB/WAL.
4. Structured quota retry-after 3600, 0 và unknown phải thành paused_quota; sau restart execution/account/binding/profile mới vẫn bị chặn trước open process. Không suy unknown là 0.
5. Cancel sau observed turn/message phải có terminal metadata duy nhất, scoped interrupt và bounded process cleanup; peer hoàn tất, task lease dùng lại với epoch mới sau cleanup. Kiểm caller abort, consumer early return và deadline khi pending turn.
6. Signed-out/auth pause, provider error và sai permission provenance phải được persist bằng mã cố định; không browser/login/fallback. Independent QA kiểm thêm edge cases và chạy suite riêng.

## Findings và giới hạn

Persistence ở đây là durable **audit metadata**, không lưu message text, tool arguments/output, account email hoặc native session ID. Reopen test không đồng nghĩa physical power-cut proof hoặc portable checkpoint production; crash/fencing foundation có evidence riêng, không tính lại thành test mới.

Core có thể commit cancelled trước khi cleanup process adapter hoàn tất. Test chờ confirmed close riêng và kiểm admission sau cleanup; cancelled không có nghĩa remote interrupt được acknowledge hoặc side effects đã hoàn tác. Consumer đang dừng đọc cần resume/return để stream và cleanup tiến triển; caller phải quản lý stream lifetime, không đóng journal khi consumer còn chạy.

Task paused_quota vẫn fail-closed, kể cả retry-after đã qua: chưa có owner-resolution/scheduler endpoint. Đây là hành vi hiện tại được giữ nguyên, không tự thêm chính sách retry hoặc đổi account. Cấu hình runtime là trusted boundary, không giải quyết Electron IPC/UI hoặc account manager.

Không real-provider smoke mới; evidence real streaming/native resume/local cancel ở CODEX-REPORT.md thuộc milestone trước. Claude vẫn DEFERRED/DISABLED. Không merge, deploy, commit hay claim toàn Phase 1/release hoàn tất.

## Evidence và checkpoint

**Build PASS, typecheck PASS, 91 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở cả lượt developer cuối, QA độc lập và bản copy cài sạch. Tổng 91 gồm 74 regression cũ + 11 integration cases developer + 6 negative cases QA, không phải 91 case mới hoặc số AC đạt. Node v24.22.3 / macOS arm64. Không có finding cần sửa implementation từ QA đợt này.

| Check | Command / evidence | Kết quả |
|---|---|---|
| Developer cuối | `node scripts/check.mjs phase1/results/integration-developer-final` | Build/typecheck/91 tests PASS |
| Independent QA | `node scripts/check.mjs phase1/results/integration-qa` | Build/typecheck/91 tests PASS |
| Clean copy, không dist/node_modules/tsbuildinfo | pinned npm ci --offline --ignore-scripts, rồi check | Install/build/typecheck/91 tests PASS |

QA còn kiểm duplicate task bị chặn trước launch, terminal quota replay idempotent và conflict bị từ chối, early return trước open, pre-aborted không leak admission, deadline trong initialize và malformed stdio được persist bằng fixed error. Details ở INTEGRATION-QA.md. Không cộng các lượt chạy lại thành test cases riêng.

Developer: `results/integration-developer-final/`; clean offline install: `results/integration-repro-final/`; QA độc lập: INTEGRATION-QA.md và `results/integration-qa/`. Kết quả cuối và source/evidence hashes chốt tại `results/integration-checkpoint.json`; checkpoint trước `results/codex-checkpoint.json` giữ nguyên.
