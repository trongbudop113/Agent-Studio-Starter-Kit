# Gate trước phát hành

Bản hiện tại chỉ là local preview macOS arm64, unsigned/not notarized. Không chạy trên dữ liệu production hoặc workload không tin cậy; native/merge OFF. Không có permission release/deploy/merge. Các gate này kế thừa docs/13, docs/15, AC09/12/13 và ADR018; không tự sửa scope để chốt PASS.

- Owner chốt đối tượng phát hành, phiên bản và phạm vi hỗ trợ; cấp quyền cài/nâng Electron đã review rồi chạy lại qualification đúng bản đó. Hiện 45.5.0; stable review 45.6.1.
- Xác minh nguồn dependency/cold install/checksum và toolchain sạch theo policy phát hành; copied trees và finite advisory review chưa đủ publisher provenance.
- Thiết kế/kiểm fuse policy trước ký: RunAsNode, Node options, inspect/debug, ASAR integrity/loading. Test CDP loopback hiện chỉ thuộc external QA driver; không ship harness hoặc chế độ cấp quyền QA trong product.
- Owner cung cấp luồng ký chính thức qua công cụ được phép, không gửi key/token trong chat. Thực ký Developer ID, notarize, staple và kiểm Gatekeeper trên máy sạch; chưa có bằng chứng các bước này. Không dùng signature adhoc của vendor làm signature Agent Studio.
- Qualify production installer/updater và worker-stop supervisor, active-run quiescence, schema migration/rollback khi đổi schema, interrupted deployment/power loss, supported OS/architecture. Local test chỉ schema22, app dừng trước update/rollback, SQLite fault atomicity; không chứng minh toàn bộ production lifecycle.
- Credential/process/network isolation và permission ngoài model phải được kiểm thật trước native/untrusted execution. Mapping/tokenizer/enforcement, real accounts/policy và Claude deferred vẫn chưa PASS. Không xoay tài khoản để vượt quota.
- Trusted owner/supervisor/approval exact commit và artifact verification trước bật quyền; approve dialog không tự chứng minh danh tính owner. Native và merge tiếp tục tắt.
- Owner phê duyệt release/deploy/merge riêng sau khi tất cả mandatory gates đạt, hoặc quyết định thay scope được ghi ADR. Không tự kích hoạt Phase 8.

Local CLI có thể review an toàn, không phân phối: `python3 scripts/local_package.py verify PACKAGE_ROOT EXPECTED_DIGEST`. Build vào thư mục mới dưới phase7/local-release/artifacts hoặc /private/tmp/agent-studio-*; installer chỉ các private roots đó. `install ROOT PACKAGE DIGEST GENERATION OPERATION_ID`, `current ROOT`, `rollback ROOT DIGEST GENERATION OPERATION_ID`; không phải installer production. Digest phải lấy từ nguồn tin cậy ngoài package.
