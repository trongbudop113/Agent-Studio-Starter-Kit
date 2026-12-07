# Official CLI host research — 2026-11-28

Chỉ đọc tài liệu chính thức; chưa cài hoặc chạy CLI provider/account thật.

- [Claude CLI reference](https://code.claude.com/docs/en/cli-reference): native auth status, restricted/safe-mode, tools, strict MCP/settings, print JSONL và no-session-persistence là cơ sở command plan; --help của exact binary phải quảng bá flags trước khi host chấp nhận. Chưa coi fixture help là official runtime verification.
- [Claude authentication](https://code.claude.com/docs/en/authentication): CLAUDE_CONFIG_DIR hỗ trợ profile riêng, nhưng có ngoại lệ Console/keyless auth. Host chỉ nhận metadata claude.ai với configDirectory khớp; không mở API/cloud billing hoặc đọc store. OS credential isolation chưa chứng minh.
- [Gemini configuration](https://geminicli.com/docs/reference/configuration/): system settings/defaults có override path; hooksConfig.enabled và admin extension/MCP/skills controls cùng tool allowlist được đưa vào host-owned settings. Hash policy file không chứng minh CLI đã áp dụng đúng từng setting.
- [Gemini path implementation](https://raw.githubusercontent.com/google-gemini/gemini-cli/main/packages/core/src/utils/paths.ts): GEMINI_CLI_HOME chọn home cho CLI. Đây không là sandbox hoặc identity probe.

Policy của milestone trước vẫn áp dụng: [Claude legal](https://code.claude.com/docs/en/legal-and-compliance), [Gemini terms/privacy](https://geminicli.com/docs/resources/tos-privacy/). Unmodified binary/native auth + policy/deployment review trước enablement. Không private endpoint/OAuth extraction, không token/config-store copy, không tự cài CLI hoặc chọn API mode. Real providers giữ disabled.
