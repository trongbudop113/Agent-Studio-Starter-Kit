# Kiểm tra độc lập bản cài 0.10.2

Phạm vi gồm đối chiếu bằng audit.py độc lập với hàm kiểm của installer, kiểm tra giao diện thực và giao thức CLI. Cùng một người thực hiện, chưa có QA viên thứ hai xác nhận.

- npm run typecheck, node scripts/build-desktop.mjs, python3 -B scripts/package-local-app.py và git diff --check thành công. Đã kiểm tra chữ ký, mã phiên bản, liên kết và 617 mục trong bundle đã cài. Xem checkpoint.json và ../local-app/results/live2-m0dyrt.json.
- Codex CLI thật 0.180.0-alpha.5 trên Mac arm64, xác minh chữ ký Team ID, schema có account/login và activePermissionProfile. Thử sandbox bằng Perl bị chặn thư viện. Bản cuối dùng công cụ hệ thống, cho phép liệt kê thư mục hiện hành và chặn liệt kê thư mục cha, tạo thư mục, kết nối TCP loopback. Phép thử này không chứng nhận mọi đường truy cập.
- Bản cài 0.10.1 đã kiểm tra hủy xác nhận đăng nhập và màn hình chọn dự án. Phát hiện bộ lọc UUID v4 không nhận ID v5 từ registry, sửa dùng registryUuid trong 0.10.2. Bản 0.10.2 mở được và Kiểm tra Codex trả về chưa đăng nhập. Không tạo fixture hoặc sử dụng tài khoản giả. Không chạy lại suite dùng fixture.
- Owner tự chọn thư mục và đăng nhập sau hướng dẫn. Chưa kiểm chứng OAuth hoàn tất, lưu dự án, tạo thành viên, liên kết, chạy, hủy hoặc duyệt công việc sau đăng nhập. Chưa nghiệm thu toàn Phase 10. Không tự động hóa Claude, không merge, không phát hành.
