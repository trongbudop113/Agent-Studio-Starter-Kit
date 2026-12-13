# Phase 9.5 — Xử lý từ chối bàn giao và báo cáo bắt buộc

Ngày 2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE: backend và API main/operator đã kiểm chứng local.** Phase9 vẫn IN_PROGRESS.

## Kết quả triển khai

Handoff đã reject phải có resolution được host cho phép trên đúng receipt/revision/delivery. Lệnh rework trả đúng Agent nguồn; requirements-conflict quay về Analyst theo graph đã pin, rồi đi lại các bước review/Designer cần thiết. Giữ nguyên run, task, mục tiêu, workflow, thành viên và skill pins. Agent nguồn nhận lý do từ chối và audit xử lý trong context như dữ liệu không tin cậy.

Resolution là transaction append-only cùng revision/event. Retry đúng requestID sau restart trả receipt cũ, không advance hoặc launch lần nữa. Lần xử lý thứ ba của cả run dừng owner; bộ đếm QA/retry không reset. Lệnh kiểm lại quyền, report, artifact, revision và receipt sau callback/guard; lệch thì rollback. Không tự dispatch, đổi Agent/account hoặc tạo run mới để né giới hạn.

Report mới nhất của mọi completed source phải tồn tại, có role evidence, verified test evidence, cleanup và không pending side effects. Completed+pending, QA narrativeFAIL, thiếu/đổi/sai evidence chặn accept, review, planning và execution admission. Report FAIL/BLOCKED vẫn giữ nguyên khi source khai báo tuyến correction; không ép lịch sử lỗi thành PASS. Hash toàn chuỗi latest reports gắn vào delivery, nên đổi report khiến acceptance/input cũ mất hiệu lực.

Offer/finish vẫn lưu kết quả/cursor nguồn trước report để tránh vòng phụ thuộc khi công bố bằng chứng. Đây là trạng thái lưu trữ; không cấp quyền review hoặc chạy bước kinh doanh kế tiếp. Quota/auth/cancel vẫn lưu terminal pause được khi thiếu report.

Schema30 chỉ opt-in trên nền reports29. Gate enrollment nằm trong exact fresh route creation transaction, revision0 và chưa có step; callback cũng phải giữ snapshot đúng. Legacy run không tự adopt. Bỏ handoff policy ở schema30 bị chặn và rollback creation.

## Kiểm thử và QA

Developer và QA độc lập đạt 1.104 kiểm thử Node/132 tệp (565+539), gồm 3 ca developer và 17 ca QA mới; hồi quy GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team. Gate mới chỉ mở ở schema30 qua cấu hình main; default/managed chưa bật. Release BLOCKED; native/merge OFF.

- Build, helper C và typecheck: PASS ở cả hai lượt.
- Mã runtime/test giữ nguyên trong qualification cuối; QA kiểm 480 input và 30 cây dependency ở repo/bản sao riêng.
- Core/journal fake-provider: team4roles, QA FAIL→Developer fix→retest; reject→source rework, Developer reject→Analyst→reviewed Designer; fresh report/readback; third-resolution owner pause.
- Negative/persistence: report thiếu/pending, latest QA FAIL, history report version đổi, quyền bị từ chối, stale receipt/revision, callback/guard drift, restart và exact-ID retry; legacy enrollment/no-policy bypass; quota/auth/cancel pause.
- 199 GUI checks là hồi quy tương thích hiện có (schema29). Không suy chúng thành UI resolution/schema30 E2E hoặc visual qualification mới.

Lượt full đầu của QA độc lập timeout ở shard1 trong khi số đo UTC/Node/Python không thống nhất; nguyên nhân chưa được chứng minh. Giữ nguyên evidence tại results/qa-initial-timeout, chạy lại cùng input/dependency hash khi rootGUI dừng, không tăng concurrency/cap hoặc bỏ test. Lượt cuối PASS mới dùng để chốt. Các lỗi fixture/nested transaction trước đó giữ tại [findings](FINDINGS.md).

## Giới hạn và phần tiếp theo

Đây là API main/operator, chưa có nút/channel UI để owner resolution. UI Team hiện có thể còn hiện canAccept sau reject; backend chặn accept và yêu cầu operator resolution. Không gọi đây là self-service UI đã hoàn thiện. Triển khai nút xử lý và phản ánh affordance schema30 là phần UI tiếp theo.

Authority/reader/verifier là trusted-host contracts; approvalRef không tự chứng minh signed owner, readback không chứng minh model comprehension hoặc OS sandbox. Còn managed migration/backup/update/rollback30, broader solo/recovery/custom flows, runtime consistency enrollment và real provider/readback/credential/supervisor/owner/Git/ký/notarization/release gates. Dependency được copy/đối chiếu hash/metadata của bản cài đã pin, không cold npmci hoặc publisher-signature proof mới.

Không install/network/auth thật/sign/deploy/commit/merge. Parent9.4 checkpoint và evidence cũ giữ nguyên. **Release BLOCKED; native/merge OFF.**

[Kế hoạch](PLAN.md) · [API](API.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json) · [11 tệp code/test thay đổi](results/changed-code-files.txt).
