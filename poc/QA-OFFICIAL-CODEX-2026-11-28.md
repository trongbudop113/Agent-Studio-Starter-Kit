# QA độc lập — milestone Codex thật ngày 2026-11-28

Ngày theo Asia/Ho_Chi_Minh. Owner đã cho phép real-account Codex test qua flow chính thức trong Phase 0. Reviewer QA độc lập với Developer, **chỉ đọc source và evidence đã ẩn danh trong repo**. QA không tự thực thi model/login/logout, không đọc control/runtime/auth store hoặc credential thật. Vì vậy đây là independent evidence/source review, không phải independent runtime execution.

## Bằng chứng đã xem

Evidence dưới `poc/results/official-codex-2026-11-28/`:

| Case | Evidence | Expected / actual được review | Kết luận trong phạm vi |
|---|---|---|---|
| Official metadata ba profile | identity-probe-validated.json | Ba profile có metadata type email; distinct=true, không lưu email; canonicalAccountIdsVerified=false | PASS có điều kiện về basis: ba email provider công bố riêng biệt |
| Stream ba run | runtime-probe.json | A/B/C đều completed, deltaCount=3, fixedReplyMatched=true, toolObserved=false | PASS cho ba stream synthetic đã quan sát |
| Concurrent requests | runtime-probe.json | Ba khoảng client request/response overlap=true | PASS cho overlap ở client, không chứng minh provider compute concurrency |
| Fresh-process native resume | runtime-probe.json và runtime-interrupt-recheck.json | A có completed, rememberedMarkerMatched=true, toolObserved=false | PASS cho nhớ marker fixture qua native resume trong process mới |
| Cancellation lần đầu | runtime-probe.json | A BLOCKED với RuntimeError; overall BLOCKED | Giữ nguyên lịch sử lỗi/chưa xác minh, không sửa thành PASS |
| Cancellation kiểm tra lại | runtime-interrupt-recheck.json | A-only interrupted, deltaCount=0, toolObserved=false; overall PASS | PASS cho interrupt sau khi nhận turn/started; không chứng minh có output đang stream trước cancel |
| Logout isolation | logout-probe.json | Official logout exit 0; A signed out, B/C metadata tuple unchanged | PASS cho logout scoped trên profile test |
| Peers remote access sau logout A | peers-after-logout.json | B/C đều completed, 3 delta, fixedReplyMatched=true, toolObserved=false | PASS cho hai remote model run sau logout theo trình tự Developer ghi nhận |

Runtime recheck A-only không phải lượt chạy lại ba profile đồng thời; `allThreeFirstTurnsOverlap=false` trong file đó là đúng. Dùng kết hợp evidence cho từng capability, không biến overall BLOCKED của lượt đầu thành overall PASS hồi tố.

Metadata identity được lấy qua official account/read(refreshToken=false), so sánh cùng field kind trong memory. AC01 yêu cầu xác minh profile/account độc lập qua khả năng provider hỗ trợ; canonical account ID không xuất hiện là **giới hạn của evidence**, không tự đặt thêm requirement phải thu token/ID ngoài endpoint chính thức. Không công bố danh tính thật.

Evidence logout và peers-only được review thêm trước khi chốt báo cáo này. Scope string `no logout yet` trong peers output là template chung của runtime helper: helper đó không tự logout. Chuỗi thực hiện được Developer ghi nhận là logout probe trước, peers-only sau; QA không chạy lại hoặc tự quan sát timeline bên ngoài evidence/source. Không diễn giải template thành logout chưa diễn ra, cũng không nói runtime helper đã thực hiện logout.

## Đọc source

Đã review `official-account-probe.py`, `official-runtime-probe.py`, `official-logout-probe.py`; AST parse PASS. Các helper dùng official CLI/App Server, env allowlist, profile test riêng và không trực tiếp đọc credential store. Evidence chủ động chỉ ghi enum/count/boolean/label giả, không raw RPC, output model hay account identifier.

SHA-256 source tại lượt review: runtime `7e845628456f2b1865521674a292229d71b8312fc1976febe99f7ee3f3c7fffe`; logout `e79c56dd3742dc1b9bce451f1d55ca844fa0292e4ca20a506c6fca7b99a03ee7`; metadata `f26db1da3a50cebae195da06e0302677f6e1e88116d1e72ed45828e47a33c536`. Hash chỉ ràng buộc source đã đọc lúc review, không chứng thực mọi evidence cũ được tạo bởi chính revision đó.

Runtime probe có safe item-type allowlist, lọc turn/thread ID khi có, giới hạn timeout/output, control owner/mode/path checks và lock. Mode peers-only chỉ chọn B/C, còn forbidden paths vẫn gồm A và production auth locations. Source cleanup mới giữ cleanup_result khi gọi close lặp lại, giảm rủi ro ghi boolean true sau lần cleanup fail.

Logout helper lấy metadata trước/sau chỉ trong memory, gọi official logout với HOME/CODEX_HOME của test-a và official file store override; peers được so sánh đúng tuple identity/state/basis. Nó dùng exclusive control lock loại trừ helpers cùng control. Không thấy lệnh logout profile production. Evidence chỉ cho biết metadata peers giữ nguyên chưa đủ chứng minh inference remote còn dùng được; cần peers-only model run riêng như kế hoạch.

## Giới hạn và verdict cuối milestone

- QA không chứng kiến trực tiếp runtime; kết luận dựa trên evidence đã ghi và source review. Chưa có chứng cứ verify mọi provider-managed log/artifact không chứa dữ liệu account; QA không đọc auth store để kiểm tra.
- Sandbox policy hiện default-allow rồi deny-read một số subpath; không phải full credential/Keychain/network/write isolation. Trusted synthetic prompts không dùng tool; tool detection sau event không phải pre-execution enforcement.
- Event thiếu ID vẫn được gán theo lượt đang chờ. cleanupCompleted phản ánh helper chờ leader/pipe, không chứng minh tất cả descendants/signal cases đã hết. Control/evidence writes và Python path checks chưa giải quyết mọi crash/TOCTOU.
- Marker resume là native session continuation, khác portable checkpoint recovery độc lập account/provider đã test bằng fake. Không hứa reasoning giống nhau hay zero loss.
- Quota dùng fake, không thử cạn quota hay xoay account. Không có Phase 1, merge/deploy hoặc thay baseline approved từ review này.

**Milestone Codex:** evidence hỗ trợ AC01 với ba profile có email metadata riêng biệt, ba request overlap, logout A scoped và B/C còn chạy model sau logout. Đây là bằng chứng có qualification về identity basis, không phải full credential isolation. AC06 có evidence scoped cho streaming, fresh-process native resume và interrupt; lượt initial overall BLOCKED vẫn được giữ, recheck A-only bổ sung case cancel đã thành công.

**Gate Phase 0 vẫn BLOCKED, chưa chuyển Phase 1:** full credential/process/Keychain/network isolation AC09 chưa được chứng minh; các khoảng trống durability/snapshot history và Claude feasibility trong báo cáo tổng không bị các kết quả Codex này tự động giải quyết. Owner cho phép chuyển Phase 1 có điều kiện nếu gate đạt; review không bỏ qua mandatory gaps hoặc tự mở rộng yêu cầu identity ngoài khả năng official metadata. Không cần thu token hay cố lấy canonical ID ngoài official metadata để đổi verdict.
