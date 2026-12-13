# User stories

| ID | Story | Acceptance | Priority |
|---|---|---|---|
| US01 | Connect distinct accounts | AC01 | P0 |
| US02 | Add Designer dynamically | AC02 | P0 |
| US03 | Rebind authorized account | AC03, AC05 | P0 |
| US04 | Recover interrupted task | AC04 | P0 |
| US05 | Configure role rules | AC05, AC09 | P0 |
| US06 | Add provider adapter | AC06, AC12 | P0 |
| US07 | Run analysis/dev/QA workflow | AC07, AC08 | P0 |
| US08 | Pause on quota | AC10 | P0 |
| US09 | Backup local data | AC11 | P0 |
| US10 | Review code and test evidence | AC08, AC13 | P1 |
| US11 | Edit workflow visually | AC02, AC07 | P1 |
Refine estimates and dependencies after PoC.


## Phase 8 — Planned theo ADR-017

| ID | Story | Acceptance dự kiến | Phase |
|---|---|---|---|
| US12 | Role có skill profile riêng, Agent học qua bài đánh giá và tăng level có bằng chứng | EXT-01: skill version pin, approved catalog, evaluation/audit; level không tăng permission | 8 |
| US13 | Giao task cho Agent trong dashboard phòng làm việc | EXT-02: nhân vật map stable Agent ID, durable assignment, trạng thái thật, có keyboard/list alternative | 8 |
| US14 | Chọn một role/Agent để làm việc riêng | EXT-03: single-role workflow được backend kiểm, context/checkpoint/recovery, handoff sang đội có kiểm soát | 8 |

Các acceptance chi tiết vẫn cần design review trước implementation; planned không phải test PASS. Tham chiếu phase8/PLAN.md và backlog/POST-PHASE-EXTENSIONS.md.

## Phase 9 — Owner phân bổ ngày 2026-12-07 (ADR-020)

| ID | Story | Acceptance | Phase |
|---|---|---|---|
| US15 | Mỗi Agent tự chọn skill phù hợp role và task từ catalog được duyệt, giải thích lựa chọn | P9-01–02: provenance/evaluation, pin/rollback, thiếu skill bắt buộc thì chặn | 9 |
| US16 | Agent nhận xác minh bàn giao và đọc lại mục tiêu trước khi làm | P9-03–07: nội dung/criteria/readback, durable receipt, bounded retry và pause | 9 |
| US17 | Xem báo cáo riêng từng Agent và kết quả tổng hợp truy vết tới mục tiêu ban đầu | P9-08–12: evidence/verdict, lịch sử, UI, permission và regression | 9 |

Chi tiết [Phase 9](../phase9/PLAN.md); PLANNED, không phải runtime PASS hoặc đóng Phase 8.

Cập nhật2026-12-07/ADR021: Phase8 đã COMPLETE_LOCAL_VERIFIED sau independent QA; US15–17 vào Phase9 ACTIVE, implementation chưa bắt đầu. “PLANNED” phía trên ghi trạng thái ngày phân bổ; xem [status](../phase9/STATUS.md). Không suy qualification Phase8 thành runtime PASS cho Phase9.

## Phase9 — Designer theo nhu cầu (ADR022)

| ID | Story | Acceptance | Phase |
|---|---|---|---|
| US18 | Designer tham gia khi task cần thiết kế, đọc project/system design và BA requirements, chọn skill phù hợp | P9-13–15,20–22: routing/context/skill pins, review/handoff/report và solo/permissions | 9 |
| US19 | Dùng master component chung và kiểm mọi consumer khi master thay đổi | P9-16–17: shared source/design-to-code mapping, nested impact graph, coverage và regression | 9 |
| US20 | Thêm feature/app giữ nhất quán theo approved design system xuyên suốt | P9-18–19: tokens/patterns/states, scope/version/migration/rollback và independent evidence | 9 |

Chi tiết [Designer](../phase9/DESIGNER.md); đã đưa vào Phase9, chưa tạo Agent instance hoặc runtime PASS.

## Mobile/Flutter và nhiều source (owner bổ sung 2026-12-12)

- US21: QC ưu tiên Flutter mobile, phân biệt unit/widget/integration/mock/emulator/device, có matrix Android/iOS/lifecycle/permission/offline/a11y và API–DB khi task yêu cầu; evidence NOT_RUN/BLOCKED rõ.
- US22: Dev có Flutter, API/BE, DB/migration và feature reuse skill theo task, giữ design/architecture app đích; không tăng quyền hoặc level từ việc thêm skill.
- US23: Một workspace liên kết nhiều repo Flutter/BE/DB/donor với aliases, revisions/hashes và source-to-target mapping. Mỗi execution pin active implementation target, các source khác readonly; source/grant drift block admission.
- US24: UI chọn/kiểm source, quyền/target và mapping, persistence/reopen và owner confirmation trước liên kết thật; không clone/đọc secret hoặc chạy source scripts ngầm. API foundation tại phase9/mobile-sources; UI chưa được chứng nhận trong mốc backend.
