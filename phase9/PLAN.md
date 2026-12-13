# Phase 9 — Đội Agent: chọn skill, bàn giao và báo cáo có kiểm chứng

**Owner-approved local closure2026-12-13:** đã duyệt kết quả và đóng Phase9 local. [Closure](closing/REPORT.md). Các pending review/IN_PROGRESS bên dưới giữ lịch sử, không còn là trạng thái hiện tại. Release BLOCKED; native/merge OFF; không Phase10.

## Kết quả local cuối Phase9 — 2026-12-13

**LOCAL_QA_COMPLETE_PENDING_OWNER_REVIEW.** Developer và QA độc lập đạt 1.193 Node/143 tệp (603+590), gồm 2 ca importer mới và24ca QA import/Designer closing trong tổng; mỗi bên đạt27mode Electron/237checks (177legacy +8Import +10Source +11real-file Source +9Team +13Reports +9Resolution). 525input được đối chiếu qua hai qualification stages;30dependency trees/2derivedhelpers và backend/Node-test sources không đổi. OverallsourceUnchanged=false vì4UI-only amendments, cóbefore/after,49Node liên quan ở developer và40Node ở QA +6GUI/60checks kiểm lại trên currentUI; original fullNode/27GUI proof giữ nguyên. Concurrency4,90s/shard/180s tổng, GUI50s/mode giữ nguyên; không skip/cancel/TODO. Release BLOCKED; native provider execution/merge OFF. [Báo cáo chốt](completion/REPORT.md), [P9-01–22](completion/COVERAGE-MAP.md), [QA](completion/QA-REPORT.md), [checkpoint](completion/results/checkpoint.json). Công việc local đã hoàn tất; owner review kết quả trước đóng phase. Không Phase10. Owner chưa có Flutter project: realSDK/device/API/DB NOT_RUN, không fakePASS. Source-mode importer và configuredTeamhost scope tách rõ; real/managed/release gates giữ riêng.

## Cập nhật 9.9 ngày2026-12-12

Developer và QA độc lập đạt 1.167 Node/140 tệp (587+580), gồm 2 ca developer và 17 ca QA mới trong tổng; mỗi bên đạt 26 mode Electron/229 checks (177 legacy +10 Source +11 real-file Source +9 Team +13 Reports +9 Resolution). 514 qualified inputs/30 dependency trees không đổi; hai derived helper được ghi manifest/hash/size/mode và kiểm lại sau GUI. Release BLOCKED; native/merge OFF. [Report](source-gateway/REPORT.md), [QA](source-gateway/QA-REPORT.md), [checkpoint](source-gateway/results/checkpoint.json). Selected-file main gateway/configured host, generated disk fixtures; wholePhase9 IN_PROGRESS. Main picker/real-project/mobile-runtime và managed/release gates còn riêng.

## Cập nhật 9.8 ngày2026-12-12

Developer và QA độc lập lượt cuối đạt 1.148 Node/138 tệp (582+566), gồm 2 ca developer và 15 ca QA mới trong tổng; GUI mỗi bên đạt 25 mode/218 checks (177 legacy +10 Source +9 Team +13 Reports +9 Resolution). 506 qualified input và 30 dependency trees độc lập đối chiếu hash/size/mode/link, không đổi sau freeze cuối. Giữ log các lần lỗi và exact-input retry dưới cùng caps, không kết luận nguyên nhân timeout/clock discrepancy. Release BLOCKED; native/merge OFF. [Report](source-ui/REPORT.md), [QA](source-ui/QA-REPORT.md), [checkpoint](source-ui/results/checkpoint.json). UI/configured-host scope; wholePhase9 IN_PROGRESS, real sources/mobile runtime và managed/release gates còn riêng.

## Cập nhật 9.7 ngày2026-12-12

Owner bổ sung Flutter mobile QC/Dev, optionalBE/DB và nhiều source. Developer và QA độc lập đạt 1.131 Node/136 tệp (568+563), gồm 3 ca developer và 12 ca QA mới trong tổng; hồi quy GUI mỗi bên đạt 21 mode/177 checks. 493 input và 30 dependency trees đối chiếu hash/size/mode/link, không đổi sau freeze. Release BLOCKED; native/merge OFF. [Foundation report](mobile-sources/REPORT.md); bước tiếp theo importer UI/approved snapshots và source/device scope thật. Không đóng wholePhase9 hoặc mở release/native/merge.



