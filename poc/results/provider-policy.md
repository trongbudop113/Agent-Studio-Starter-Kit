# Nguồn chính thức và nhận định provider

Đọc ngày 2026-11-27, theo quyền owner: chỉ tài liệu/điều khoản trên mạng; **không thử tài khoản thật**. Đây là ghi chú xác minh kỹ thuật và điều kiện tích hợp, không phải xác nhận mọi loại subscription/triển khai đều được phép. Không lấy kết luận từ diễn đàn hoặc snippet tìm kiếm.

## Codex

- [App Server](https://learn.chatgpt.com/docs/app-server) (URL cũ `https://developers.openai.com/codex/app-server` chuyển hướng): giao thức initialize, thread/start, thread/resume, turn/start, turn/interrupt; notification delta/completed. Có managed login browser/device-code, account/read, logout. Đề xuất dùng managed login và stdio, không dùng token do ứng dụng thu thập.
- [Authentication](https://learn.chatgpt.com/docs/auth): ChatGPT subscription và API là hai phương thức chính thức; cấu hình credential store có file/keyring/auto/ephemeral. Account metadata không thay cho kiểm tra ba identity độc lập. Không đọc auth store; không kết luận keyring tách theo profile khi chưa thử.
- [Environment variables](https://learn.chatgpt.com/docs/config-file/environment-variables): CODEX_HOME đặt root cho state/config/auth; thư mục phải tồn tại. Tách root chưa phải isolation OS.
- [Terms of Use](https://openai.com/policies/terms-of-use/), hiệu lực 2026-01-01: hạn chế chia sẻ credential, tự động trích xuất và né giới hạn. [Service Terms](https://openai.com/policies/service-terms/), cập nhật 2026-11-13: beta/alpha không bảo đảm ổn định.

Suy luận: App Server là ứng viên kỹ thuật phù hợp hơn UI automation; vẫn cần đối chiếu loại account/hợp đồng, phiên bản CLI và thử nghiệm được owner cho phép trước khi bật adapter thật. Không suy diễn điều khoản trích xuất chung thành lệnh cấm toàn bộ giao thức chính thức.

## Claude Code

- [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance), mục “Can customers offer Claude Code in their products?” có điều kiện chạy binary nguyên bản, commercial terms và billing trực tiếp cho end user.
- Cùng trang, mục “Authentication and credential use” giới hạn OAuth cho ứng dụng native; không cho ứng dụng bên thứ ba cung cấp Claude.ai login riêng hoặc thay người dùng định tuyến qua credential consumer. Tài liệu hướng developer sản phẩm đến API/cloud chính thức; không được thu thập credential/session token.
- [Authentication](https://code.claude.com/docs/en/authentication) mô tả các luồng đăng nhập và managed settings. [Commercial Terms](https://www.anthropic.com/legal/commercial-terms) hiệu lực 2025-06-17; [Consumer Terms](https://www.anthropic.com/legal/consumer-terms) trang trả về bản địa hóa tiếng Hàn, hiệu lực hiển thị 2025-10-08; không dùng bản địa hóa này để kết luận chi tiết điều khoản.

Suy luận: hai phần policy cần được áp dụng đúng vào kiến trúc launcher/orchestrator dự định; chưa đủ căn cứ bật subscription adapter cho Agent Studio. **AC12 BLOCKED**, không gọi private endpoint, không cài Claude, không tự chuyển sang API. API/cloud là lựa chọn cần owner phê duyệt riêng. Khi tiếp tục phải kiểm tra lại tài liệu vì policy có thể đổi.

## Bằng chứng tại máy

`environment.json`, `codex-*-help.txt`, `empty-profile-probes.json`, `codex-schema-probe.json`. Schema có 331 file và các method dự kiến; chỉ lưu hash/schema method availability, không coi schema là kiểm thử runtime. Các command chỉ dùng profile tạm rỗng, không đăng nhập/logout profile thật.
