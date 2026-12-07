# Phạm vi Claude — quyết định kỹ thuật đề xuất trong Phase 0

Ngày đối chiếu: 2026-11-28. Không sửa ADR-002/006 approved; Codex trước, Claude sau và auth phải được provider cho phép vẫn giữ nguyên. Chưa cài Claude CLI, chưa thử account Claude; quyền account test hiện có chỉ áp dụng Codex.

## Chế độ được đánh giá

| Chế độ | Phạm vi hiện tại | Điều kiện trước khi enable |
|---|---|---|
| Native launcher | Candidate: mở binary Claude Code nguyên bản, người dùng tự hoàn thành auth của Anthropic; không đưa login Claude.ai riêng vào Agent Studio | Kiểm chứng binary/version, điều khoản áp dụng, sandbox, auth/status và lifecycle; owner cho phép cài và dùng account test |
| CLI headless orchestration bằng subscription | **BLOCKED / disabled** | Cần chốt mô hình nhúng và billing phù hợp policy; khả năng `-p` tồn tại không tự cấp quyền cho mọi sản phẩm third-party |
| Agent SDK/API hoặc cloud | **Disabled; chưa được owner chọn** | Owner phê duyệt phương án và chi phí; dùng auth chính thức do provider quản lý, không yêu cầu gửi key trong chat |
| Thu thập/reuse OAuth token, proxy private endpoint, mô phỏng Claude.ai login | **Không hỗ trợ** | Không có đường bật qua config/model hoặc approval task thường |

Native launcher là candidate về policy, không được báo cáo là automated adapter đã hoạt động. Chưa có capability streaming/cancel/resume/sandbox Claude được xác minh, nên các capability này phải unavailable thay vì fake success.

## Nguồn chính thức và cách áp dụng

[Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance), các mục “Can customers offer Claude Code in their products?” và “Authentication and credential use”: tài liệu cho phép end user đăng nhập vào binary Claude Code nguyên bản trong các điều kiện hosting nêu trên; đồng thời cấm thu thập/intermediate credential và cấm đưa Claude.ai login riêng hoặc route consumer credential thay người dùng. Developer sản phẩm được hướng đến API/cloud. Vì vậy phải xác định native launch hay credential routing, không kết luận subscription luôn bị cấm hoặc luôn được phép.

[Run Claude Code programmatically](https://code.claude.com/docs/en/headless) mô tả `-p`, structured output và continue. Trang cảnh báo non-bare discovery có thể chạy hooks/MCP mà không có workspace trust dialog; `--bare` giảm discovery nhưng **không dùng subscription login**, hướng tới API/cloud. Không thể vừa chọn bare để giảm rủi ro vừa tuyên bố giữ được subscription auth.

[Authentication](https://code.claude.com/docs/en/authentication) mô tả browser login và nhiều phương thức/account; không dùng tài liệu này làm bằng chứng profile isolation hay identity thực tế đã test.

## Thiết kế kiểm chứng cụ thể, chưa thực hiện

1. Owner cho phép cài CLI chính thức và xác nhận account Claude test được phép; chưa tự chạy installer hay chấp nhận commercial terms thay owner.
2. Ghi version và capability từ CLI help. Dùng repo disposable không có hook/MCP/plugin; quản lý config/profile theo phương thức chính thức đã verify. Không đọc/copy token/keychain item.
3. Owner tự login trong flow Anthropic. Probe status/identity chỉ qua metadata chính thức được hỗ trợ, không lưu account identifier.
4. Kiểm tra native launcher + sandbox trước; chỉ thử headless subscription sau khi xác định policy cho mô hình đó. Failure/quota pause, không chuyển account/API tự động.
5. QA độc lập và bản scope owner review trước enable. API/cloud là proposal riêng, không phải fallback âm thầm.

## Verdict

**Phạm vi fail-closed đã rõ; technical verification Claude còn BLOCKED.** Để giữ nguyên TECHNICAL-POC.md, không tự loại blocker Claude khỏi gate. Nếu owner muốn gate Codex-only, đó là thay đổi requirement/gate cần owner chốt rõ trước khi cập nhật baseline. Bản đề xuất này không tự thực hiện thay đổi đó.
