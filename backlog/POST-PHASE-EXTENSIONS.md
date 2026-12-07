Cập nhật2026-12-05 theo owner/ADR019: Phase8 ACTIVE sau Phase7 local closing; bắt đầu foundation EXT01, chưa nghiệm thu ba extension. Nội dung PLANNED bên dưới là lịch sử phân bổ, không tự cấp quyền native/merge/release.

# Phase 8 — Các yêu cầu mở rộng của owner

Ngày ghi nhận: 2026-11-30 (Asia/Ho_Chi_Minh).

Trạng thái: **đã được owner phân bổ vào Phase 8 ngày 2026-12-02 theo ADR-017**, triển khai sau Phase 7. Chưa bắt đầu implementation và không thuộc gate hoàn tất Phase 6. Đây là phê duyệt roadmap; mở Phase 7/8 vẫn theo gate bằng chứng và owner approval, không tự bật provider/native/merge hoặc thay quyền thực thi hiện hành.

## Yêu cầu owner

1. Ba role có chức năng riêng; mỗi role tự trang bị skill phù hợp và có training để tăng level.
2. Dashboard dạng phòng làm việc: mỗi Agent là một nhân vật, giao việc cho Agent nào thì Agent đó thực hiện.
3. Có thể chọn một trong các role để làm việc riêng, không bắt buộc chạy cả đội.

## EXT-01 — Skill riêng theo role và tiến trình phát triển Agent

Ba role khởi đầu vẫn là Analyst, Developer, Tester/QA. Role, Agent và provider/account tiếp tục độc lập, không hardcode ba tên này vào core; sau này thêm Designer hoặc role khác bằng cấu hình.

| Role | Chức năng | Ví dụ skill phù hợp |
|---|---|---|
| Analyst | Phân tích yêu cầu, đặt câu hỏi, viết acceptance criteria và handoff | Phân tích nghiệp vụ, user story, kiểm tra mâu thuẫn, phân rã task |
| Developer | Thiết kế giải pháp kỹ thuật và triển khai trong quyền được cấp | Kiến trúc, lập trình theo stack, debugging, refactoring, kiểm thử liên quan |
| Tester/QA | Đánh giá độc lập và báo lỗi có bằng chứng | Test design, integration/E2E, regression, negative/security cases |

Đề xuất thiết kế để review trong Phase 8:

- Role có skill profile/catalog tương ứng với chức năng và quyền. Agent có thể tự chọn/trang bị skill từ catalog đã được cho phép theo yêu cầu task; không tự mở rộng quyền hoặc chạy plugin/binary tùy ý.
- Skill có ID/version/nguồn và phạm vi áp dụng; run đang chạy pin version, cập nhật áp dụng cho run mới. Có audit và rollback khi skill gây regression.
- Phân biệt skill profile dùng chung của role và kinh nghiệm/tiến trình của từng Agent. Đổi account/provider vẫn giữ stable Agent ID và lịch sử, không nhầm role với tài khoản hoặc nhân vật giao diện.
- “Training” ban đầu đề xuất bằng bài tập, bộ đánh giá, phản hồi QA và cập nhật playbook/memory/skill có kiểm chứng. Không mặc định là fine-tuning hoặc thay đổi trọng số model của provider; nếu owner muốn fine-tuning thì phải thiết kế và duyệt riêng.
- Level phản ánh năng lực đã đo theo phiên bản bộ đánh giá và kết quả task, kèm số mẫu/chất lượng bằng chứng. Chưa chốt công thức XP/level; không bịa tiến bộ hoặc bảo đảm lần sau luôn tốt hơn. Tăng level không tự tăng permission, bỏ QA hoặc mở merge.
- QA giữ độc lập: không tự sửa business code của task mình đang kiểm để tạo kết quả PASS; training không làm mất các giới hạn role hiện hành.

Tiêu chí nghiệm thu dự kiến:

1. Analyst/Developer/QA có skill profiles khác nhau và chọn đúng skill hợp lệ cho task; skill ngoài quyền bị host từ chối.
2. Thay skill version không đổi run đã pin; rollback có evidence/audit.
3. Bài đánh giá có expected result và dữ liệu synthetic; level chỉ cập nhật từ kết quả đã ghi và không cấp thêm quyền.
4. Hai Agent cùng role có thể dùng chung skill profile nhưng giữ tiến trình riêng; đổi provider/account không mất identity/lịch sử.

## EXT-02 — Dashboard phòng làm việc cho đội Agent

Mục tiêu: người dùng nhìn thấy đội ngũ và giao việc trực quan. Nhân vật là biểu diễn của stable Agent ID, không phải một role cố định hoặc tài khoản đăng nhập.

