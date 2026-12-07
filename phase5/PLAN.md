# Phase 5 — Workflow headless

Owner conditional transition sau G05/headless Phase4 QA400, ghi ADR015. Branch codex/phase-5-workflow. Native/merge vẫn tắt, không UI/Phase6 hoặc release.

Mốc đầu: pure immutable workflow graph/version/hash và validator theo docs12. Selectors dùng role/agent IDs từ trusted catalog, không role-name dispatch hoặc account/provider binding. Typed conditions, explicit error/cancel/quota/auth pause routes, approval purpose + exact artifact/commit binding declarations, missing/unreachable/ambiguous nodes và unbounded cycles fail closed. Retry-edge metadata bounded, QA-failed tối đa3; exhaustion phải tới owner pause. Đây là validation data, chưa runtime enforcement của AC07/approval.

Default graph backlog→analysis→analysis review→development→QA→approval→done. QA-failed quay development, requirement conflict quay analysis qua bounded retry edges. Version mới có thể thêm Designer bằng ID, không sửa core; old snapshot giữ nguyên.

Các mốc tiếp: SQLite version/run pinning + transactional transitions, XState orchestration theo ADR005, typed handoff/exact artifact approval contracts, core/journal/action integration và crash/retry/quota/cancel QA. Mốc đầu không thêm dependency XState vì chưa có interpreter, không dùng custom executor thay XState. Actual authority/UI/Git/native enablement vẫn gate riêng. Tests và independent isolated QA/checkpoint trước chốt mỗi mốc.
