# QA độc lập — phân bổ roadmap Phase 8

**QA hiện tại2026-12-07:** [independent closing report/12acceptance matrix](completion/QA-REPORT.md), Phase8 COMPLETE_LOCAL_VERIFIED, developer/independent916Node/177Electron và manual rollback/rebind PASS. Chỉ local/dev qualification; releaseBLOCKED/native+mergeOFF. Báo cáo dưới giữ nội dung planning lịch sử, không thay closing evidence mới.

Reviewer `/root/phase5_gate_review`, ngày 2026-12-02. **SCOPED PASS — DOCUMENTATION/PLANNING ONLY.** Không chạy runtime tests trong lượt này, không nghiệm thu implementation hoặc kích hoạt Phase 7/8.

## Kết quả đối chiếu

Owner đã yêu cầu đưa ba extension skills/level, dashboard phòng làm việc và chế độ một role vào Phase 8. ADR-017 ghi rõ đây là quyền phân bổ roadmap, chưa yêu cầu bắt đầu code. Roadmap, E09, Sprint 8, US12–14, EXT-01–03 và phase8/PLAN.md nhất quán:

- 8.1: EXT-01/US12 — skill profile/version, evaluation/training có bằng chứng và level theo stable Agent ID.
- 8.2: EXT-03/US14 — workflow một role/Agent, context/checkpoint/audit và handoff có kiểm soát.
- 8.3: EXT-02/US13 — dashboard phòng làm việc, durable assignment đúng Agent, trạng thái thật và keyboard/list alternative.
- 8.4: integration, independent QA, checkpoint và owner review.

E08 vẫn thuộc security/release Phase 7. Phase 6 tiếp tục; chưa bắt đầu implementation Phase 8. Level formula, bộ đánh giá, catalog/quyền chọn skill, style đồ họa và thời lượng còn cần design review, không bị trình bày như đã chốt. Acceptance trong backlog được ghi là dự kiến, không test PASS.

## Baseline và evidence lịch sử

Đã kiểm tra checkpoint Phase 6 Agent/Role có SHA256 `ebcf165ab776c9f03c5160fd161e4b734513236035da000651c22cb3410df615` và predecessor link. Cả **319 historical artifacts** giữ nguyên hash; không sửa checkpoint/evidence cũ. So sánh source baseline chỉ có đúng **10 existing documents** thay đổi như owner-authorized planning scope; toàn bộ 300 files trong apps/packages/scripts/tests và các package/config source còn lại không đổi.

Trong baseline 30 requirements documents, chỉ **5 hashes** thay đổi có quyền: DECISIONS.md, docs/15-DEVELOPMENT-ROADMAP.md, backlog/EPICS.md, backlog/SPRINT-PLAN.md, backlog/USER-STORIES.md. **25 hashes còn lại không đổi.** ADR001–016 khớp exact prefix/hash cũ; chỉ append ADR-017. QA lưu before/after hashes riêng trong results/qa-review.json, không ghi đè baseline của checkpoint lịch sử. Planning checkpoint mới giữ previousRequirementsHashes, authorizedRequirementChanges và predecessor Phase 6; Phase 8 planned documents được theo dõi riêng.

## Gate và giới hạn

Tài liệu giữ provider/account/role/agent độc lập; skill/level không tăng permission, bỏ QA hoặc mở merge. Skill version pin, approved catalog, measured progress, no fake liveness, no quota rotation và explicit solo/team handoff đều được ghi. Training không mặc định fine-tuning; style chưa chọn. Không có scope cấp quyền tài khoản thật, billing, cài CLI, deployment hoặc merge.

Planning allocation không đóng Phase 6, không kích hoạt Phase 7/8 và không đổi native/merge OFF. Mở phase vẫn cần evidence và owner approval. Những câu tham chiếu 722 tests/106 Electron của mốc Phase 6 là lịch sử đã được checkpoint, không phải runtime run hoặc PASS mới cho Phase 8.

Không phát hiện blocker tài liệu cho việc chốt **planning checkpoint**. Những quyết định thiết kế chưa chốt là prerequisite trước implementation tương ứng, không bị che thành acceptance đã đạt. Không có test runtime mới cần thực hiện cho thay đổi chỉ tài liệu này.

Evidence: results/qa-review.json và results/qa-final/source-hashes.json. Kết quả này giới hạn ở consistency/phạm vi/hash provenance; không thay cho future implementation QA.
