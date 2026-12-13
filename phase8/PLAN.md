# Phase 8 — Skill/level, chế độ một role và dashboard phòng làm việc

**Cập nhật2026-12-07: COMPLETE_LOCAL_VERIFIED**, conditional owner instruction/ADR021 sau independent closure PASS. Closing bao phủ12acceptance EXT01–03; developer/independent916Node và177Electron, manual rollback/rebind và source/dependency integrity đạt. Xem [report](completion/REPORT.md), [QA](completion/QA-REPORT.md), [checkpoint](completion/results/checkpoint.json). Các trạng thái ACTIVE/scoped/remaining dưới đây là lịch sử milestone. Phase9 được kích hoạt theo điều kiện owner đã duyệt; releaseBLOCKED/native+mergeOFF, managed/native/OS/real-benchmark qualifications không mở.

Owner-approved roadmap allocation ngày 2026-12-02, ADR-017. Trạng thái: ACTIVE theo owner ngày2026-12-05/ADR019, sau Phase7 COMPLETE_LOCAL_VERIFIED. ReleaseBLOCKED; native/mergeOFF. Bắt đầu8.1A instruction-only skill catalog/profile/pin foundation; chưa persistence/execution/UI hoặc level formula.

## Phạm vi

| Mốc | Yêu cầu | Kết quả dự kiến |
|---|---|---|
| 8.1 / EXT-01 / US12 | Skill và level riêng | Skill profile/version theo role; catalog cho phép; run pin version; evaluation/training có bằng chứng; progress/level theo stable Agent ID |
| 8.2 / EXT-03 / US14 | Làm việc với một role/Agent | Chọn role rồi Agent phù hợp, workflow một role có context/checkpoint/audit/cancel/quota gates; handoff sang đội bằng thao tác rõ ràng |
| 8.3 / EXT-02 / US13 | Dashboard phòng làm việc | Nhân vật đại diện Agent ID, giao task đúng Agent, assignment lưu trước dispatch; trạng thái thật, hỗ trợ bàn phím/danh sách |
| 8.4 | Chốt integration và QA | Negative/E2E/restart/recovery, QA độc lập, checkpoint và owner review |

Ba role ban đầu Analyst/Developer/Tester có chức năng riêng; thêm Designer/role khác bằng cấu hình. Role, Agent, account và provider độc lập. Skill và level không tự cấp thêm quyền, bỏ QA, xoay account khi quota hoặc mở merge. Training đề xuất bằng bài tập/evaluation và playbook/memory được kiểm; chưa mặc định fine-tuning model.

Acceptance dự kiến và đề xuất chi tiết giữ tại [backlog mở rộng](../backlog/POST-PHASE-EXTENSIONS.md). Cần chốt công thức level/phiên bản bộ đánh giá, catalog/quyền tự chọn skill, phong cách hình ảnh, assignment/solo workflow contracts trước code tương ứng. Owner chưa chọn style hoặc thời lượng; không tự đặt lịch cam kết.

## Gate

Mở Phase 8 sau kết quả/gate Phase 7 và owner approval theo roadmap. Mỗi mốc có kế hoạch, bằng chứng, QA độc lập và checkpoint; chưa có runtime PASS cho Phase 8. Native/provider/credential/owner/release qualification giữ các gate riêng hiện hành. Việc đưa vào roadmap không cho phép cài CLI, dùng tài khoản thật, API billing, deploy hoặc merge.

## Baseline tài liệu lịch sử ngày2026-12-02

Lượt này chỉ lập kế hoạch theo chỉ dẫn owner. ADR-017 ghi thay đổi requirements documents có phép; checkpoint planning tại results/planning-checkpoint.json lưu baseline mới và hash trước/sau. Không sửa checkpoint Phase 6 hoặc evidence cũ, không dùng planning checkpoint để tuyên bố Phase 6/7/8 đã hoàn tất.

## Triển khai đầu tiên — 2026-12-05

8.1A có code/schema data tại agent-core./skills, không mới journal schema hoặc runtime dispatch. Xem foundation/PLAN.md, REPORT.md và checkpoint; pure foundation không phải toànEXT01/training/level. 8.1B tiếp theo sẽ thiết kế persistence/approval/run pinning và schema compatibility trước ghi dữ liệu.

