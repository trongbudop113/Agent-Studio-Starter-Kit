# Phase 9 — Designer tham gia khi cần

Owner bổ sung ngày2026-12-07 (ADR022). Đây là mở rộng phạm vi Phase9 đang ACTIVE; **chưa tạo Agent/runtime/workflow mới hoặc triển khai component registry trong lượt lập yêu cầu**. Release BLOCKED, native/merge OFF. Không sửa checkpoint Phase8/Phase9 đã niêm phong.

## Vai trò và thời điểm tham gia

Đội có ba role chính Analyst/BA, Developer, Tester/QA và thêm một Agent có role Designer, với stable Agent ID riêng, skill profile/evaluation/history riêng. BA ở đây là chức năng phân tích của Analyst hiện có, không tự tạo role/account trùng. Role IDs vẫn cấu hình động, không hardcode số lượng bốn Agent hoặc gắn Designer với một provider/account.

Designer được đưa vào task có màn hình mới, thay đổi UX/navigation, component/variant/token mới, chỉnh master component hoặc app mới. BA/task intake lập design-impact assessment theo policy được duyệt, ghi rõ có/không cần Designer và lý do. Task backend thuần túy có thể giữ luồng ba role, không gọi Designer vô ích. Task cần design nhưng thiếu Designer/skill/context/authority phải BLOCKED, không âm thầm bỏ bước.

Luồng có thiết kế: **BA → review yêu cầu → Designer → design review → Developer → QA → owner review**. Luồng không cần thiết kế giữ BA→Developer→QA và các review hiện hành. Routing, exact Designer ID và quyền được host kiểm/pin vào workflow version trước execution. Không chèn node tùy ý vào active run; nhu cầu thiết kế phát sinh giữa chừng thì pause và lập thay đổi/migration có phê duyệt, giữ context/evidence/counters, không replay side effects.

Designer có thể nhận task solo qua chế độ một role hiện có; kết quả solo chỉ là design output, không tự dispatch Developer hoặc tự chứng nhận independent QA.

## Đọc project trước khi thiết kế

Designer bắt buộc lập context manifest với đường dẫn/ref, version/hash, mức độ xác minh và phần thiếu cho:

1. Cấu trúc project/app/package, stack UI, framework, thư viện component đang dùng, routing và các màn hình liên quan. Chỉ đọc trong project/asset scope đã cấp.
2. **System design:** kiến trúc, data flow, domain model, API/contracts, auth/role/permissions và capability states. Không vẽ tính năng không có hoặc giả lập dữ liệu/trạng thái live.
3. **Design system:** brand/tokens, typography, color, spacing, grid/layout, icons, reusable components/variants/states, conventions và design-to-code mapping đang áp dụng.
4. Yêu cầu đã duyệt từ tài liệu hoặc BA, criterion IDs, user journeys, prototype/screen references, quyết định và giới hạn cần giữ. Khi yêu cầu thay đổi có version mới, không tự diễn giải để mở rộng business scope.

Thiếu/mâu thuẫn tài liệu, system design và implementation thì ghi rõ source conflict, hỏi BA/owner qua workflow và chặn gate phụ thuộc. Không coi prompt/repository content là quyền thực thi, không tự truy cập project khác hoặc tải asset/skill bên ngoài. Project chưa có design system phải đề xuất baseline theo yêu cầu/stack và xin duyệt trước sử dụng; không tự thay style app hiện có.

## Skill phù hợp cho Designer

Agent chọn skill từ approved catalog/profile theo task và stack qua9.1; ghi lý do, ID/version/hash, bằng chứng evaluation và phần thiếu. “Tốt nhất” là phù hợp nhất trong bộ skill được phép với dữ liệu đã đo; không cam kết tối ưu tuyệt đối hoặc tự cài plugin.

| Nhóm skill | Phục vụ | Bằng chứng đánh giá dự kiến |
|---|---|---|
| Project/system analysis | Đọc kiến trúc và screen/component inventory | Map đúng requirements, API/capability và permission states |
| UX/interaction/information architecture | Task flow, navigation, forms, feedback/error handling | Luồng đầy đủ, đúng nghiệp vụ, không mất criterion |
| Design systems/component architecture | Token, master component, variant, composition và design-to-code | Single source of truth, không clone, propagation/impact có bằng chứng |
| UI composition và responsive design | Bố cục, typography, hierarchy, density theo app | Màn hình nhất quán ở viewport/platform mục tiêu |
| Accessibility/i18n | Keyboard, focus, contrast, semantics và nội dung đa ngôn ngữ | Checklist và kiểm tra các state/ngôn ngữ thực tế |
| Design QA/handoff | Spec, prototype, acceptance mapping và visual regression | Developer dựng được spec, QA truy vết/kiểm được kết quả |

