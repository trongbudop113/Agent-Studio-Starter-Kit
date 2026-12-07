# Phase 2 — Managed CLI host candidate

Owner “tiếp tục” trong Phase2 theo ADR011, không Phase3. Hoàn thiện phần host còn thiếu của milestone Claude/Gemini trước, không cài CLI hoặc thử account thật.

1. Probe binary được caller chọn/pin bằng hash, --version và --help trong private empty home/workspace; không lấy auth/version từ profile owner.
2. Canonical private homes/workspaces disjoint, chặn startup config/link discovery, snapshot caller config trước await. Policy files riêng do host tạo/pin, không overwrite config/auth của CLI.
3. Explicit env/stdin, fixed command flags, status/profile file lock cross-instance và confirmed process-group close trước release. Không xóa stale lock theo thời gian; probe cleanup không chắc chắn phải quarantine temp root.
4. Claude native auth status trả metadata allowlist; configDirectory phải match, loggedIn boolean và authMethod hợp lệ; không persist email. API/thirdparty mode chưa được owner cho phép → unknown, không chuyển billing. Gemini không suy identity bằng thư mục/exit code, status unknown.
5. Fixture tests tamper/mode/overlap/flags/status/locks/env injection và account manager/core/journal; independent QA, clean install và checkpoint. Bằng chứng vendor CLI/native keychain/auth/OS isolation/policy vẫn là gate trước enablement.
