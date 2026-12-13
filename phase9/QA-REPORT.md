# QA độc lập — Kế hoạch Phase 9

Ngày 2026-12-07. Reviewer độc lập: `/root/phase9_planning_qa`, chỉ đọc; không sửa source, cài dependency, chạy provider hoặc commit.

**Verdict: PASS trong phạm vi lập kế hoạch; runtime NOT_RUN.** Không có blocker cần sửa trước khi ghi nhận roadmap. Không phải nghiệm thu implementation hoặc đóng Phase 8/9.

## Phạm vi và kết quả

- Đọc độc lập bảy tài liệu: README, DECISIONS, roadmap, epics, sprint plan, user stories và phase9/PLAN.md. Ba yêu cầu owner map tới 9.1/9.2/9.3; P9-01–12 đủ và không trùng.
- Đối chiếu `packages/agent-core/src/skills.ts`: hiện pin skill được yêu cầu trong profile, chưa selector tự chọn theo task. `packages/database/src/workflows.ts`: HandoffEvidence refs/hash và terminal/cleanup/context/finish receipt, chưa content verification/criteria/readback như kế hoạch mới. Khoảng thiếu được mô tả đúng.
- Handoff dự kiến có kiểm nội dung, traceability, readback, exact receipt, CAS/idempotency và recovery; quota/auth/cancel/bounded retry không bị bỏ qua. Báo cáo tách producer/verifier, không đổi NOT_RUN thành PASS, giữ lịch sử và tổng hợp owner.
- 175 relative Markdown links trong bảy tài liệu tồn tại; `git diff --check` exit0. Không đổi code trong packages/apps/tests hoặc evidence Phase5/7/8.
- Phase8 IN_PROGRESS, Phase9 PLANNED; release BLOCKED/native và merge OFF. Không bảo đảm tuyệt đối AI, tự tải skill, tăng quyền hoặc tự đặt ngưỡng level.

Plan SHA256 reviewer xác minh: `7c6195b964402f61297feb1f19af07f4774c2f28abe553085122cb51eb2756ae`. Root verification độc lập lưu tại results/planning-verification.json; checkpoint planning giữ hash tài liệu đã review. Báo cáo/checkpoint do parent ghi sau verdict, không phải nội dung đã được reviewer kiểm trước đó.

## Rủi ro còn lại

Readback cần stage quyền hạn chế trước business execution. Semantic correctness vẫn cần QA/test/owner, không thể suy từ hash. Artifact reader và schema/managed compatibility cần thiết kế khi triển khai. Các phần này không phải blocker lập kế hoạch; chưa có runtime evidence cho Phase9. Không chạy lại regression vì lượt này chỉ sửa tài liệu.