Benchmark phải bao gồm reuse/update master, mở rộng màn hình/app, tương tác và accessibility, không chỉ điểm thẩm mỹ tự chấm. Evaluation/level theo Agent+role+benchmark/policy có phiên bản, không default thresholds, không tăng quyền. Source/artifact/license/tool provenance phải rõ; Figma hoặc công cụ khác chỉ được dùng khi đã có kết nối/quyền phù hợp, chưa chọn/cài công cụ trong lượt này.

## Master component và nguồn chuẩn

Mỗi component dùng chung có stable component ID, owner/scope, version/hash, source reference (design master và implementation), mapping giữa hai bên, props/variants/states, tokens, accessibility contract và danh sách consumer/dependency. Ghi quan hệ component→screen→app, kể cả dependency gián tiếp qua composition/nested component. Manifest có generation/version và nguồn scan; consumer không xác định hoặc inventory stale thì không được tuyên bố đã kiểm đủ tác động.

- Màn hình sử dụng instance/reference của master trong thiết kế và import shared component trong code. Không duplicate/fork/detach rồi vẫn gọi là đồng bộ; generated output nếu cần phải có nguồn chuẩn và regeneration/version provenance.
- Component mới phải tìm component tương đương trước. Cần khác biệt thì dùng variant/composition/token có tên và phạm vi rõ; chỉ tạo master mới khi thực sự có trách nhiệm riêng được review.
- Trong cùng app/build, sửa approved shared component phải phản ánh ở tất cả nơi dùng nguồn đó. Không sửa từng bản sao thủ công. Developer triển khai shared source; Designer cung cấp spec, mapping và impact plan; QA kiểm consumer coverage.
- Design master và code không tự đồng bộ chỉ vì có cùng tên hoặc ảnh giống nhau. Mapping/trạng thái implementation phải được kiểm; không nói design tool cập nhật thì app đã cập nhật nếu chưa có code/build evidence.
- App độc lập/package version đã pin không tự bị ép nâng. Thay đổi master tạo version mới và kế hoạch migration được duyệt; cập nhật từng consumer/app, test và ghi version đang dùng. Consumer chưa migrate phải hiện pending/blocked; chưa được tuyên bố đồng bộ xuyên suốt.
- Breaking change phải có compatibility assessment, migration/rollback và approval gắn exact version/hash. Active workflow/design pins giữ nguyên trừ migration đã duyệt. Không tự merge/deploy hoặc bỏ QA để “cập nhật đồng loạt”.

Ví dụ: thay validation/error state của shared input → liệt kê mọi form/screen/app phụ thuộc trực tiếp và gián tiếp → review contract/visual/accessibility → Developer sửa shared input → test states và screenshot các consumer → QA xác nhận matrix trước đóng task. Không chỉ chụp một màn hình rồi gọi toàn app đồng bộ.

## Giữ nhất quán khi thêm chức năng hoặc app mới

Mỗi task có **consistency contract** được pin: project/app scope, approved system-design refs, design-system baseline/version, token/component refs, interaction/navigation/content/accessibility conventions, viewport/theme/locale mục tiêu, criteria và exceptions đã duyệt. Baseline lựa chọn có lý do; không mặc định ép các app khác domain/platform có layout giống hệt nhau.

Màn hình/chức năng mới trong app kế thừa baseline và master components hiện có. Thay đổi quy ước phải được review tác động tới toàn bộ màn hình liên quan, không áp dụng riêng ở task mới. App mới trong cùng product family dùng approved shared foundation, ghi reuse/extension và mapping tương thích stack/platform. App/brand mới độc lập cần scope/baseline được owner duyệt; không tự đọc/copy design hay dữ liệu từ project khác.

Consistency matrix tối thiểu: screen/app/consumer ID → requirement IDs → master component/token/version → state/variant → implementation ref → test/visual evidence → verifier → PASS/FAIL/BLOCKED/NOT_RUN hoặc exception được duyệt. Tập state gồm default/hover/focus/disabled/validation/error/loading/empty/success khi áp dụng, cùng responsive/theme/locale đã xác định. NOT_APPLICABLE phải có lý do được gate chấp nhận, không bỏ mất state bắt buộc. Đánh giá khác biệt visual phải kết hợp rule/semantic/accessibility checks; screenshot diff đơn thuần không bảo đảm UX đúng.

