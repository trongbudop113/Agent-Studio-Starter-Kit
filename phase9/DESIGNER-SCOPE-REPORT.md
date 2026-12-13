# Phase9 — Bổ sung Designer theo yêu cầu owner

Ngày2026-12-07. Nhánh codex/phase-9-team-quality. Phạm vi lượt này: cập nhật yêu cầu/acceptance và prompt/role template, chưa tạo Agent instance hoặc runtime workflow. Release BLOCKED/native+mergeOFF.

## Kết quả

Designer được đưa vào Phase9 hiện tại, tham gia khi task cần màn hình/UX/shared component hoặc app mới. Đầu vào bắt buộc gồm cấu trúc project, system design, design system hiện có và tài liệu/BA requirements. BA là Analyst hiện có; Designer có stable identity/role/skills/progress riêng, không gắn provider/account.

Master component có nguồn chuẩn, design-to-code mapping và direct/nested consumer graph. Sửa master phải kiểm tất cả nơi dùng; không clone/detach rồi gọi đồng bộ. Feature mới kế thừa approved baseline; app mới trong product family dùng shared foundation có scope/version/migration/rollback. App đã pin không bị âm thầm nâng phiên bản; consumer chưa migrate hoặc chưa được kiểm không được trình bày là đã đồng bộ toàn bộ. Hash/screenshot/name giống nhau không tự chứng minh design và code tương ứng.

Luồng cần design có BA→Designer→design review→Dev→QA cùng các review/authority hiện hành; task backend không cần thì skip có lý do. Thiếu design bắt buộc thì BLOCKED. Handoff/report chứa screen/flow/state spec, component/token manifest, consistency/impact matrix, review/evidence/blockers và readback của Developer. Host/verifier/independent QA phải enforce; prompt không thay security boundary.

## Tích hợp roadmap

- 9.1: Designer skill selection và project/system/design context contracts.
- 9.2: optional routing/design review, master consumer impact và consistency verifier/handoff.
- 9.3: báo cáo Designer và UI thể hiện join/skip, baseline, affected consumers và verified/pending states.
- 9.4: acceptance P9-01–22, ba role/bốn role/solo, propagation/migration/rollback, recovery và independent QA.

Chi tiết tại DESIGNER.md, PLAN.md, ADR022 và US18–20. Ba role chính vẫn giữ chức năng cũ; Designer không thay Developer/QA hoặc tự cấp quyền business code/merge.

## Kiểm tra và giới hạn

Root kiểm197relative links trong13tài liệu, không thiếu;22acceptance IDs liên tục/không trùng; ADR001–021 giữ nguyên;417frozen source files Phase8 không đổi; git diff --check exit0. Bằng chứng máy đọc tại results/designer-scope-verification.json. QA độc lập phạm vi yêu cầu được ghi riêng tại DESIGNER-SCOPE-QA.md.

Runtime tests NOT_RUN cho lượt này; không dùng916Node/177Electron Phase8 làm bằng chứng Designer. Chưa có component registry/consumer scanner/consistency verifier hoặc routing runtime cho extension mới. Không tự cài skill/design tool/plugin, auth thật, phát hành hoặc thay ngưỡng level.

Không blocker cho việc ghi nhận yêu cầu. Khi triển khai cần chọn baseline/tool có quyền theo từng project, catalog/benchmark/policy được duyệt và reader/verifier bounded; thiếu thì hệ thống phải dừng đúng gate. Chất lượng thiết kế còn cần test/review thực tế, không cam kết AI luôn đúng.

## Changed files

phase9/DESIGNER.md, PLAN.md, STATUS.md; prompts/DESIGNER.md; rules/ROLE-TEMPLATES.md; docs/06-UI-UX-SPECIFICATION.md,12-WORKFLOW-ENGINE.md,15-DEVELOPMENT-ROADMAP.md; backlog/USER-STORIES.md,EPICS.md,SPRINT-PLAN.md; README.md; DECISIONS.md; báo cáo/QA/checkpoint của milestone Designer. Danh sách/hash chi tiết tại results/designer-scope-verification.json và designer-scope-checkpoint.json. Historical checkpoints không sửa.