## Cập nhật 9.6 ngày2026-12-12

Developer và QA độc lập đạt 1.116 Node/134 tệp (556+560), gồm 1 ca developer và 11 ca QA mới trong tổng; GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team + 9 schema30 resolution = 208 checks. QA bổ sung light consumer matrix và 40 trạng thái shell/navigation. Release BLOCKED; native/merge OFF. [UI sáng ấm và operator resolution](light-resolution/REPORT.md) SCOPED_COMPLETE local. WholePhase9 còn broader-flow/managed/runtime/real gates; không mở native/merge/release.



## Cập nhật 9.5 ngày2026-12-12

Developer và QA độc lập đạt 1.104 kiểm thử Node/132 tệp (565+539), gồm 3 ca developer và 17 ca QA mới; hồi quy GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team. Gate mới chỉ mở ở schema30 qua cấu hình main; default/managed chưa bật. Release BLOCKED; native/merge OFF. Mốc main/operator API SCOPED_COMPLETE; [report và phần còn lại](team-gates/REPORT.md). Không chốt wholePhase9 hoặc mở managed/release/native/merge.



Cập nhật2026-12-12: **9.4 UI/E2E local SCOPED_COMPLETE**. Developer và QA độc lập đều đạt 1.084 kiểm thử Node (130 tệp; 538+546), 177 kiểm tra GUI cũ, 13 kiểm tra báo cáo và 9 kiểm tra UI team. QA bổ sung 5 nhóm trạng thái đọc, 3 consumer Reports, 4 mục tiêu AgentProgress/40 PASS/8 source-N/A và pixel audit 40 PNG/56 tile. 484 input và 30 cây dependency được đối chiếu; staged amendment chỉ đổi một producer chờ GUI, không đổi runtime/Node tests. Release BLOCKED; native/merge OFF. [Report](team-ui/REPORT.md), [QA](team-ui/QA-REPORT.md), [checkpoint](team-ui/results/checkpoint.json), [P9-01–22](team-ui/COVERAGE-MAP.md). Không đóng wholePhase9 hoặc mở real/managed gates. Các mốc bên dưới giữ lịch sử.


Cập nhật2026-12-11: **9.3B SCOPED_COMPLETE read-only reports UI**. Developer và QA độc lập đều đạt 1.059 kiểm thử Node (128 tệp, hai nhóm 540 + 519), 177 kiểm tra GUI cũ và 13 kiểm tra GUI báo cáo. QA bổ sung ảnh thực tế của ba màn hình và hồi quy AgentProgress: 4 mục tiêu, 40 PASS/8 không áp dụng theo source, 40 PNG/56 ảnh tile khớp pixel. 468 tệp nguồn/cấu hình/công cụ và 30 cây dependency đã giữ nguyên hash/size/mode/link trong lượt kiểm chứng cuối. Báo cáo chỉ mở trên host cấu hình schema 29 rõ ràng; default22/dev25/managed chưa tự nâng. Release BLOCKED; native/merge OFF. [Report](report-ui/REPORT.md), [QA](report-ui/QA-REPORT.md), [checkpoint](report-ui/results/checkpoint.json). Current phase vẫn ACTIVE;9.4 integration/skillselector/handoffcontrols và P9-01–22 E2E còn tiếp. Các mốc bên dưới giữ lịch sử.


Cập nhật2026-12-10: **9.3A SCOPED_COMPLETE backend**. Developer/independent1042Node và21legacyGUI/177checks PASS; independent inheritedmaster regression4targets/40applicablePASS/8source-N/A và40PNG/56retainedtile pixel audit PASS. 453qualified source/config/driver files/30installed dependency trees đã đối chiếu hash; backend/Node tests không đổi, testproducer amendment được ghi riêng. Backend opt-in29 only; reportUI29/managed migration/control integration chưa mở. Release BLOCKED; native/merge OFF. [Report](reports/REPORT.md), [QA](reports/QA-REPORT.md), [checkpoint](reports/results/checkpoint.json). Whole9.3/Phase9 vẫn IN_PROGRESS;9.3B reportUI/project IPC và9.4integration/control/realqualification còn tiếp tục.

