# Technical findings — Phase 8 closing

Ngày 2026-12-07. Tài liệu ghi phát hiện trước closing verdict; không thay final QA/report/checkpoint.

## Những thay đổi đã triển khai

- Database skill summary xác minh profile/catalog và execution pins trước projection; lịch sử theo project/Agent và historical role, có limited flag cho 50 execution gần nhất.
- Evaluation history lọc project trước decode/validation, reuse grader/progress verification và không trả expected output, prompt hoặc approval refs. Benchmark/policy có ID/version/hash; level vẫn derived, không XP/quyền mới/default threshold. Quá100attempt thì fail rõ thay vì âm thầm thiếu dữ liệu.
- Solo operation lists lọc project+Agent trước LIMIT, quá100run báo lỗi. Default main không có execution/supervisor port và mutation authority, nên UI unavailable. Explicit injected host điều khiển coordinator/core/journal; admission pin, account/quota/rules/permission ceilings hiện có vẫn là bắt buộc.
- Fixed request DTO chỉ cho agentId hoặc runId/revision/action; không nhận project, commands, provider/account, controls hay approval từ renderer. Native confirmation bind exact run/Agent; navigation/revision/authority fences và single-use plan giữ trước commit.
- Main-only admissionGuard được core chụp trước async boundary, gọi sau provider capability preparation và trước journal.begin/provider launch. Callback không truyền sang adapter/renderer. Đây là host hook, không thay quyền OS/process cần thực thi ngoài model.
- Host ACK sau first actual event/admission, background stream giữ durable terminal/cleanup/finish; cancel là request, không gán cancelled trước journal. Shutdown track cả preparation và abort; không suy local drained thành actual OS worker stopped. Failure finish giữ run không done và không cho restart/replay.
- Office khóa avatar/create khi operation đang pending hoặc unknown ACK bằng ref đồng bộ. Skill/level/history dùng trong Office và readonly Agent detail. Không có trạng thái sống hoặc progress giả.

## Phát hiện QA và xử lý

1. QA AP06 tái hiện DTO nhận measured level khi evaluated0; sửa check evaluated/evidence-derived counts, level/passed/score/status coherence. Main vẫn xác minh actual grader evidence, DTO không là security boundary thay backend.
2. QA AP08 tái hiện root bị chmod unsafe trong lúc await provider nhưng worker vẫn mở; thêm admissionGuard tại core, test sau sửa provideropens0. Plan precommit guard riêng vẫn kiểm CAS/revision trước launch.
3. QA AP07 phát hiện pending first event chưa được track bởi host.shutdown. Track jobs/controllers trước generator invocation, signal và closing checks, local drain; kiểm không late journal append/advance. Kỳ vọng ban đầu phải chờ provider cố tình bỏ abort vượt bounded core contract; log FAIL giữ nguyên, final test kiểm cancelled journal/no false cleanup/no late success. AP12 kiểm shutdown trong capability preparation không late admission/provider launch.
4. Review AP13 thấy cap100 project-wide có thể che task Agent đang chọn; filter project+Agent trước cap, actual regression100foreignruns và101ownruns được thêm.
5. AP14 xác nhận authority inject chỉ dành handoff/enroll; catalog/profile/solo-profile publication vẫn denied, retry không cấp thêm grants. Default deny không bị nới để test handoff PASS.

## Fixture/build failures được giữ

Initial Node focused10PASS; TypeScript test helper type quá rộng và iterator.return thiếu undefined được sửa sau compiler diagnostics, không đổi business assertions. Electron fixture ban đầu đăng ký ProviderRegistry sai shape, đọc nhầm executionIdentity.agentId và thiếu handoff authority; các lỗi này thuộc harness/config, không biến thành production permission bypass. Measured evaluation fixture ban đầu dùng requirementsHash của task khác, backend từ chối đúng WORKFLOW_HANDOFF_CONTEXT_CHANGED; sửa fixture lấy exact context. Refresh race của fixture được đồng bộ bằng chờ loaded projection, không nới production timeout hoặc kiểm tra.

Electron trong sandbox không launch được; local GUI được chạy bằng quyền kiểm thử phù hợp, profile/HOME riêng. First full check bị clang sandbox deny temporary file; giữ results/developer-sandbox-fail. Full unsharded sau đó build/helper/typecheck PASS, nhưng cap90s dừng tại871case, không assertion FAIL trước timeout; giữ results/developer-unsharded-timeout, không gọi run này PASS.

## Thay đổi runner minh bạch

Suite tăng891→916case. So sánh846test chung đã hoàn thành: tổng case durations baseline305.96s, lượt mới325.99s; 25test mới18.61s tổng case durations (chạy concurrency4). Đây không phải benchmark chứng minh một nguyên nhân CPU duy nhất. Full suite đã sát budget cũ, nên dùng2shard hoàn chỉnh tuần tự, mỗi shard concurrency4/cap90, tổng test budget90→180s; outer check harness120→240s. Exact file manifest, per-shard argv/log/counts, fail/timeout propagation cần QA độc lập xác minh. Không sửa assertions, skip/retry/quarantine hoặc production CLI/core/provider timeouts để lấy PASS.

## Gate chưa mở

Qualification chỉ local/dev opt-in25 với synthetic configured host. Default/managed22 và production/native/OS/supervisor/owner authentication/signing/release gates không thay. Managed25 migration/update/backup/rollback trước packaged rollout vẫn chưa enable. Benchmark calibration thực tế cần policy/bộ đánh giá được duyệt; measured UI chỉ chứng minh synthetic campaign đã chấm, không năng lực tổng quát. CLI availability FAIL ở8.2A giữ inherited risk trước enablement. Final report phải phân biệt Node positive recovery với actual Electron recovery-unavailable coverage; không tuyên bố Electron đã phục hồi worker thật.
