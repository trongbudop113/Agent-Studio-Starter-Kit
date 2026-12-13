# Dùng luồng import local

Trong checkout đã build, source import là mode development opt-in riêng:

```sh
APP_STUDIO_SOURCE_MODE=development \
APP_STUDIO_PROJECT_ID='your-project-id' \
APP_STUDIO_ALLOWED_ROOTS='["/absolute/approved/source-parent"]' \
node_modules/.bin/electron apps/desktop/main.mjs
```

Chỉ dùng root đã được owner cấp phép, tách khỏi code/installation/helper của Agent Studio; không trỏ vào HOME, credential stores hoặc production data. Mode này dùng `source-development-state`, không tự đổi ordinary/solo/managed state; không kết hợp SOLO_MODE và không dùng trong packaged app. Custom state directory là explicit operator configuration, phải backup và hiểu schema trước khi đổi. Không thực hiện lệnh trên source thật trong QA lượt này.

1. Đăng ký project hiện tại bằng UI nếu chưa có. Trong Projects hoặc Tasks, mở “Thêm bộ source từ file”.
2. Nhập title, requirements và criteria nguyên văn. Chọn component của project đang làm việc; thêm repo tham chiếu mobile/backend/database/shared nếu cần.
3. Chọn các file của project hiện tại. Với mỗi repo tham chiếu, chọn thư mục nằm trong approved roots rồi chọn file. Thư mục mới có xác nhận đăng ký metadata riêng; đăng ký đã xác nhận vẫn tồn tại nếu hủy bước chọn file sau đó.
4. Xác nhận danh sách file trước khi đọc. Draft được chọn chưa lưu bền qua restart. Xem preview version/hash/text/rights trong SourceManager, rồi xác nhận liên kết để persist bundle/consents/archive.
5. Sau publish, restart phục hồi từ metadata/consents đã lưu; current reads/admission vẫn kiểm file/root/hash mới. File đổi không tự repin. Chọn task cùng canonical goal để pin bundle trong configured Team host; không đổi source/pin run đang chạy hoặc tự launch Agent.

Giới hạn:8project/32file, tối đa16file/project,8192B/file/12288Btext tổng và16384B compiled bundle. Text Dart/ARB/plist/xcconfig/pbxproj, BE/SQL/docs được hỗ trợ theo allowlist; binary plist, dotfiles/auth/signing/dumps vẫn bị chặn. Không phải copy/clone toàn repo. Tối đa4draft tạm hiển thị; publish để giải phóng draft. Registry giữ tối đa256 imported bundles/project trong local composition; quá giới hạn chặn rõ, không xóa lịch sử.

Mode source cung cấp import UI; không tạo fake accounts/role skills/task policies hoặc tự mở execution authorities. Team/solo/task-aware runtime cần approved main composition và provider/account đã cấu hình; unsupported vẫn disabled. Independent QA kiểm configured host với fake providers. Đây không là production/managed enrollment hay provider/OS certification.
