# QA độc lập — tái kiểm tra Phase 0 ngày 2026-11-28

Ngày theo múi giờ Asia/Ho_Chi_Minh. Reviewer QA độc lập với Developer. Không sửa harness, worker, test runner hoặc evidence cũ. Chỉ thêm reproducer, evidence và báo cáo tái kiểm tra. Không dùng tài khoản thật, credential, network hay cài phần mềm.

## Môi trường và phương pháp

Node v24.22.3, macOS arm64, Git fixture dùng một lần trong thư mục tạm. Đối chiếu TECHNICAL-POC.md, AC01–AC13 và báo cáo hiện có; chạy regression rồi thử các edge case chưa có. Evidence mới nằm trong `poc/results/recheck-2026-11-28/qa/`; source hash ban đầu tại `source-initial.json`.

## Kiểm thử ban đầu

Command: `node poc/test.mjs poc/results/recheck-2026-11-28/qa/regression-initial.json`.

Kết quả: **17 PASS, 0 FAIL, 1 BLOCKED**, process exit **0**. `P09S` không khởi tạo được sandbox trong môi trường lồng; đây không phải PASS của isolation. Regression chỉ thử retryAfter=60 và abort signal ngoài, nên không phát hiện các lỗi contract bên dưới.

Command bổ sung: `node poc/results/recheck-2026-11-28/qa/edge-cases.mjs`.

Kết quả ban đầu: **1 PASS, 8 FAIL**. Expected/actual đầy đủ tại `edge-initial.json`; trạng thái process runner được lưu tại `runner-process.json`. Đã chuyển reproducer cho Developer trước khi sửa.

| ID | Mong đợi | Phát hiện ban đầu | Liên quan |
|---|---|---|---|
| RQA-01 | Giữ retryAfter=3600 từ provider | Bị đổi thành 60 | AC10, docs/08 |
| RQA-02 | Unknown vẫn unknown; 0 giữ nguyên | Tự gán 60 | AC10, capability/data không giả |
| RQA-03 | cancel=true phải có cancel(runId) hoạt động | Method không tồn tại; chỉ abort ngoài | AC06, docs/07 |
| RQA-04 | Artifact map rỗng bị từ chối trước publish | Ghi manifest không thể restore | AC04/AC05 |
| RQA-05 | Blob content-addressed hỏng không bị ghi đè âm thầm | saveCheckpoint ghi đè/“sửa” blob | AC04, artifact immutable |
| RQA-06 | Readback thiếu context phải fail-closed | validateReadback({}, {}) trả true | AC05 |
| RQA-07 | Approval phải gắn commit cụ thể | undefined head/hash vẫn trả true | AC08 |
| RQA-08 | Mandatory BLOCKED không trả process thành công | Exit 0 dù sandbox BLOCKED | AC13 |
| RQA-09 | Expected context thiếu phải dừng restore | Đã chặn đúng | AC05 — PASS |

## Kiểm tra lại sau sửa

QA chạy độc lập hai command, không sửa code Developer:

- `node poc/test.mjs poc/results/recheck-2026-11-28/qa/regression-final.json`: **20 PASS, 0 FAIL, 1 BLOCKED**, process exit **2**, gate **BLOCKED**.
- `node poc/results/recheck-2026-11-28/qa/edge-cases.mjs poc/results/recheck-2026-11-28/qa/edge-final.json`: **9 PASS, 0 FAIL** cho bộ edge case riêng. Không cộng số case này thành số AC đã đạt.

Bảy nhóm lỗi với tám case FAIL ban đầu đã được kiểm tra lại: retryAfter 3600/0/unknown giữ đúng; `cancel(runId)` dừng stream; artifact rỗng không publish; blob hỏng không bị overwrite; readback thiếu field bị chặn; merge thiếu hash cụ thể bị chặn; runner thể hiện BLOCKED bằng exit 2. Các evidence ban đầu được giữ nguyên. Source hash cuối nằm trong `source-final.json`.

**Snapshot history vẫn chưa triển khai:** `manifest.json` là con trỏ latest có thể bị thay thế; chỉ content-addressed blob được bảo vệ khỏi overwrite trong đường save. Không đánh dấu immutable snapshot history, fsync hay DB manifest transaction là đã sửa/đạt. Quyền filesystem cùng UID và thao tác ngoài harness cũng chưa bị sandbox production ngăn chặn.

## Sandbox ngoài môi trường lồng

QA đã đọc `poc/sandbox-probe.py` và evidence Developer chạy ngoài nested sandbox tại `results/recheck-2026-11-28/sandbox-host-probe.json`; QA không tự chạy probe nâng quyền. Evidence có positive control đọc marker own, unsandboxed control đọc foreign marker, và negative controls bị từ chối khi đọc trực tiếp hoặc qua symlink: **PASS cho cơ chế OS marker-read này**.

Không được thay kết luận đó thành AC09 PASS: policy `allow default` rồi deny một literal file chưa cô lập provider/process/account thật, Keychain, network, environment hay toàn bộ profile. Kết quả nested BLOCKED vẫn đúng trong môi trường QA đã chạy.

## Khoảng trống còn lại so với Technical PoC

| AC | Đánh giá QA |
|---|---|
| AC01 | BLOCKED: chưa có ba identity account được phép, concurrent model runs và logout isolation |
| AC02 | Chứng minh fake registry thêm Designer và workflow list pin; chưa engine production |
| AC03 | Fake UUID/history/lease guard; chưa account thật, giao dịch registry hay authorization thật |
| AC04 | SIGKILL một cửa sổ, SQLite journal reconcile; chưa power loss, immutable snapshot history/DB manifest transaction, toàn bộ Git repo và external side effects |
| AC05 | Hash/readback fixture có coverage, edge case thiếu field đã bị chặn; chưa model thật |
| AC06 | Fake streaming/errors và cancel(runId) đã kiểm tra lại; runtime Codex stream/cancel/resume chưa xác minh |
| AC07 | Predicate ba lần failure rồi pause; chưa durable workflow thật |
| AC08 | Predicate approval hash; không có enforcement quyền merge ngoài model |
| AC09 | OS marker probe có bằng chứng hẹp; provider credential isolation vẫn BLOCKED |
| AC10 | Không rotation trong fake; retryAfter số giây/unknown đã được kiểm tra lại, chưa quota thật |
| AC11 | Allowlist backup fixture; chưa chứng minh mọi artifact không có bí mật |
| AC12 | Chưa xác minh kỹ thuật và chưa chốt kiến trúc launcher binary chính thức so với routing riêng; không kết luận subscription bị cấm tuyệt đối. Root cập nhật đối chiếu policy mới |
| AC13 | Mandatory provider/account/isolation còn BLOCKED, gate chưa đạt |

## Verdict

**BLOCKED — chưa chuyển Phase 1.** Owner đã cho phép có điều kiện: nếu gate thật sự đạt thì tiếp tục Phase 1, không cần xin lại cùng quyền đó. Điều kiện hiện chưa thỏa mãn. Đây là đánh giá gate, khác với số case regression PASS. Các sửa lỗi offline nêu trên đã qua kiểm tra lại, nhưng các test tài khoản/provider thật và credential isolation vẫn thiếu bằng chứng; snapshot history/durability còn giới hạn rõ ràng. Quyền có điều kiện không đồng nghĩa bỏ qua mandatory checks hoặc cho phép thử account thật.
