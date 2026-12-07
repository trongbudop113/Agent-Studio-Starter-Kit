# Báo cáo QA độc lập — Phase 0

Ngày: 2026-11-27 theo lịch client (Asia/Ho_Chi_Minh). Reviewer: agent QA độc lập với người viết harness. Chỉ đọc code và ghi test/evidence/báo cáo; không sửa harness hay business code.

## Phạm vi và môi trường

Đã đối chiếu AGENTS.md, baseline tài liệu, Technical PoC, PLAN và code trong poc/. Node v24.22.3, macOS arm64; mỗi lượt chạy tạo Git repository tạm dùng dữ liệu giả. Không đăng nhập, không dùng tài khoản thật, không đọc token, không truy cập mạng. Thử nghiệm sandbox trong quyền môi trường hiện tại, không nâng quyền.

## Lượt kiểm tra ban đầu

Command: `node poc/test.mjs poc/results/qa/tests.json`.

Kết quả lặp độc lập: **14 PASS, 0 FAIL, 1 BLOCKED**. `P09S` bị chặn vì positive control của sandbox không chạy được: `sandbox-exec: sandbox_apply: Operation not permitted`. Đây không phải bằng chứng read-denial hoạt động. Xem `results/qa/initial-tests.json`, `initial-sandbox-evidence.json`, `initial-recovery-evidence.json`.

QA bổ sung thử dữ liệu đối nghịch bằng `node poc/results/qa/adversarial.mjs`. Bốn lỗi được tái hiện ở phiên bản đầu:

| ID | Mong đợi | Kết quả ban đầu | Evidence |
|---|---|---|---|
| QA-01 | Thiếu context bắt buộc phải bị từ chối | Checkpoint rỗng được nhận | initial-adversarial.json |
| QA-02 | Git HEAD khác phải dừng recovery | HEAD khác được nhận | initial-adversarial.json |
| QA-03 | RATE_LIMIT không thể bị completed tiếp sau ghi đè | Status thành completed | initial-adversarial.json |
| QA-04 | Metadata event sai kiểu không được ghi vào audit | executionId object chứa marker giả được sao chép | initial-adversarial.json |

Đã chuyển bug có reproducer cho Developer. Hash source của lượt đầu lưu tại `results/qa/initial-source-hashes.json`.

## Kiểm tra lại sau sửa

Developer đã sửa code, QA chỉ chạy lại và đọc diff. Command: `node poc/test.mjs poc/results/qa/tests.json` và `node poc/results/qa/adversarial.mjs`.

Kết quả cuối: **17 PASS, 0 FAIL, 1 BLOCKED** ở regression; **4 PASS, 0 FAIL** ở bộ case đối nghịch riêng. Không cộng hai bộ thành số AC đạt. Evidence cuối: `results/qa/tests.json`, `results/qa/adversarial.json`, `results/qa/recovery-evidence.json`, `results/qa/sandbox-evidence.json`; hash source cuối tại `results/qa/final-source-hashes.json`.

| Bug | Kiểm tra lại | Kết quả |
|---|---|---|
| QA-01 | Manifest có checksum đúng nhưng thiếu context | PASS: `MANIFEST_FIELD:agentId` |
| QA-02 | Manifest đầy đủ qua positive control, rồi đổi expected Git HEAD | PASS: `CONTEXT_MISMATCH:gitHead` |
| QA-03 | Stream có RATE_LIMIT rồi completed | PASS: dừng ở error, giữ `paused_quota` |
| QA-04 | executionId object chứa marker giả | PASS: `EVENT_METADATA` |

Bài `P04G` còn xác minh worker từ chối thay đổi Git diff trước khi chạy provider/replay effect. Phạm vi reconciliation Git hiện chỉ file fixture `sample.txt`, không phải toàn bộ untracked files/submodule/worktree thật. Readback mới đi qua fake provider với fixture độc lập trong seed; không chứng minh mô hình thật hiểu hay giữ quyết định.

## Giới hạn cần giữ ở gate

- AC01 chưa đạt: ba profile rỗng không xác minh ba identity thật hay logout isolation.
- AC06 chỉ có fake stream/cancel/error; chưa có session thật, native resume hay latency provider thật.
- AC09 BLOCKED: chưa có credential isolation giữa provider processes; distinct directories và helper canonical path không phải security boundary. Path helper cũng chưa xử lý TOCTOU.
- AC04 mới chứng minh crash ở một cửa sổ xác định và reconcile side effect nội bộ SQLite có idempotency key; không chứng minh mọi thời điểm crash, power loss hay external side effect.
- File rename không tương đương fsync và DB transaction cho checkpoint; hash không chống attacker sửa cả nội dung lẫn checksum.
- AC03 registry/approval là dữ liệu giả trong bộ nhớ; chưa có account authentication hay authorization boundary thật.
- AC08 chỉ test exact-hash guard, không thực hiện merge; caller truyền actor owner chưa phải xác thực người dùng.
- AC11 chỉ kiểm tra backup theo allowlist với fixture đã biết; chưa phải scanner đảm bảo mọi artifact không chứa bí mật.
- Không có Phase 1, UI, deploy hay merge. Baseline approved chưa thay đổi.

## Verdict

**BLOCKED cho gate Phase 0 → Phase 1.** Bốn lỗi QA tìm thấy đã qua kiểm tra lại, không còn FAIL trong các case đã chạy. Sandbox thực tế và account/provider thật vẫn chưa xác minh. Các PASS là kết quả case đã chạy, không phải tuyên bố toàn bộ AC01–AC13 đạt hoặc production-ready. Chờ owner phê duyệt rõ ràng; QA không cấp quyền chuyển phase.
