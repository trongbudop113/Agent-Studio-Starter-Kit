# Phase 6 — Tiêu chí đóng E07 và gate chuyển tiếp

Đợt hoàn thiện cuối theo owner ngày2026-12-04 đối chiếu **yêu cầu gốc**, chi tiết [acceptance matrix](completion/ACCEPTANCE.md). Không đổi yêu cầu/ADR đã duyệt. Native và merge OFF.

| E07 bắt buộc | Implementation/evidence |
| --- | --- |
| Electron boundary/project scope | Sandboxed session, fixed IPC/DTO, current root/document fences; rerun toàn bộ actual desktop modes khi chốt |
| Dashboard/điều hướng | Đủ10 destinations, recorded status/count/read time; Projects/Tasks reuse panel authoritative |
| Agent/Role/Accounts/Rules | Các checkpoint metadata/lifecycle trước; unsupported native auth/owner actions visibly disabled |
| Project/task/Git review | Registration/worktree, pinned criteria, events/evidence refs, bounded Git snapshot/diff; không tự launch/merge |
| Workflow editor | Visual node/edge forms, existing validator trước controlled immutable publication; run cũ giữ pin, new task dùng version mới |
| Recovery dialog | Old/current binding, checkpoint refs/age unknown nếu thiếu timestamp, missing data, validation và confirmation unavailable nếu thiếu trusted supervisor |
| Logs/Settings/i18n/UX | Run-scoped redacted transition metadata; actual main settings, VI/EN labels/status, keyboard/focus/loading/error/empty/confirmation |
| Closing QA/checkpoint | Developer/independent fresh full suite +mọi actual desktop modes, original acceptance matrix và source/evidence/requirements hashes |

E07 đã chốt bằng independent exact-final784/784tests và148/148actual Electron PASS; acceptance/QA/checkpoint tại completion/. Không dùng các checkpoint từng phần để thay cho kết quả closing này. Native/merge OFF và release chưa được qualify.

Các mục từng ghi thêm như requirements version/edit, generic artifact/test-content verifier hoặc universal Git cold-start/rootcause proof **không phải yêu cầu E07 độc lập**; audit đã chỉ ra nguồn cụ thể. Những giới hạn này vẫn được ghi nhận, không gọi đã verify. Source/Git/owner thật chỉ được qualify khi bật feature/release tương ứng.

Gate native/live accounts/credential/process/owner/supervisor/real provider/signing/notarization giữ nguyên theo ADR013–016 và chuyển sang theo dõi Phase7 security/enablement/release. Không biến unknown thành PASS, không bật merge/native để đóng UI. Phase8 skill/level, solo-role và office dashboard vẫn planned theo ADR017.

Historical failures, test-budget adjustment, Git500ms first-use mitigation và copied dependency provenance tại các milestone cũ giữ nguyên; không xóa evidence hoặc gọi finite tests là universal timing/security proof.
