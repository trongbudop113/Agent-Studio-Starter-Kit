# Phase 3 — Execution controls contract

Owner “tiếp theo” tiếp ADR012, không Phase4/real-provider enablement. Baseline readback checkpoint242 tests giữ nguyên. Không sửa approved requirements.

1. SDK khai báo optional model/config/output/tool-mode support; unknown/malformed/unsupported chặn trước lease. Snapshot strict allowlist, immutable trước await.
2. Core chuyển controls đã pin tới adapter, lưu cùng transaction execution trong journal schema7; proof recovery phải match model/config/output/continuation tool mode. Đối chiếu support trước readback/claim và sau capability await của execution.
3. Core chặn tool events nếu tools=none và usage vượt output limit; đây là protocol violation detection, không undo side effects hoặc tự tính native token. Trusted host phải enforce bên ngoài prompt.
4. Fake support chỉ opt-in, native Codex/headless (Claude/Gemini) chưa implement controls phải reject direct requests trước launch. Không giả support, không auth/model/network thật, no API billing/tokenizer dependency.
5. Developer+independent negative QA, journal reopen/migration, clean offline install, demo và checkpoint. Native tokenizer/config backend vẫn là blocker trước real enablement; không đóng toàn Phase3.
