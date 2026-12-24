# Agent Studio 0.10.2 trên macOS

Mở Applications → Agent Studio → **Giao việc trực tiếp**. Menu này dành cho công việc văn bản qua một hồ sơ Codex cá nhân. Màn hình Cấu hình đội Agent dành cho quy trình khác cần policy đã duyệt.

1. **Dự án** — Nhập tên, bấm **Chọn thư mục và đăng ký**, chọn đúng thư mục con trong Project hoặc Documents và xác nhận trong hộp thoại macOS. Chỉ chọn thư mục bạn sở hữu, không dùng symlink hoặc thư mục cho nhóm/người khác ghi. Phiên bản này lưu một dự án cố định. Đăng ký ghi nhận đường dẫn và danh tính thư mục. Agent không đọc mã nguồn trong đó.
2. **Giao việc trực tiếp → Đăng nhập OpenAI → Tiếp tục** — Hoàn tất xác thực trong trình duyệt trong vòng 3 phút. Codex quản lý hồ sơ riêng, có thể cần đăng nhập ngay cả khi ChatGPT đã mở. Không đưa mã xác thực, mật khẩu hoặc token vào nhiệm vụ. Khi mở lại ứng dụng, bấm **Kiểm tra Codex**.
3. **Roles** — Nhập tên vai trò bạn cần, bấm **Xem và tạo mới**, kiểm tra rồi chọn **Ghi quyết định**. Có thể tạo Analyst, Designer, Developer và Tester. Tên vai trò giúp định hướng câu trả lời, không cấp quyền hệ thống.
4. **Agents** — Đặt tên Agent, chọn Role tương ứng rồi xác nhận tạo. Quay lại **Giao việc trực tiếp** và chọn Agent → **Liên kết Codex**. Muốn đổi người phụ trách, gỡ liên kết cũ rồi chọn và xác nhận Agent mới. Không tự chuyển tài khoản khi hết hạn mức.
5. **Công việc mới** — Nhập quy tắc, tiêu chí nghiệm thu và yêu cầu thật. Cung cấp trực tiếp nội dung được phép gửi. Giới hạn lần lượt 500 và 4.000 ký tự. Không nhập bí mật hoặc dữ liệu sản xuất. Bấm **Xem lại và gửi**, đọc nội dung và chỉ chọn **Gửi một lần** nếu đồng ý gửi đến OpenAI và sử dụng hạn mức. Hoàn tất thiết lập trước khi nhập vì chuyển trang sẽ bỏ bản nháp.
6. **Kết quả gần đây** — Theo dõi tiến độ và bấm **Dừng tác vụ** nếu cần. Mở kết quả để đọc, chọn **Duyệt kết quả** hoặc **Yêu cầu làm lại**. Quyết định được lưu cục bộ. Nếu cần làm lại, sửa yêu cầu rồi gửi và xác nhận lại. Muốn chuyển cho Agent khác, xóa nội dung ô yêu cầu, chọn **Đưa kết quả vào yêu cầu trống** với kết quả đã duyệt tối đa 4.000 ký tự, đổi liên kết và kiểm tra trước khi gửi. Màn hình hiển thị 30 lượt gần nhất.

Nội dung công việc và kết quả được lưu trong hồ sơ riêng tại ~/Library/Application Support/Agent Studio Local Phase 10/. Không tự xóa hoặc chia sẻ thư mục này. Chế độ cá nhân không tự sửa tệp, chạy kiểm thử trong dự án, merge hoặc triển khai. Quy tắc nhập bằng chữ là hướng dẫn cho mô hình. Giới hạn đọc, ghi và mạng của lệnh được áp dụng riêng trong sandbox.

## Khi gặp sự cố

- Không thấy nút liên kết — kiểm tra dự án đã đăng ký, đã tạo Agent, đã xác minh phiên và có liên kết cũ hay không.
- Không khởi động được CLI — bản này dùng Codex CLI 0.180.0-alpha.5 đi kèm ChatGPT trên máy cài đặt. Khi ChatGPT thay phiên bản CLI, cần kiểm tra lại tương thích và cập nhật ứng dụng.
- Khi gián đoạn, kiểm tra lịch sử trước khi gửi lại. Không có tự động thử lại. Dừng tác vụ không thu hồi nội dung đã gửi.