Cập nhật2026-12-09: **9.2D SCOPED_COMPLETE actual AgentProgress consumer QA**. Developer/independent1018Node và21legacy Electron modes/177checks PASS; actual AgentProgress consumer matrix4targets/40applicablePASS/8source-N/A, independent40PNG+56retainedtile pixel audit PASS. 448source/config/driver files/30installed dependency trees đã đối chiếu hash; runtime/tests không đổi. Scope Office/Registry master tại darkvi/en desktop/compact; không toàn17views/fullWCAG/provider/model/runtimeconsistency hoặc managed enablement. Release BLOCKED; native/merge OFF. [Report](consumer-qa/REPORT.md), [QA](consumer-qa/QA-REPORT.md), [checkpoint](consumer-qa/results/checkpoint.json). Current status tại STATUS.md; các trạng thái NOT_RUN phía dưới giữ lịch sử9.2C, không được sửa retroactively.

Cập nhật2026-12-09: **9.2C SCOPED_COMPLETE main-owned consistency verifier**. Developer/independent1004Node và21mode/177Electron legacy regression PASS;440frozen source/config/driver files và30installed dependency trees giữ nguyên. Scope main-owned static inventory/consistency verifier +schema28 handoff; không allstate app visual certification, runtime consistency enrollment, model comprehension hoặc managed/native enablement. Release BLOCKED; native/merge OFF. Actual repo import/mapping audit tách allstate visual matrix NOT_RUN; [report](consistency/REPORT.md), [QA](consistency/QA-REPORT.md), [checkpoint](consistency/results/checkpoint.json). Current trạng thái tại STATUS.md; các phần chưa triển khai bên dưới là lịch sử kế hoạch/milestone.

Cập nhật2026-12-09: **9.2B SCOPED_COMPLETE headless contract**. Developer/independent982Node và21mode/177Electron legacy regression PASS;431frozen files/30dependency trees giữ nguyên. Explicit headless schema28, host-attested artifact/criteria/readback contract; chưa model-session comprehension, master component consumer consistency, handoffUI28 hoặc managed28 enablement. Whole9.2/Phase9 IN_PROGRESS; releaseBLOCKED/native+mergeOFF. [Report](handoff/REPORT.md), [QA](handoff/QA-REPORT.md), [checkpoint](handoff/results/checkpoint.json). Các mô tả chưa triển khai bên dưới giữ thời điểm kế hoạch/historical milestones; current status tại STATUS.md.

Cập nhật2026-12-08: **9.2A SCOPED_COMPLETE headless routing** sau developer/independent958Node và177Electron legacy regression PASS; [report](routing/REPORT.md), [QA](routing/QA-REPORT.md), [checkpoint](routing/results/checkpoint.json). BA/main approve design-impact facts, core enforce required Designer/exact members/review/pins; chưa tự xác minh semantics hoặc content/readback9.2B. Whole9.2/Phase9 IN_PROGRESS; releaseBLOCKED/native+mergeOFF.

Cập nhật9.1: **SCOPED_COMPLETE headless**, developer/independent938Node và177Electron regression,5manual checks riêng PASS; xem [report](selection/REPORT.md), [independent QA](selection/QA-REPORT.md), [checkpoint](selection/results/checkpoint.json). WholePhase9 IN_PROGRESS;9.2–9.4 và Designer routing/consistency verifier/UI chưa nghiệm thu. Release BLOCKED/native+mergeOFF. Các trạng thái chưa bắt đầu bên dưới là lịch sử lập kế hoạch.

**Kích hoạt2026-12-07 theo ADR021:** Phase8 COMPLETE_LOCAL_VERIFIED sau independent acceptance PASS; xem [closing QA](../phase8/completion/QA-REPORT.md) và [trạng thái Phase9](STATUS.md). Phase9 ACTIVE,9.1 implementation chưa nghiệm thu. Nội dung PLANNED bên dưới giữ thời điểm phân bổ roadmap, không phải current status. ReleaseBLOCKED/native+mergeOFF.