## 8.1B — Persistence/admission đã chốt phạm vi headless

Theo yêu cầu owner, triển khai durable catalog/profile/run enrollment và exact skill pins trong journal, compile instructions trước input hash và kiểm admission trước provider. Kế hoạch/compatibility tại persistence/PLAN.md. Schema23 chỉ opt-in headless; default desktop và managed protocol1 giữ22. Không gọi hoàn tất skill/level/solo/office hoặc rollout managed23 chỉ từ mốc persistence này.

Qualification cuối: developer/independent834Node và148Electron PASS; independent378source/30dependency trees stable. Checkpoint8.1B tại persistence/results/checkpoint.json. Full Phase8 còn tiếp tục, không mở release/native/merge.

## 8.1C — Evaluation và level riêng Agent

Owner duyệt cơ chế policy cấu hình có phiên bản, chưa đặt ngưỡng mặc định. Benchmark synthetic exact-output có expected; attempt pin trước launch và host chấm output thực qua journal transaction, derived progress theo Agent/role/benchmark/policy. Không XP, không cộng lại cùng case hoặc tăng quyền. Schema24 chỉ explicit headless opt-in; managed compatibility gate giữ nguyên. Kế hoạch/evidence tại evaluation/. Bộ benchmark năng lực thực tế, level UI/training lifecycle và các mốc8.2–8.4 còn tiếp tục.

8.1C qualification: developer/independent850Node và148Electron PASS; independent382source/30dependencies stable. Scope8.1C_SCOPED_COMPLETE, whole Phase8IN_PROGRESS; checkpoint evaluation/results/checkpoint.json.

## 8.2A — Solo role/Agent backend và controlled handoff

Theo yêu cầu owner, explicit selection role+stable Agent, versioned approved purpose/permissions, workflow một work node và mandatory assignment checks ở plan/admission. Create và handoff nguyên tử; chỉ completed/cleanup/evidence-bound source được tạo một controlled team run chưa dispatch, retry không tạo trùng hoặc đổi context. Schema25 opt-in headless, managed25/UI rollout vẫn gate riêng; xem solo/PLAN.md, REPORT.md và QA-REPORT.md. Solo output-complete không là independent QA/merge approval. Full regression qualification ghi rõ môi trường kiểm soát và mọi FAIL gốc, không đổi timeout/assertions để qua gate.

8.2A chốt backend/headless trong controlled environment: developer/independent865Node/148Electron và riêng synthetic solo recovery PASS, source/deps stable. Hai full môi trường gốc FAIL còn chưa rõ nguyên nhân và được giữ thành risk trước enablement; không mở release/native/merge hoặc gọi wholePhase8 COMPLETE.

## 8.2B — UI chọn role/Agent và tạo task solo

Theo yêu cầu owner, dev-only UI nối approved catalog→explicit role/Agent→native review→atomic solo create và historical detail. Unknown ACK giữ request cũ để đối soát/reopen, current-root/role/config/rules guard trong transaction, không ambient publication grants. Không thêm schema26; managed22 không mở dev25. Developer/independent878Node và19mode/158Electron PASS, independent396source/30deps stable. Scope devcreate-only controlledenvironment SCOPED_COMPLETE; xem solo-ui/PLAN.md, REPORT.md, QA-REPORT.md và checkpoint. Không mở release/native/merge; office và operational UI còn tiếp tục.

## 8.3A — Pixel office dashboard và trạng thái đã ghi

Owner chọn pixel art phòng làm việc. Static CSS characters keyedAgentID, project-scoped assignment/execution data và globalregistry, room/list/keyboard, explicit exact-Agent solo create với native review. Không fakeidle/progress hoặc suy lease thành liveness; owner≠worker, state timestamps/provider-clock và local monotonic stale guard được kiểm. Developer/independent891Node và20mode/168Electron PASS,407source/30deps stable; SCOPED_COMPLETE controlledenvironment, xem office/PLAN.md, REPORT.md, QA-REPORT.md và checkpoint. No workerprobe/liveverified flag, no autolaunch, managed25 rollout hoặc wholePhase8 closure. Office operational/skill-level-history integration còn riêng; release BLOCKED/native+mergeOFF.