Đề xuất luồng:

1. Mở project → thấy phòng làm việc với các Agent, tên, role và trạng thái đã xác minh.
2. Chọn nhân vật hoặc giao một task cho Agent cụ thể; màn chi tiết cho biết yêu cầu, quyền, skill profile và workflow/mode sẽ dùng.
3. Assignment được lưu tại main/core trước khi dispatch; UI chỉ phản ánh durable assignment và kết quả admission. Backend không tự giao sang Agent khác khi lỗi hoặc quota.
4. Chọn nhân vật để xem task, skill/level, kết quả kiểm thử, blocker và lịch sử của Agent.

Gate thiết kế:

- Chốt phong cách hình ảnh/2D/pixel/khác ở bước design sau; owner chưa chọn style. Chưa dựng avatar/animation hoặc thay layout Phase6 trong yêu cầu ghi nhận này.
- Animation/trạng thái phải dựa event/liveness có bằng chứng và thời điểm cập nhật; worker chưa xác minh thì hiện unknown/stale, không giả lập “đang làm” hoặc phần trăm tiến độ.
- Assignment vẫn qua capability, role, project, lease và permission gates; hình nhân vật không phải security boundary. Quota/auth pause không tự xoay account hoặc chuyển Agent để né giới hạn.
- Có cách giao việc bằng bàn phím và danh sách/chi tiết dễ tiếp cận; không bắt buộc thao tác kéo thả mới dùng được sản phẩm.

Tiêu chí nghiệm thu dự kiến:

1. Nhân vật map đúng Agent ID kể cả khi thay role/account/provider; không tạo execution từ animation.
2. Giao task tới Agent A thì chỉ A được admission/dispatch cho assignment đó; duplicate/race bị fence và có audit.
3. Pause/error/quota/stale thể hiện đúng dữ liệu thật, không âm thầm chuyển người hoặc bịa progress.
4. Người dùng có thể giao và xem task mà không dùng chuột hoặc animation.

## EXT-03 — Làm việc riêng với một role/Agent

Người dùng chọn role, rồi chọn một Agent phù hợp hoặc dùng Agent đã cấu hình cho role đó, giao một task/cuộc trao đổi riêng trong project scope. Phải phân biệt chọn role (chức năng) với chọn Agent (người thực hiện cụ thể).

Ví dụ:

- Chỉ Analyst: làm rõ ý tưởng và xuất tài liệu yêu cầu, không tự chuyển sang viết code.
- Chỉ Developer: triển khai task được giao trong quyền cho phép, không tự đánh dấu đã qua independent QA hoặc merge.
- Chỉ Tester/QA: kiểm tra code/artifact hiện có, xuất bằng chứng và báo lỗi, không tự sửa business code.

Đề xuất thiết kế: mode làm việc riêng là workflow/version một role phù hợp được backend kiểm, không bypass orchestrator bằng đường chạy trực tiếp từ renderer. Có context/memory/checkpoint/audit, cancel và quota/auth pause như luồng đội. Chuyển từ làm riêng sang cả đội là handoff rõ ràng, không tự dispatch các role còn lại.

Tiêu chí nghiệm thu dự kiến:

1. Chọn role/Agent/task có kết quả trong đúng scope; role khác không tự launch.
2. Analyst/QA không nhận quyền sửa business code, Developer không tự merge hoặc tự chứng nhận independent QA.
3. Reopen/recovery giữ mode, Agent ID, skill version và lịch sử; capability thiếu phải hiển thị thay vì mô phỏng thành công.
4. Kết quả làm riêng có thể handoff sang workflow đội bằng thao tác rõ ràng, có pin/evidence và không replay side effects.

## Thứ tự triển khai trong Phase 8

1. Review chi tiết yêu cầu và acceptance của ba extension, đặc biệt ý nghĩa training/level và quyền tự trang bị skill.
2. Skill profile/version + evaluation/progress foundation.
3. Mode làm việc riêng dựa workflow đã kiểm chứng.
4. Dashboard phòng làm việc nối assignment, skill/progress và solo/team modes.
5. Independent QA/E2E, checkpoint và owner review theo từng milestone.

Đã chốt số phase là Phase 8; chưa ấn định thời gian, công thức level, model fine-tuning hoặc style đồ họa. Việc phân bổ roadmap được owner duyệt trong ADR-017, không sửa evidence/checkpoint lịch sử hoặc các yêu cầu an toàn. Chưa có code hoặc runtime test cho các yêu cầu này.