Ngày: 2026-12-07 (Asia/Ho_Chi_Minh). Owner yêu cầu thêm phase tiếp theo với ba mục tiêu: ba Agent tự trang bị skill phù hợp role; bảo toàn mục tiêu khi chuyển giao; từng Agent báo cáo kết quả rõ ràng. ADR-020 ghi nhận phân bổ này.

Trạng thái: **PLANNED — chưa triển khai runtime**. Phase 8 vẫn IN_PROGRESS; kế hoạch này không đóng Phase 8 hoặc kích hoạt Phase 9. Triển khai sau gate tổng kết/QA và owner review Phase 8. Release BLOCKED, native và merge OFF; không cài skill/plugin, thử tài khoản thật hoặc thay gate phát hành trong lượt lập kế hoạch.

## Hiện trạng và khoảng thiếu

| Năng lực | Bằng chứng hiện có | Phần cần bổ sung |
|---|---|---|
| Skill | Phase 8 có catalog/profile/version, persistence, pin vào execution admission; evaluation theo policy có phiên bản | Chọn bộ skill theo task với lý do, bằng chứng so sánh, thiếu skill/rollback và UI giải thích |
| Chuyển giao | Phase 5 có typed handoff, journal/core, cleanup, CAS/idempotency/recovery; Phase 8 có solo→team có kiểm soát | Kiểm nội dung artifact, truy vết từng acceptance criterion, Agent nhận đọc lại và xác nhận trước khi làm |
| Báo cáo | Có refs changes/tests/blockers/next actions, evidence view và checkpoint | Báo cáo thống nhất theo từng Agent/step, kết luận theo tiêu chí và tổng hợp xuyên suốt tới owner |

Tham chiếu: [handoff hiện tại](../phase5/handoff/REPORT.md), [skill admission](../phase8/persistence/REPORT.md), [evaluation](../phase8/evaluation/REPORT.md), [solo](../phase8/solo/REPORT.md), [office](../phase8/office/REPORT.md). Các scoped PASS lịch sử không phải QA cho Phase 9. Ref/hash chưa tự chứng minh nội dung artifact hay chất lượng nghiệp vụ.

## Nguyên tắc và phạm vi

Owner mở rộng ngày2026-12-07/ADR022: thêm **Designer tham gia theo nhu cầu**, đọc project/system design và BA requirements, dùng master components và consistency contracts xuyên màn hình/app. Chi tiết [Designer](DESIGNER.md), acceptance **P9-13–22** bổ sung P9-01–12. Phase9 có ba role chính và một role Designer tùy task; chưa tạo Agent instance/runtime mới trong lượt cập nhật này.

Ba vai trò khởi đầu: Analyst → Developer → Tester/QA. Mỗi bước gắn stable Agent ID cụ thể; role/provider/account độc lập. Engine vẫn dùng role IDs và workflow có phiên bản, cho phép thêm Designer hoặc nhiều Agent cùng role bằng cấu hình. Không hardcode đúng ba Agent vào core.

“Skill tốt nhất” là bộ skill phù hợp nhất trong catalog được phép, theo task/stack/quyền/ngân sách context và bằng chứng đánh giá đã có; không tuyên bố tối ưu toàn cục. Không có dữ liệu thì ghi chưa được đánh giá. Agent được đề xuất/chọn trong quyền đã duyệt, không tự tải/chạy skill bên ngoài hoặc tự nâng quyền. Training/evaluation không mặc định fine-tuning; policy level vẫn không có ngưỡng mặc định.

Không thể bảo đảm tuyệt đối mô hình luôn hiểu đúng hoặc sản phẩm luôn đúng. Mục tiêu được bảo vệ bằng requirements/decision pins, kiểm tra nội dung, readback có cấu trúc, kiểm thử độc lập và gate dừng khi chưa đủ bằng chứng. Lời tự nhận hoàn tất của Agent không thay xác minh của host/QA/owner.

## 9.1 — Tự trang bị skill theo role và task

