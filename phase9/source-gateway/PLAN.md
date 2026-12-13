# Phase9.9 — Registered source file gateway

Owner tiếp tục hoàn thiện sau checkpoint9.8 `2b1c9dc83c6bb7223153fa0b8d0df1ed50d8f5ed873af0d7c13b7bdddb378c50`. Giữ proof cũ bất biến; release BLOCKED, native/merge OFF.

- Main-only reader cho explicit approved project/ref/path/revision/SHA256 và current file consent. Không tự tính hash mới để repin khi file thay đổi; không quét thư mục, Git clone hoặc đọc auth stores.
- Helper C riêng, mở từng component bằng descriptor/openat/nofollow; kiểm root/project inode, owner/mode/type/hardlink/size/mtime trước+sau. Bounded output/time; từ chối toàn kết quả nếu không UTF8/text an toàn. Không log nội dung khi lỗi.
- Trusted binary ngoài approved roots, hash/platform/arch manifest được kiểm; main recheck project/file consent/helper sau read. Path allowlist trước invocation, sensitive paths bị chặn trước open.
- Factory tạo SourceUiHost từ approved manifest, nối reader thật với existing schema31/UI/native-confirmed publish/Team pin/current admission. Không schema32, default/managed31, dialog chọn file tùy ý hoặc SDK/device enablement.
- Kiểm bằng file tổng hợp thực trên disk cho Flutter/API/DB/donor; publish/reopen/ACK/drift và actual fake core/handoff, full Node/Electron và independent QA, source/dependency seal.

Giới hạn: host phải cấp file scope và attestation nguồn đã review/redact; heuristic không chứng minh không có mọi loại secret. Không lấy source riêng của owner hoặc production data trong QA. File picker/real project composition và Flutter/device/API/DB benchmark vẫn cần scope cụ thể.
