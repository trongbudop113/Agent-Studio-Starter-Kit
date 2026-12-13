# Phase 9.3B — Báo cáo trên Task, Agent và phòng làm việc

Ngày 2026-12-11 (Asia/Saigon). **SCOPED_COMPLETE**, sau QA độc lập U01–U08 và checkpoint.
Phạm vi là đọc báo cáo trên host được cấu hình schema 29; Phase 9 vẫn đang triển khai.

## Kết quả triển khai

Service main gắn với project đang mở, kiểm quyền project trước và sau callback. Quyền đọc từ repository
vẫn bắt buộc. IPC cố định chỉ nhận request có schema đúng, giới hạn kích thước và kiểm window/frame/document;
preload kiểm correlation và scope của response. Không thêm kênh publish, chạy command hoặc duyệt workflow.

Lịch sử Agent dựa trên worker thực tế của step, không suy từ Agent chủ workflow. Có phân trang các phiên bản,
xem chi tiết đúng run/Agent/execution/version/hash và tổng hợp cho owner. Giao diện phân biệt:

- Nội dung và liên kết đầu ra do Agent khai báo.
- Tiêu chí, kiểm thử và blocker từ host/handoff tại thời điểm công bố.
- Bằng chứng hiện tại, lịch sử, pins/skills và checkpoint.
- Kết quả QA với quyết định owner đã ghi; quyết định này chưa xác minh danh tính bằng chữ ký.

Một ReportsView dùng chung cho Task, Registry Agent và Office. Có tiếng Việt/Anh, loading/error/empty/unavailable,
phân trang, chi tiết và cảnh báo snapshot cũ sau 15 giây. Phản hồi muộn không ghi đè Agent vừa chọn.
Các khung giữ padding 16px ở cả ba màn hình; refresh/đóng chi tiết giữ focus khi có thể quay về nút nguồn hiện tại.

## Kiểm thử và QA độc lập

Developer và QA độc lập đều đạt 1.059 kiểm thử Node (128 tệp, hai nhóm 540 + 519), 177 kiểm tra GUI cũ và 13 kiểm tra GUI báo cáo. QA bổ sung ảnh thực tế của ba màn hình và hồi quy AgentProgress: 4 mục tiêu, 40 PASS/8 không áp dụng theo source, 40 PNG/56 ảnh tile khớp pixel. 468 tệp nguồn/cấu hình/công cụ và 30 cây dependency đã giữ nguyên hash/size/mode/link trong lượt kiểm chứng cuối. Báo cáo chỉ mở trên host cấu hình schema 29 rõ ràng; default22/dev25/managed chưa tự nâng. Release BLOCKED; native/merge OFF.

| Nhóm | Developer | QA độc lập |
|---|---|---|
| Build, helper C và typecheck | PASS | PASS |
| Node: 1.059 kiểm thử trong 128 tệp | PASS, 124.749s | PASS, 122.993s |
| 21 chế độ GUI cũ | 177 PASS | 177 PASS |
| GUI báo cáo mới | 13 PASS | 13 PASS |
| Ba màn hình: ảnh thực tế và padding root/detail 16px | Nằm trong 13 checks | Bổ sung độc lập PASS |
| Hồi quy master AgentProgress | Kiểm GUI cũ | 40 PASS/8 không áp dụng, ảnh khớp pixel |

Một kiểm thử service và 16 kiểm thử QA mới đã nằm trong tổng 1.059; không cộng lặp. Hai nhóm Node giữ
concurrency 4, giới hạn 90 giây mỗi nhóm và 180 giây tổng. GUI giữ giới hạn 50 giây mỗi chế độ.
13 kiểm tra báo cáo gồm scope/API, 22 phiên bản, phân biệt claims/evidence, HTML dưới dạng text, phản hồi muộn,
lỗi/refresh, keyboard/focus, ba consumer, snapshot cũ bằng 16 giây chờ thực, artifact drift, compact English,
run chưa có báo cáo và journal cũ chưa hỗ trợ.

## Findings và cách xử lý

QA phát hiện truy vấn sai cột Agent; đã chuyển sang identity trong step bất biến và giữ kiểm hash/scope.
Inventory được cập nhật đúng hai module mới. Năm test GUI cũ bổ sung readReports vào danh sách API chính xác,
giữ toàn bộ key cũ và assertion sandbox.

QA ảnh đã dừng chốt mốc khi thấy padding Registry/Office/Task là 20/18/16px. Nguyên nhân là selector màn hình
cha ghi đè master. Đã sửa selector, spacing/focus và thêm assertion đo CSS thực tế tại ba consumer/khung chi tiết.
Một lỗi focus sau refresh cũng được tái hiện rồi sửa bằng cách tìm lại nút của cùng report hash.

Mọi kết quả trước lần sửa master được lưu trong archive, gồm lượt qualification từng có amendment của công cụ GUI.
Lượt cuối dùng bản sao mới và chạy lại đầy đủ; toàn bộ source/dependency giữ nguyên trong lượt này.
Không dùng PASS chức năng trước đó để chứng nhận tính nhất quán hình ảnh.

Một lượt QA operator cũ timeout 50 giây; diagnostic riêng đạt 8/8 nhưng chưa xác định được nguyên nhân timeout
ban đầu. QA giữ log gốc và chạy lại đủ 21 chế độ với producer không đổi/fixture mới, rồi hoàn tất các nhóm còn lại.
Kết quả retry không chứng nhận đã sửa mọi GUI flake. [Chi tiết và lịch sử lỗi](FINDINGS.md).

## Rủi ro, giới hạn và phần tiếp theo

Không còn blocker trong phạm vi đọc báo cáo đã kiểm. Default/managed22 và devsolo25 không tự nâng schema 29.
Host cần quyền project và verifier phù hợp. Dependency được sao chép từ bản cài đã pin và đối chiếu metadata;
không phải kiểm chứng cold npm ci, tải mới hoặc chữ ký publisher.

Còn phần tích hợp 9.4: UI chọn skill và nhận/từ chối handoff, các gate workflow phụ thuộc báo cáo, E2E toàn đội
và ánh xạ P9-01–22, gồm solo/recovery/custom workflow ngoài luồng team đã kiểm. Managed migration/backup/update/rollback, runtime consistency enrollment và kiểm chứng thật
provider/OS/credential/supervisor/owner/Git/ký/notarization vẫn là gate riêng. Không chứng nhận full WCAG,
mọi màn hình/dữ liệu/OS hoặc bảo đảm tuyệt đối chất lượng suy luận AI.

[QA độc lập](QA-REPORT.md) · [API](API.md) · [Kế hoạch](PLAN.md) · [Checkpoint](results/checkpoint.json)
· [28 tệp code/cấu hình thay đổi](results/changed-code-files.txt).
Parent 9.3A giữ nguyên. Không cài đặt, truy cập mạng, đăng nhập, ký, deploy, commit hoặc merge trong lượt này.
**Release bị chặn; native và merge tắt.**