1. Host lấy task/requirements version, role/Agent, stack, permission ceiling, catalog/profile được duyệt và ngân sách context. Agent đề xuất bộ skill kèm lý do; host kiểm mọi skill trước admission.
2. Hồ sơ lựa chọn lưu catalog/profile/policy version, skill ID/version/hash, Agent/role/task, evidence đánh giá, lý do chọn/không chọn và phần thiếu. Evidence ít, cũ hoặc khác benchmark phải được ghi rõ, không so sánh điểm không tương thích.
3. Có skill bắt buộc theo role/task. Thiếu, bị thu hồi, xung đột rules, vượt context hoặc capability không hỗ trợ thì chặn và báo blocker. Không âm thầm bỏ skill bắt buộc hoặc lấy skill ngoài catalog.
4. Pin chính xác bộ skill vào run/input admission như Phase 8. Thay catalog, đổi account/provider hoặc cập nhật skill không sửa pin của run đang chạy. Version mới/rollback áp dụng cho run mới qua quyền duyệt hiện hành.
5. Đo trước/sau trên benchmark phù hợp và ghi regression. Learning tạo đề xuất playbook/skill version có review, không tự sửa approved requirements hoặc làm tăng level bằng số lần chạy.

| Role | Bộ năng lực cần hỗ trợ | Đầu ra dùng đánh giá |
|---|---|---|
| Analyst | Phân tích nghiệp vụ, mâu thuẫn, phân rã task, acceptance criteria | Yêu cầu và tiêu chí đo được, câu hỏi/blocker, traceability |
| Developer | Kiến trúc/stack, triển khai, debugging, kiểm thử liên quan | Artifact/diff cụ thể, test evidence và ánh xạ tới tiêu chí |
| Tester/QA | Test design, regression, negative/security, kiểm tra bàn giao | Kiểm chứng độc lập, bug tái hiện được, verdict có evidence |
| Designer (on demand) | Project/system analysis, UX, design systems, component architecture, responsive/accessibility và design QA | Screen/flow spec, master mapping, consistency/impact matrix và verified design handoff |

## 9.2 — Chuyển giao hai chiều, giữ mục tiêu xuyên suốt

Luồng chuẩn: **Analyst → review yêu cầu → Developer → Tester/QA → owner review**. QA trả lỗi về Developer; mâu thuẫn yêu cầu trả Analyst/owner. Sau ba lần sửa thất bại theo workflow hiện hành thì pause cho owner; không reset bộ đếm bằng cách tạo run/Agent mới. Không tự merge.

Task cần thiết kế dùng **BA → review yêu cầu → Designer → design review → Developer → QA → owner review**. Routing ghi join/skip reason theo policy, pin exact Agent/workflow/context; thiếu Designer/context khi bắt buộc thì BLOCKED. Master component/consumer impact và consistency matrix đi cùng handoff/receipts như [contract Designer](DESIGNER.md); không sửa graph của active run tùy ý.

Handoff gồm các bước logic sau; thiết kế schema/state sẽ được review trước code, không thay state machine hiện tại ngay trong kế hoạch:

1. **Chuẩn bị:** Agent gửi kết quả; host xác nhận execution terminal, cleanup, không có pending/unknown side effect; lưu report và manifest bất biến. Terminal output không tự chuyển người tiếp theo.
2. **Kiểm tra bằng chứng:** manifest gắn project/task/run/step/source Agent, Agent nhận, workflow/context/requirements/approved decisions/rules/skills versions, commit/artifact content hashes, tests, blockers, pending actions và next action. Host materialize artifact qua reader được phép, kiểm scope/hash/type/size; thiếu, sửa đổi, sai project hoặc không thể đọc thì BLOCKED. Không lấy path tùy ý do Agent cung cấp làm quyền đọc.
3. **Kiểm tra tiêu chí:** bảng criterion ID → yêu cầu gốc → artifact → test/evidence → trạng thái. Phân biệt Agent tự báo với host/QA đã xác minh. Những tiêu chí chưa đến bước kiểm thử được đánh dấu pending đúng workflow; tiêu chí bắt buộc cho gate hiện tại chưa đạt thì không đi tiếp.
4. **Agent nhận đọc lại:** nhận đúng gói đã pin và trả readback có cấu trúc: mục tiêu, ràng buộc, việc đã xong/chưa xong, tiêu chí còn lại và bước tiếp theo. Host đối chiếu trường bắt buộc với nguồn chuẩn; readback ngữ nghĩa còn cần kiểm thử/review, không gọi so khớp hash là bằng chứng hiểu đầy đủ.
5. **Chấp nhận hoặc trả lại:** host lưu acceptance/rejection receipt gắn exact handoff hash, source/target identity, revision và policy. Chỉ acceptance hợp lệ mới cho admission bước làm việc tiếp theo. Đọc lại không được cấp quyền sửa business code; Agent nhận không tự đổi mục tiêu. Rejection ghi mismatch/blocker và tuyến trả lại, không coi là completed.
6. **Bền vững:** persist offer/receipt/cursor bằng transaction/CAS/idempotency; restart tiếp tục đúng gate. Mất ACK/duplicate event không tạo worker/báo cáo/chuyển trạng thái trùng. Crash giữa kiểm tra và acceptance phải xác minh lại authority, không tự replay effect.

