# Phase 3 — Native qualification và Claude deny-all hardening

Owner TIẾP THEO tiếp ADR012, baseline257. Đọc official docs theo quyền mạng đã cấp; probe Codex version/schema với empty temporary profile, không auth/account/model, không API credentials, không cài CLI/library. Giữ native controls disabled nếu không đủ bằng chứng.

1. Lưu version/binary hash/schema hashes và properties của Codex thread/turn params, không gọi account endpoints hoặc mở App Server session.
2. Matrix tài liệu chính thức cho Codex/Claude/Gemini: model selection/output cap/tool policy/token count, phân biệt REST API và CLI harness. Không xem schema fields/help hoặc text tokenizer là full native request count.
3. Claude managed host bổ sung --disallowedTools '*' cùng --tools '', strict empty MCP và existing restricted/safe-mode/no-prompts; probe help phải có deny flag trước status/open. Không bật executionControls từ flag presence.
4. Actual process fixture kiểm deny-all args, missing/misleading help fail-closed, regression và independent QA, clean offline reproduction/checkpoint. Không Phase4 hoặc đóng toàn Phase3; blockers ghi rõ thay vì giả native implementation PASS.
