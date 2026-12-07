# Provider research — 2026-11-28

Chỉ đọc nguồn chính thức trên mạng, không login/model/private endpoint. Máy chưa có `claude` hoặc `gemini` trên PATH; không cài binary và không suy version/hash vendor từ fixture Node. Candidate không được bật mặc định.

## Claude Code

- [Headless](https://code.claude.com/docs/en/headless): `-p`, stream-json + verbose + include-partial-messages; delta nằm trong stream_event, result phải kiểm success/error. Native CLI có thể phát api_retry; adapter dừng khi thấy quota/auth code, không chủ động retry/rotation.
- [CLI reference](https://code.claude.com/docs/en/cli-reference): có native auth login/status. Candidate chưa hiện thực managed auth launcher thật; host phải dùng official flow và chỉ trả metadata schema, không token.
- [Legal/compliance](https://code.claude.com/docs/en/legal-and-compliance): điều kiện chạy binary nguyên bản và auth/billing của end user cần được áp dụng cùng giới hạn third-party credential routing. Không suy CLI support thành quyền tự cung cấp Claude.ai login hoặc dùng subscription thay người dùng. `--bare` trong docs headless hiện dùng API auth, nên không tự thêm flag đó hoặc chọn billing mode.

Nhận định: có đủ contract để viết parser/fixture, chưa đủ bằng chứng bật deployment/subscription integration dự định. Host CLI/profile/settings/hooks/MCP và policy cụ thể phải được kiểm chứng; API/cloud cần owner approval riêng.

## Gemini CLI

- [Headless reference](https://geminicli.com/docs/cli/headless/): JSONL init/message/tool_use/tool_result/error/result, exit status phải kiểm; không coi một result success trên stdout là process thành công.
- [Official output types](https://raw.githubusercontent.com/google-gemini/gemini-cli/main/packages/core/src/output/types.ts): message assistant.content và result.status; error/warning và result.error có schema khác nhau. Không suy rate limit từ free-text message. Gemini quota classification của candidate hiện unsupported; unknown failures là PROVIDER_ERROR.
- [Authentication](https://geminicli.com/docs/get-started/authentication/) và [terms/privacy](https://geminicli.com/docs/resources/tos-privacy/): phương thức đăng nhập quyết định điều khoản áp dụng; không truy cập trực tiếp service bằng CLI OAuth ngoài luồng được hỗ trợ.

Nhận định: dùng unmodified official CLI là hướng cần kiểm chứng tiếp, không gọi underlying/private services hoặc lấy credential. Chưa có official identity/status probe được xác minh trong candidate; default status=unknown/identityVerified=false, managed binding bị chặn. Không tự chuyển API/Vertex billing.

## Gate và khả năng hiện tại

HeadlessHost là trusted injection boundary cho verified launcher/status/login, không là implementation managed host production. Không có host mặc định, và policy=unverified không launch. Node child fixtures chỉ chứng minh parser/transport/core/journal; không chứng minh official CLI version, auth isolation, CLI internal retry behavior, hooks/tools enforcement, provider policy hay billing. Tools trong stream bị từ chối; quan sát tool event không thể hoàn tác tool đã chạy bên trong CLI. Host tương lai cần enforcement trước launch. SDK sandbox=null nên core chặn untrusted.
