# QA độc lập — retry lần gọi Git helper đầu tiên

Reviewer: `/root/phase5_gate_review`, ngày 2026-12-01. **SCOPED PASS** cho một lần retry có giới hạn của lần gọi helper vật lý đầu tiên trên mỗi reader instance. Không kết luận hoàn tất toàn bộ Phase 6 hoặc chuyển Phase 7.

## Phạm vi và kết quả

Đã đối chiếu checkpoint operator trước đó: 30 tài liệu yêu cầu, 482 source hashes, 167 artifact hashes và liên kết predecessor. Evidence FAIL cũ được giữ nguyên. QA không sửa business code.

Kiểm thử độc lập trên bản sao mới của 275 source files: build TypeScript, biên dịch C helper và typecheck đạt; sau đó chạy 5 mẫu first-use bằng đường dẫn/inode riêng **trước full suite**. Cả 5 trả diff text, mỗi mẫu 9 lần gọi vật lý, không quan sát timeout hoặc retry. Helper chậm nhất 469,6 ms; toàn thao tác chậm nhất 500,517 ms. Đây là hai đại lượng khác nhau.

Năm mẫu developer riêng biệt đạt, trong đó một mẫu quan sát timeout đầu tiên thực sự và retry cùng request thành công: 10 lần gọi, toàn thao tác 553,955 ms. Không tính quan sát này thành retry do QA độc lập chứng kiến. Các kiểm thử xác định của developer và QA cũng kiểm tra nhánh retry.

Sau probe, QA gọi **scripts/check.mjs mặc định**, concurrency 4, timeout lệnh test 60 giây: cả bốn bước build/C compile/typecheck/test đạt; **672/672 tests PASS**, không fail/cancel/skip, TAP 51,97 giây. Đây là lần biên dịch C thứ hai được ghi rõ, không phải warmup executable ngoài budget. Lưu cả manifest trước probe và sau check; source/binary SHA được kiểm chứng và bằng nhau trong lần chạy này. Không dùng fallback concurrency 2 hoặc nới timeout.

Bundle desktop mới đạt; 11 chế độ Electron thực tế đạt **77/77 checks**. Không có thay đổi UI trong mốc này và không tuyên bố đã review hình ảnh mới. Electron 45.5.0, synthetic fixtures, HOME riêng, host execution được cấp quyền; không tắt sandbox hoặc security flags.

## Kiểm thử âm và giới hạn quyền

Năm QA cases độc lập và sáu developer cases có trong full suite cuối. QA kiểm tra retry đúng một lần với args đã cố định; partial stdout/stderr, buffer thiếu, ENOBUFS, status/signal không hợp lệ không được retry; lần gọi đầu không timeout vẫn tiêu thụ quyền retry của instance; root bị thu hồi giữa hai lần gọi ngăn lần thứ hai; hết 2 giây ở bước xác minh cuối phải loại toàn bộ kết quả.

Pack/index builder độc lập kiểm tra chính xác budget: 66 object requests + 17 pack/list requests + 1 retry = 84 lần gọi vật lý vẫn thành công. Diff cần lần gọi thứ 85 bị chặn trước spawn, không trả partial lines. Clock/Node builtin interception chỉ tồn tại trong test process, không thêm production hook.

Code giữ nguyên 500 ms mỗi lần gọi, 2 giây toàn thao tác, 84 calls và 16 MiB; tính cả hai attempts. Chỉ ETIMEDOUT/null status/SIGTERM với cả hai Buffer hiện diện và rỗng mới đủ điều kiện. Xác minh lại project/root/worktree và helper hash/inode trước retry, rồi kiểm tra cuối trong cùng deadline. Không nâng quyền khi security denial, not-found, output không rỗng, timeout lần sau hoặc hết budget.

## Nguồn gốc và giới hạn qualification

20 dependency trees đã cài được sao chép, đối chiếu version/hash/size/mode/link: 1.099 regular files + 14 symlinks = 1.113 entries, không thay đổi sau chạy. Đây không phải cold npm ci hoặc bằng chứng publisher authenticity. Source cũng không thay đổi trước/sau. Không đọc auth, tài khoản thật hoặc dữ liệu production; không network install.

**Năm mẫu hữu hạn không chứng minh mọi cold start đều thành công.** OS caches không được reset; instrumentation có thể ảnh hưởng scheduling. Cơ chế OS gốc của timeout trước đây chưa được chứng minh. Later-call timeout, timeout thứ hai hoặc vượt budget vẫn có thể làm thao tác unavailable. Không thay historical FAIL thành PASS.

Native provider, merge và production operator supervisor vẫn tắt/không được bật qua mốc này. Trusted host/helper boundary, real OS stop, human owner review, release qualification và các gate còn lại của Phase 6 giữ nguyên.

Evidence chính: `results/qa-isolated/reproduction.json`, `first-use/summary.json`, hai helper manifests, default `check/summary.json` + `tests.log`, 11 runtime summaries; `results/developer-first-use/summary.json` giữ trace retry thật của developer. Manifest cuối: `results/qa-final/source-hashes.json`.
