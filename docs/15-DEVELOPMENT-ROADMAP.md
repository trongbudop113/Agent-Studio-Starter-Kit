# Roadmap — Phase 0 đến Phase 10

Phase9 mở rộng ngày2026-12-07/ADR022 với **Designer on-demand**, project/system/design context, master component reuse/propagation và consistency xuyên màn hình/feature/app. [Contract và acceptance P9-13–22](../phase9/DESIGNER.md); thuộc Phase9 hiện tại, không phase mới, chưa runtime implementation. ReleaseBLOCKED/native+mergeOFF.
W1 Phase 0 PoC; W2–3 provider core; W4 dynamic agents/accounts; W5–6 memory/recovery; W7 rules; W8–9 workflow; W10 development studio; W11–12 security, E2E, packaging. Each gate requires evidence and owner approval. If provider policy or isolation fails, stop and revise scope. P2 analytics/plugin distribution after v1.0. macOS installer signing/notarization depends on owner credentials and tooling.


## Phase 8 — Năng lực Agent, chế độ làm riêng và dashboard phòng làm việc

Owner phân bổ ngày 2026-12-02 theo ADR-017. Triển khai sau Phase 7; thời lượng Phase 8 chưa ấn định. Khung W1–12 ở trên chỉ là ước tính ban đầu cho Phase 0–7, không phải lịch hoàn tất Phase 8.

1. Skill profile/version riêng theo role, Agent chọn skill trong catalog được phép; evaluation/training có bằng chứng và tiến trình level riêng của Agent.
2. Mode làm việc với một role/Agent qua workflow có pin/context/checkpoint và các gate hiện hành.
3. Dashboard dạng phòng làm việc: nhân vật map stable Agent ID, giao task đúng Agent, trạng thái dựa dữ liệu đã lưu/xác minh.
4. Integration/E2E và QA độc lập, checkpoint, owner review để chốt Phase 8.

Chi tiết phạm vi/acceptance dự kiến tại [kế hoạch Phase 8](../phase8/PLAN.md) và [EXT-01–03](../backlog/POST-PHASE-EXTENSIONS.md). Hiện Phase 6 đang triển khai; việc phân bổ này chưa kích hoạt Phase 8, không thay các gate native/merge/release hoặc tự cấp quyền thực thi.

## Kích hoạt ngày 2026-12-05

Theo owner/ADR019, Phase7 chốt COMPLETE_LOCAL_VERIFIED; ký/notarization hoãn, releaseBLOCKED, native/mergeOFF. Phase8 được phép bắt đầu theo phạm vi ADR017; các dòng trạng thái Phase6/Phase8 planned phía trên mô tả thời điểm lập roadmap, không phải trạng thái hiện tại. Không đổi acceptance hoặc mở quyền phát hành/enablement.

## Phase 9 — Đội Agent và chất lượng xuyên suốt

Owner yêu cầu thêm ngày 2026-12-07 (ADR-020): ba Agent tự chọn skill phù hợp role/task trong catalog được duyệt; chuyển giao hai chiều có kiểm nội dung, criteria traceability và readback; báo cáo riêng từng Agent và tổng hợp cho owner. Chi tiết/mốc/acceptance P9-01–12 tại [Phase 9](../phase9/PLAN.md).

Trạng thái PLANNED, sau Phase 8; không đóng Phase 8 hoặc kích hoạt runtime Phase 9 trong lượt lập kế hoạch. Thứ tự: skill selection → verified handoff → reports/UI → E2E/QA độc lập. Không bảo đảm tuyệt đối kết quả AI; dùng bằng chứng và gate dừng. Release BLOCKED, native/merge OFF.

## Kích hoạt Phase9 ngày2026-12-07

Conditional owner instruction/ADR021 đã thỏa: Phase8 COMPLETE_LOCAL_VERIFIED, developer/independent916Node/177Electron và manual rollback/rebind PASS; xem [closing](../phase8/completion/REPORT.md), [QA](../phase8/completion/QA-REPORT.md). Phase9 ACTIVE, bắt đầu9.1 task-aware approved skill selection; [status](../phase9/STATUS.md). PLANNED phía trên là trạng thái khi phân bổ roadmap, không phải hiện tại. Chưa nghiệm thu implementation Phase9; releaseBLOCKED/native+mergeOFF.


## Phase10 — Owner kích hoạt 2026-12-13
UI cấu hình đội theo project: role/Agent độc lập, skill/policy đã duyệt, recorded account metadata; preview→native confirm→durable version/CAS/reopen; tiêu thụ bởi existing approved task drafts và QA độc lập. [Plan](../phase10/PLAN.md). Chỉ scope owner vừa yêu cầu, không mặc định mở các bước provider/device/release được đề xuất trước đó. Release BLOCKED/nativeOFF/mergeOFF.
