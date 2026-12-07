# QA tĩnh — probe runtime Codex chính thức

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner cho phép real-account test trong Phase 0. QA chỉ đọc `poc/official-runtime-probe.py` và parse AST; không chạy probe, không đọc control/runtime/auth hay credential file.

## Phạm vi quan sát

Source khởi tạo App Server chính thức, thread read-only/approval never, ba prompt giả đồng thời có barrier; kiểm reply cố định, fresh-process native resume và interrupt. Child env allowlist PATH/HOME/CODEX_HOME; sandbox-exec deny read các profile test khác và ba đường dẫn auth production đã định trước. Không có direct auth-store read, export token, logout, account rotation hay ghi raw RPC/output vào evidence trong đường code đã đọc. Reply marker chỉ so sánh trong memory, evidence ghi boolean/count/status.

Syntax parse **PASS**, chưa có runtime QA. SHA-256 source đã đọc: `b44d5a73d1ff15d35383d6ff46c9d83eba055f64d2ed451b759e9211de533ddf`. Kết quả metadata theo email riêng biệt từ lượt trước chỉ chứng minh exposed emails, không tự nâng thành canonical account identity.

## Phát hiện trước khi chạy

| ID | Phát hiện tĩnh | Hành động đề nghị |
|---|---|---|
| RUN-QA-01 | toolObserved chỉ nhận commandExecution/fileChange/mcpToolCall/dynamicToolCall | Dùng allowlist item không thực thi tool; webSearch, imageGeneration, collab hoặc item lạ phải chặn verdict no-tool |
| RUN-QA-02 | Delta/tool notifications chưa lọc theo turn/thread ID; chỉ completion lọc turn | Scope events đúng execution; không tính notification cũ vào output/count lượt mới |
| RUN-QA-03 | Shared control lock và O_NOFOLLOW có mặt nhưng thiếu fstat UID/mode của control | Áp dụng cùng guard private-owner như metadata helper |
| RUN-QA-04 | close() trong finally có thể ném exception ngoài catch đã sanitize, làm mất evidence cả lượt | Cleanup idempotent/bounded, chỉ ghi category cố định; không để cleanup lỗi phá báo cáo |

Đã báo Developer trước runtime. Các observation không đồng nghĩa đã thấy provider dùng tool hoặc truy cập credential ngoài scope.

## Giới hạn

- Sandbox policy `allow default` rồi deny read vài subpath không phải full filesystem/network/Keychain isolation; không phải write deny toàn profile. Read-only thread sandbox và prompt không chứng minh bao trọn App Server host/process.
- Tool detection là phát hiện sau event; chưa phải OS chặn mọi tool trước thực thi. Chỉ dùng trusted synthetic workload đúng phạm vi đã cho phép.
- Stream response timeout/output size bound là giới hạn harness, chưa phải chứng minh server/model luôn dừng đúng lúc hoặc mọi descendant đã thoát. Signal cleanup còn các giới hạn đã ghi trong QA đăng nhập.
- Ba khoảng request wall-clock overlap chưa chứng minh provider compute đồng thời; evidence phải dùng đúng mô tả observable requests/turn intervals.
- Chưa có logout isolation, lỗi provider thật, quota thật hay cross-profile credential negative test từ runtime này. Không thu thập credential để lấp các khoảng trống.

**Verdict chuẩn bị:** Cần xử lý các điểm trên trước khi dùng kết quả làm bằng chứng no-tool/stream/cancel/resume chính xác. Không cấp PASS runtime hoặc Phase 0 gate từ đọc tĩnh.

## Đọc tĩnh lại sau sửa

QA tiếp tục chỉ đọc source/AST, không chạy probe hoặc đọc control/runtime/auth. Developer cho biết lượt authorized runtime đã bắt đầu; QA chưa chứng kiến kết quả và không áp dụng suy luận source thành runtime PASS.

| ID | Thay đổi source đã xác nhận | Phạm vi kết luận |
|---|---|---|
| RUN-QA-01 | Chỉ userMessage/agentMessage/reasoning/plan là item safe; item/started loại khác khiến toolObserved=true | Đã fail-closed với item lạ ở hook này; là phát hiện sau event, không phải chặn tool trước thực thi |
| RUN-QA-02 | finish() nhận threadId và turnId, bỏ notification có ID tường minh khác | Lọc đúng khi ID có mặt; event thiếu ID vẫn được gán cho lượt đang chờ theo default |
| RUN-QA-03 | Có fstat kiểm UID/mode control trước json.load | Đã đồng bộ guard private-owner ở mức source |
| RUN-QA-04 | close() trả boolean, timeout có giới hạn; worker ghi cleanupCompleted và BLOCKED nếu false | Tránh phần lớn cleanup exception làm mất evidence; chưa xác minh toàn bộ process group/descendant |

close() hiện đặt closed trước cleanup; nếu cleanup lần đầu thất bại, lần gọi tiếp trả true mà không thử lại. Lượt fail đầu tại test-a vẫn khiến worker BLOCKED nên không tạo overall PASS giả, nhưng boolean lần sau không phải bằng chứng cleanup đã hoàn tất. Các giới hạn signal wrapper/descendant nêu trước vẫn tồn tại; cleanupCompleted chỉ phản ánh đường leader/pipe mà helper chờ được.

SHA-256 phiên bản cập nhật đã đọc: `1fbee1be97245295998151a4db7e2ff65452c09616eae50b2567a341e6223f7b`.

**Verdict tĩnh cập nhật:** Bốn phát hiện đầu đã được giảm rủi ro trong source, syntax parse PASS. Không thấy blocker tĩnh mới buộc dừng trusted synthetic test đúng phạm vi; giữ các giới hạn kể trên trong báo cáo runtime. Overlap chỉ là khoảng request/response từ client, không phải concurrency compute của provider. Kết quả stream/resume/interrupt thật vẫn phải dựa trên evidence lượt chạy riêng, không phải QA tĩnh này.