Quota/auth/cancel/error/stale worker phải pause/fence theo core hiện hành. Không tự xoay account hoặc đổi Agent để né giới hạn. Readback mismatch không tự resume. UI báo rõ ai gửi, ai nhận, đang chờ kiểm gì, vì sao blocked và ai cần xử lý.

## 9.3 — Báo cáo riêng mỗi Agent và tổng hợp cho owner

Báo cáo có bản dữ liệu có cấu trúc và bản dễ đọc trong task/Agent/office detail; dùng chung một nguồn durable. Từng lần thực hiện có ID/version riêng, không overwrite báo cáo thất bại bằng lần PASS. Phân biệt Agent tạo báo cáo với host hoặc QA xác minh nó.

Trường bắt buộc:

- Project/task/run/step/execution, Agent ID và role snapshot; người nhận, thời điểm, phiên bản yêu cầu/workflow/context/skill đã pin.
- Mục tiêu và phạm vi nhận; kết quả đã làm, chưa làm, quyết định và giả định cần owner xác nhận.
- Bảng acceptance criteria với trạng thái PASS/FAIL/BLOCKED/NOT_RUN/NOT_APPLICABLE; mỗi kết luận có producer/verifier, nguồn evidence và lý do. NOT_APPLICABLE cần lý do được policy/gate chấp nhận; không dùng để bỏ tiêu chí bắt buộc.
- Artifact/commit/diff hash và refs được phép; commands kiểm thử, environment, expected/actual, exit code, thời gian và evidence. NOT_RUN/BLOCKED không được hiển thị PASS.
- Lỗi/rủi ro/blockers/pending side effects và hành động tiếp theo; trạng thái handoff/receipt/checkpoint, không ghi token, dữ liệu đăng nhập hoặc hidden chain of thought.

| Agent | Báo cáo cụ thể | Điều kiện bàn giao |
|---|---|---|
| Analyst | Requirements, user stories, tiêu chí định danh, quyết định/câu hỏi và kế hoạch kiểm chứng | Yêu cầu được review theo workflow, không còn mâu thuẫn bắt buộc chưa giải quyết |
| Developer | Thay đổi theo từng tiêu chí, artifact/diff, build/unit/integration evidence, giới hạn còn lại | Artifact có thể kiểm, bằng chứng bắt buộc đủ; chưa tự nhận independent QA PASS |
| Tester/QA | Ma trận kiểm chứng độc lập, regression/negative, bug có bước tái hiện, verdict | Test bắt buộc đạt và evidence hợp lệ mới đề xuất owner review; không tự sửa business code để tạo PASS |
| Designer (on demand) | Nguồn project/system design/BA, screen/flow spec, reusable master/token mapping, consumer impact/consistency matrix, review và blockers | Approved design baseline, đầy đủ states/criteria và handoff được kiểm; chưa được suy thành implementation/QA/merge approval |

Báo cáo tổng hợp do host dựng từ các report/receipt đã lưu: mục tiêu ban đầu, mức phủ từng tiêu chí, Agent chịu trách nhiệm, kết quả thực, điểm chưa xác minh, blockers và hành động cần owner. Không lấy câu “done” cuối cùng thay toàn bộ lịch sử. Xuất báo cáo phải lọc quyền/phạm vi và nội dung nhạy cảm; dữ liệu quá lớn có phân trang/limited flags.

## 9.4 — Integration, QA độc lập và chốt phase

