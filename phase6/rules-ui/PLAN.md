# Kế hoạch — Rules UI chỉ đọc

Ngày 2026-12-03, Phase 6 theo ADR-016; owner đã phê duyệt các phase trước. Branch `codex/phase-6-development-studio`. Baseline implementation: Accounts checkpoint `69662f6574d7bf264db21b66d8412e0d31e9094bfabc426e9ce1e6d7afe9bd6a`. Phase 8 theo ADR-017 vẫn planned. Native/merge OFF.

1. Thêm projection journal đọc rule versions, không đổi schema20 hoặc core RuleRepository/rule-engine. Global/Role dùng chung; Project/Workflow/Task lọc bằng ownership SQL trước materialize nội dung. Rule hash dùng verifier hiện có; approval refs không ra renderer.
2. Catalog/history phân trang keyset tối đa100; chi tiết version plaintext/hash. Parent current-catalog preview main tự derive owner Agent/role/root task/workflow từ run thuộc project. Historical child execution pin là projection riêng, kiểm step/execution/context/hash/identity; không thay pin hoặc memory.
3. Fixed IPC `studio:rules-read`, exact bounded request/DTO, sender/main frame và current host grant trước/sau đọc. UI có loading/error/empty/unavailable, generation/selection fencing, keyboard/compact layout. Draft/approve/discard/archive/migration unavailable, không write endpoint.
4. Kiểm thử developer, independent negative QA, actual Electron và full regression. Không tăng test/production caps; giữ evidence FAIL trước sửa. Chốt report/checkpoint với source/artifact/requirements hashes sau QA độc lập.

Effective selection phải tính toàn bộ matching active latest versions, tối đa1000 và262144 byte theo resolver. Vượt cap/conflict/metadata corruption chặn toàn preview, không cắt rule set. UI phân trang không giới hạn rules được tính. Parent preview không phải worker admission, immutable historical pin không phải chứng minh worker đang chạy; permission declaration không cấp quyền OS/provider.

Các bước sau checkpoint: Rules editor/lifecycle có exact plan/revision, trusted main approval và atomic receipt riêng; workflow editor, logs/settings, recovery/criteria edit và closing QA vẫn thuộc gate Phase6. Không tự chuyển Phase7/8.
