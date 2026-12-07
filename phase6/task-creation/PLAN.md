# Phase 6 — Tạo task và pin acceptance criteria

Tiếp tục checkpoint project-registration-ui614/54, không mở Phase7. Native provider và merge OFF. Mốc này tạo metadata/context, không tự launch worker hoặc cấp approval.

1. Pure bounded task definition: title, requirements nguyên văn và ordered criteria. Canonical schema chứa đủ ba trường được dùng trực tiếp làm memory requirements và runtime/handoff requirements hash.
2. Schema19 ghi spec/request receipt immutable, UNIQUE(projectId,requestId). Một transaction cho context ban đầu, workflow run/revision/binding, controlled-run marker và receipt. Retry đúng payload trả lại cùng IDs; payload khác cùng key bị CONFLICT.
3. Main giữ project/root authority; prepare plan pin exact workflow/hash/latest version, current agent/role revisions và effective rules. Native confirmation chứa toàn bộ nội dung, IDs/version/hash; sau await kiểm document-generation/single-flight/expiry rồi revalidate host và SQL plan trước commit.
4. Không mở public raw SQL/transaction hoặc nested BEGIN. Dùng module-internal memory write helper yêu cầu active transaction và private workflow run helper. SQL guard chặn shadow requirements trên task đã tạo, vẫn cho progress/adoption/rule migration giữ nguyên canonical requirements. Legacy workflow/context không bị retrofit thành task có spec.
5. UI catalog project-scoped, form tạo task, selected detail requirements/criteria, fixed create channel bên cạnh read/registerProject. Render plaintext, không giả test/owner/artifact proof; không account/provider selector hoặc controls/permissions từ renderer.
6. Independent negative QA, actual fake-provider core/handoff và actual Electron IPC/UI/persistence; checkpoint pin source/evidence/predecessor. Native dialog dùng synthetic answers trong tests, chưa human rendering/owner authentication qualification.
