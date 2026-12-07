# Phase 6 — Agent/Role UI

Owner yêu cầu hoàn thiện Agent/Role và QA độc lập, native/merge tắt. Tiếp checkpoint worktree-registration703/93 trên codex/phase-6-development-studio; ADR016/baseline không đổi, không Phase7/release/provider/auth.

Phạm vi FR03/docs06: sidebar Agents/Roles, catalog keyset100 mỗi trang, tạo/sửa/lưu trữ mềm với UUID ổn định; Agent detail gồm identity/role và recorded memory/rule/checkpoint refs trong project, binding history toàn cục đã lọc account/profile/provider. Chỉ metadata, không thêm skill/level/training hoặc account/binding/execute APIs.

Registry hiện là global theo schema. Current project grant chỉ fence cửa sổ/ngữ cảnh; synchronous trusted global authorization hook riêng mặc định unavailable. UI và native confirmation phải ghi rõ scope global, request/target/revision/role/plan hash. Hook không phải human owner proof, không tự cấu hình ở production main.

Schema20 bổ sung immutable request receipts, mutation+receipt trong một BEGIN IMMEDIATE transaction, canonical request/deterministic creation UUID, expected plan CAS và final sync document/root guard. Role revision phải pin khi tạo/đổi role của Agent. Exact replay sau restart trả historical receipt, không mở dialog hoặc sửa trạng thái hiện tại; conflicting payload phải chặn.

New UI mutation conservatively guards tất cả project: running/quota/auth executions, bound-account auth operation, unresolved workflow worker hoặc rootowner, entered-not-resumed recovery; role rename cũng kiểm các agent bị ảnh hưởng. ArchiveRole in-use và ArchiveAgent bound bị chặn. Không thay hành vi legacy headless registry; không sửa run/context/account/quota đã pin.

Exact bounded fixed IPC, no Node/generic invoke/paths/secrets; global catalog chỉ names/UUID/revision/archive/role. Detail10refs mỗi collection, own-index dense arrays, SHA256/bounds/truncation và current project filtering trước materialization. Metadata refs không attestation nội dung artifact, worker liveness hoặc restore.

Tests: positive CRUD, global-vs-project authority, revision/SQL atomic faults, migration19→20, durable replay/corrupt receipts, paused/auth/unresolved/recovery guards, scoped refs/redaction, lifecycle/transport, actual Electron/full regression/independent copy. Mỗi failure giữ evidence; final checkpoint sau QA/hash verification.

Test-infrastructure adjustment sau evidence: independent firstcheck chạm60s ở677partial, root722mất59.612s. Chỉ test-command harness cap nâng90s để phù hợp suite>700cases; build60s, Electron50s, productionGit500ms/2s không đổi. Thêm recordtimeoutMs/errorCode/signal, giữ originalFAIL và chạy lại root/freshindependent90. Đây là implementation test budget, không đổi acceptance/baseline/security requirement.