| ID | Tiêu chí nghiệm thu / kiểm thử bắt buộc |
|---|---|
| P9-01 | Ba role chọn skill khác nhau phù hợp task; skill ngoài catalog/sai role/thiếu bắt buộc bị chặn trước provider admission |
| P9-02 | Selection có lý do và provenance; evidence ít/khác benchmark không bị trình bày thành “tốt nhất”; regression/rollback và run pin qua restart đúng |
| P9-03 | Handoff đúng source/target Agent, requirements/decisions/skills/context; khác project, sai hash/thiếu nội dung hoặc authority stale bị chặn |
| P9-04 | Mất tiêu chí, đọc lại sai, blocker bắt buộc và artifact bị sửa không được admission; lần trả lại đúng tuyến, có audit |
| P9-05 | Full Analyst→Developer→QA→owner-review trên fake provider; có QA fail→fix→retest và ba lần thất bại thì owner pause |
| P9-06 | Crash/reopen, duplicate submit, ACK mất, cạnh tranh CAS, crash giữa offer/acceptance không double launch/advance/replay effect |
| P9-07 | Quota/auth/cancel/cleanup unknown pause đúng; không đổi account/Agent, không tuyên bố worker đã dừng khi chưa xác minh |
| P9-08 | Mỗi Agent có report đúng role/step; không giả test PASS; report lịch sử và exact evidence giữ nguyên sau retry/restart |
| P9-09 | Tổng hợp owner truy ngược được từng tiêu chí qua ba report; output-complete, verified QA và owner approval hiển thị riêng |
| P9-10 | UI thật nối backend: chọn skill, xem lý do, offer/accept/reject và report; kiểm keyboard/loading/error/stale/late response/permission |
| P9-11 | Injection trong skill/artifact/report không thành authority; reader/IPC chặn traversal/symlink/cross-project và secret exposure trong phạm vi đã định nghĩa |
| P9-12 | Regression schema cũ/opt-in mới, migration/backup/update/rollback và managed rollout đúng phạm vi được duyệt; unsupported visibly disabled |

Mỗi mốc 9.1/9.2/9.3 có plan, implementation findings, lệnh/kết quả kiểm thử, QA độc lập và checkpoint. 9.4 chạy E2E và adversarial QA trên source đóng băng; giữ cả FAIL và fix evidence. Báo cáo chốt ánh xạ P9-01–12 tới test/evidence và ghi mọi BLOCKED; không dùng fake-provider PASS để chứng nhận provider/OS/supervisor thật. Owner review kết quả trước đóng phase; release/native/merge tiếp tục các gate riêng.

Phạm vi Designer bổ sung [P9-13–22](DESIGNER.md): optional routing/required-design block, project/system/design context, approved skills, master propagation và complete consumer impact, consistency khi thêm feature/app, migration/rollback, four-role E2E/solo/recovery/report/UI. QA closing phải bao phủ **P9-01–22**, gồm task không cần Designer để chứng minh không ép chạy cả bốn role. Chưa có runtime evidence cho extension này.

## Phụ thuộc, rủi ro và bước triển khai

- Phase 8 chưa đóng toàn phase; office hiện chỉ tạo assignment metadata, chưa UI execute/recovery/handoff hoặc measured level history. Không chuyển các gate còn thiếu thành PASS bằng cách thêm Phase 9.
- Default/managed schema22 và opt-in25 hiện khác nhau; cần thiết kế tương thích/schema migration trước persistence mới. Chưa tự chọn số schema hoặc mở managed rollout.
- Nội dung artifact có thể lớn, độc hại hoặc ngoài workspace; cần bounded reader/store và permissions ngoài model. Kiểm hash không chứng nhận chất lượng ngữ nghĩa; QA/test phù hợp và owner acceptance vẫn cần thiết.
- Chưa có benchmark năng lực thực tế hoặc ngưỡng level mặc định được duyệt. Không tự đặt công thức xếp hạng/level hoặc tải skill từ mạng. Rule/permission/authority thay đổi cần admission lại theo hợp đồng hiện hành.
- Chưa có thời lượng cam kết. Thứ tự sau Phase 8: contracts + acceptance → skill selection → evidence/readback handoff → reports/UI → E2E/independent QA/owner review. Cài đặt, auth thật, phát hành hoặc thay requirements đã duyệt ngoài yêu cầu này cần authorization tương ứng.