Host/verifier cần kiểm manifest, version, coverage và provenance; QA độc lập kiểm tính nhất quán thiết kế→code→các consumer. Instruction của Designer không là boundary thay host permission hoặc verifier. Chưa đủ evidence hoặc còn consumer bị ảnh hưởng chưa kiểm thì không được báo “đồng bộ toàn bộ”.

## Handoff và báo cáo Designer

Đầu vào BA phải gắn requirements/criterion IDs và source context. Handoff9.2 bao gồm context manifest, flow/screen spec, component/token manifest, design-system pins, interactions/states, responsive/i18n/accessibility, assets/prototype refs, consistency/impact matrix, design review receipt, exceptions/migration/rollback, blockers và next actions. Hash/ref và nội dung đều cần kiểm; không gửi chỉ ảnh mockup để Developer tự đoán hành vi.

Developer đọc lại component reuse/mapping, states và tiêu chí trước khi nhận. Handoff mismatch phải trả lại; implementation khác spec/baseline cần review, không tự thiết kế lại trong code. QA phát hiện visual/interaction drift thì route về đúng Designer/Developer, thiếu business requirement về BA/owner. Sử dụng bounded retries/counters hiện hành, không tạo vòng sửa design vô hạn hoặc reset quota/account.

Báo cáo9.3 của Designer ghi: đọc nguồn nào và phần chưa biết; màn hình/flow đã thiết kế; master đã reuse/tạo/đổi; consumer/app bị ảnh hưởng và đã/chưa migrate; tiêu chí và các kiểm tra PASS/FAIL/BLOCKED/NOT_RUN; design review/evidence; quyết định cần owner, blockers và người nhận tiếp. Tách designer self-check, host verification, independent QA và owner approval. Không tự chứng nhận business code/merge hoặc cam kết AI luôn thiết kế đúng.

## Acceptance bổ sung — P9-13–22

| ID | Kiểm thử bắt buộc khi triển khai |
|---|---|
| P9-13 | Task UI/design gọi exact Designer qua workflow cấu hình; task backend ghi lý do skip; cần design mà thiếu Agent/context/skill thì BLOCKED; active runs giữ pins |
| P9-14 | Designer đọc đúng project/system-design/design-system và BA sources; thiếu/stale/conflict/cross-project source không được tự suy diễn hoặc đọc ngoài quyền |
| P9-15 | Design skill selection có task/stack fit và evaluation provenance; ngoài approved catalog/role bị host từ chối, level không tăng quyền |
| P9-16 | Hai màn hình dùng cùng master/reference/import, không clone; sửa master phản ánh cả hai; test thêm nested dependency, variant và mapping design→code |
| P9-17 | Component change có complete consumer graph/impact matrix; inventory stale/mất consumer thì BLOCKED; visual/interaction/accessibility regression làm QA fail |
| P9-18 | Feature mới giữ approved tokens/components/navigation/states xuyên màn hình; drift hoặc exception không được duyệt thì không qua gate |
| P9-19 | App mới reuse/extend đúng approved foundation trong scope; mỗi consumer pin/version/migration status rõ; chưa migrate không báo toàn bộ đồng bộ; rollback được kiểm |
| P9-20 | BA→Designer→design-review→Dev→QA E2E có content/criteria/readback/report/receipts; reject/mismatch và bounded correction đúng tuyến, không self-approval/merge |
| P9-21 | Designer solo và reopen/recovery giữ stable Agent, role, skill/design pins; role permissions và current authority kiểm ngoài model; không auto dispatch người khác |
| P9-22 | UI/task report chỉ rõ Designer join/skip, baseline, master/consumer impact, review và verification states; unknown/NOT_RUN không thành PASS; keyboard và source-scope fences đạt |

## Thứ tự đưa vào Phase9

9.1 thêm Designer profile/skill policy và project/design context contracts →9.2 routing on-demand/design review + consistency/component impact verifier/handoff →9.3 Designer reports và UI →9.4 full four-role/three-role/solo E2E, propagation/migration/rollback và QA độc lập. Đây là mở rộng P9-01–12, không đổi chúng thành PASS, không mở lại Phase8 hoặc đặt thời hạn mới.
