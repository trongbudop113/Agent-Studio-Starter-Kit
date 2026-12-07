# Phase 6 / E07 — Audit tiêu chí đóng phase

Reviewer độc lập `/root/phase5_gate_review`, ngày 2026-12-04. Kết luận cuối: **E07 CLOSING PASS (approved native/merge-OFF scope)** sau independent final 784/784 và 148/148 actual Electron. Phần matrix tại audit ban đầu bên dưới được giữ để truy vết; các gap bắt buộc đã được đóng bằng bảng closing ngay sau đây. Owner đã yêu cầu hoàn tất Phase 6 rồi tiếp Phase 7; điều kiện vẫn là hoàn thiện phần bắt buộc và có QA/evidence, native/merge giữ OFF.

## Matrix closing cuối — 2026-12-04

Final source copy `results/qa-isolated-final`: 351 source files / 20 pinned dependency trees, source/dependencies unchanged; default 4/90 full 784/784 PASS 67.687s và 18 actual Electron modes 148/148 PASS. Build/C/typecheck PASS, fresh bundle/helper; không đổi production caps. Cả 8 screenshot closing cuối đã được QA độc lập xem.

| Hạng mục E07 | Evidence cuối | Kết luận |
| --- | --- | --- |
| Desktop boundary + mọi endpoint hiện có | 17 regression modes 133 checks + closing 15; fixed IPC/sandbox/CSP/sender/project/grant tests | COVERED |
| 10 destinations + Projects/Tasks surfaces | closing checks 1/3/5/15, existing project/task/worktree/criteria regressions | COVERED; reuse components, không yêu cầu project CRUD vượt FR04 |
| Dashboard actual status/read time | closing check 2 vàdashboard.png; bounded100/unknown/liveness disclaimer | COVERED |
| Workflow visual edit/validate/publish | closing checks 6/10–14; Designer node/edges, invalid→valid, cancel/publishv2, old run pin, new task/reopen; schema22 atomic receipt +own QA-PC01–04/07–09 | COVERED; default authorizer unavailable remains explicit |
| Recovery dialog | closing check 5/recovery.png +own QA-PC05; old/currentbinding, checkpoint unknown age/missingdata, validation anddisabledconfirmationreason | COVERED_SURFACE; real supervisor/native restore NOT qualified |
| Logs + Settings | closing checks 4/7–9; scoped redacted eventmetadata, actual policy/capabilities, no genericpermissionwriter | COVERED |
| VI/EN labels / status / keyboard / state UX | closing checks 1/7/8/15 +explicit English Off/sharedscope/archive assertions, english-labels.png/compact-settings.png; all old 133 regressions | COVERED; userdata/help prose not claimed universallytranslated |
| Agent/Role/Account/Rules/task/evidence/Git UI | previous independent milestone checkpoints +allcurrentregressions | COVERED_SCOPED under recorded/readonly/host-gated contracts |
| No implicit pin/context/provider/merge changes | own9negativecases, graphversionreplay/CAS/SQLrollback, currentgrant/sourcehash tests, settingsoff | COVERED |
| Wholephase closing QA/checkpoint | independent784/148 currentlabels, acceptance classification +finalreport/manifest | E07_CLOSING_PASS_WITH_INHERITED_GATES |

Đây là chốt **toàn E07 Development Studio** theo cấu hình owner đã duyệt, không phải tiếp tục một scoped milestone chưa đóng phase. Không có blocker E07 bắt buộc còn lại trong matrix. Native/realaccount/owner/OS/release gates bên dưới giữ riêng, không được đánh PASS hoặc tự bật khi sang Phase 7. Owner đã conditional authorize tiếp Phase 7 sau khi hoàn tất; activation chỉ sau checkpoint/hash verification cuối.

## Nguồn xác định phạm vi

- E07 Development Studio / Sprint 6: UI và Git review — backlog/EPICS.md, backlog/SPRINT-PLAN.md.
- docs/06-UI-UX-SPECIFICATION.md: sidebar/screens, status/last update, Agent/Account/Task/Recovery details, visual workflow editor, VI/EN labels via i18n, keyboard/focus/loading/error/empty/confirmation UX.
- docs/03-SRS.md FR03–09 và US10/US11: identity, registration, lifecycle/effective rules/workflow/audit; US11 yêu cầu edit workflow visually.
- ADR001/005/007/008 và ADR013–016: Electron/React/SQLite/XState, immutable pins, controlled approval, native/owner/OS/provider enablement tách riêng. ADR016 phê duyệt Phase 6 với native/merge OFF; không cho phép bật để vượt gate.
- docs/14 và docs/16 yêu cầu bằng chứng/tests; AC06 cho unsupported capabilities hiển thị disabled, AC08 không merge thiếu exact-commit owner approval, AC13 release blocked nếu mandatory tests chưa đạt. Không biến phase UI thành release qualification đầy đủ.
- ADR017/Phase 8 plan: skill/level, office dashboard và solo-role thuộc Phase 8, không thêm vào E07. Dashboard thông thường của docs06 vẫn thuộc E07; khác office/animation dashboard Phase 8.

Baseline implementation mới nhất: rule-lifecycle checkpoint `cd1212aecdd6d6be1392e0e50a9780a0f77f5a7bc8c0dbff4c6bc9b4efea34f0`, historical 771 tests/133 actual Electron checks. Audit hiện tại xác minh 30 requirement hashes, 413 artifacts và predecessor link; không chạy runtime lại. Parent đã bắt đầu closing implementation nên current source đang thay đổi; không gọi đó là frozen closing source hoặc dùng historical 771/133 làm closing PASS.

## Matrix E07 bắt buộc và trạng thái tại audit

| Tiêu chí gốc | Evidence đã có | Trạng thái / phần cần làm trước đóng E07 |
| --- | --- | --- |
| Electron/React desktop, renderer isolation, typed/fixed IPC, project scope | desktop/QA-REPORT.md và các actual Electron regressions; app có sandbox/context isolation/no Node, navigation/network denial | COVERED_SCOPED; closing regression phải bao endpoints/screens mới và stale/cross-sender paths |
| Projects/worktree registration | project-registration-ui và worktree-registration-ui checkpoints; current root/inode/list CAS, native picker/confirmation, persistent metadata | COVERED_SCOPED registration; thêm destination Projects rõ ràng bằng reuse current panel. Không tự yêu cầu project switch/rename/delete hoặc Git worktree creation |
| Agent/Role identity + CRUD + Agent detail | agent-role-ui/QA-REPORT.md: global UUID/revision/soft archive, scoped memory/checkpoint refs, redacted binding history, default authority unavailable | COVERED_SCOPED; giữ labels refs-only/global-vs-project. Native/identity authority không phải UI closing blocker |
| Accounts provider/auth/assigned Agent, reconnect/disconnect visible | accounts-ui/QA-REPORT.md: recorded metadata, missing verification time/liveness/quota explicit, disabled auth controls | COVERED_SCOPED với ADR native OFF; không gọi real auth integration PASS. Real official flow/credential qualification thuộc enablement gate |
| Rules version/effective preview/editor lifecycle | rules-ui và rule-lifecycle-ui reports: scoped history/detail, parent preview vs historical child pin, controlled lifecycle schema21 receipts | COVERED_SCOPED; context migration là feature riêng, không suy là bắt buộc phải mở mọi headless API trên UI |
| Task criteria/events/diff/test evidence/approval | task-creation631/62, tasks534/21, evidence645/69, Git diff598/46, review-control688/85; canonical task content/run/context pins, bounded source-qualified refs, exact analysis decisions | COVERED_SCOPED; destination Tasks rõ ràng bằng reuse list/detail/create. Không claim artifact/test contents verified hoặc merge owner proof |
| Dashboard với real status và last update | Current workflow list có trạng thái journal nhưng chưa có Dashboard destination/overview | REQUIRED_REMAINING. Derive dữ liệu thật, nêu bounded/truncated scope nếu chỉ đọc page; observedAt khác worker liveness/verification time; unknown rõ ràng |
| Workflows visual editor validates graph before publish | Headless WorkflowRepository/XState/graph validation/version pin có evidence Phase5; desktop hiện chỉ run list, chưa visual editor | REQUIRED_REMAINING. Node/edge/selectors/forms + graph view và validation; controlled version publication/default authority unavailable. Read-only graph hoặc JSON textarea đơn độc chưa chứng minh US11 visual editing |
| Recovery dialog: old/new binding, checkpoint age, missing data, validation và confirmation | review-control chỉ preview source/stage/hashes, chưa đủ dialog fields/confirmation UX; headless recovery đã có Phase3/5 evidence | REQUIRED_REMAINING surface. Hiển thị recorded source/current binding, checkpoint age biết/unknown và missing/validation state; exact confirmation path hoặc unavailable reason khi thiếu trusted host. Không bắt buộc bật real supervisor/rebind/auth/native để hoàn thành surface; không tạo worker-stop/restore proof từ nút confirm |
| Logs và Settings destinations | Current renderer chưa có; backend event/audit/settings metadata đã có | REQUIRED_REMAINING. Logs paginated/scoped/redacted metadata, không raw prompts/stderr/profile refs. Settings hiển thị config/capability thật, không generic privileged writer; baseline không yêu cầu editor mọi host setting |
| Sidebar destinations theo docs06 | Hiện Workflow/Task, Agents, Accounts, Rules, Roles; Projects/Task là panels trong Workflow | REQUIRED_REMAINING navigation. Có thể reuse components, không cần viết lại data flows hoặc chia package mới; destinations phải identifiable/accessible, không placeholder fake |
| VI/EN labels via i18n; keyboard/focus/empty/loading/error UX | Các mốc đã có keyboard/compact/state tests; chưa thấy locale/i18n module hoặc VI/EN selection | REQUIRED_REMAINING i18n labels/control/status coverage theo baseline, không phải translate user content/audit artifacts. Closing QA kiểm cả locale và accessibility, không chỉ có dropdown không đổi label |
| Git review/tooling | git-reader/packed/linked/diff/startup checkpoints: actual descriptor-bound repo objects, bounded text diff, explicit base/target/proposal/path, scope/current grant fences | COVERED_SCOPED read/review. Không yêu cầu positive merge, live HEAD/workingtree write hoặc universal availability proof để đóng E07; giữ unsupported formats/layouts/errors rõ ràng |
| Closing QA + evidence/owner transition | Hiện là các milestone scoped reports/checkpoints, chưa whole-phase matrix/E2E cuối | REQUIRED_REMAINING. Một frozen source toàn đợt, fresh full regression + actual desktop closure E2E + independent QA/hash checkpoint; latest owner instruction đã conditional authorize Phase 7 sau khi thực sự đạt |

## Những gate đã bị mở rộng quá nguồn E07

1. **Requirements/criteria version editor:** docs06 yêu cầu hiển thị acceptance criteria; docs09/10 yêu cầu authoritative requirements/pins. Không có câu E07 nào bắt buộc sửa requirements đã tạo ngay trên desktop. Immutable task creation/canonical memory binding đã được kiểm. Version/edit là follow-up product feature, không phải closing blocker chỉ vì chưa có. AC05 vẫn bắt buộc mismatch blocks; không xóa guard hoặc cho sửa ngầm.
2. **Actual artifact/test-content verifier:** docs06/US10 yêu cầu review code và test evidence, không định nghĩa một artifact-attestation engine mới hoặc bắt main đọc mọi producer ref. Hiện có code diff thực và source-qualified evidence refs/digests/decision-vs-execution facts, với verification limits rõ ràng. Không được tự báo test PASS từ producer assertions; nhưng thiếu generic contents verifier không tự động block E07. Các artifact/owner/release attestation còn mở phải được giữ ở gate thích hợp.
3. **Universal Git cold/load/root-cause proof:** không được yêu cầu bởi E07 và không thể được chứng minh bằng hữu hạn samples. Known first-timeout có scoped mitigation/test evidence; vẫn phải sửa nếu closing mandatory tests fail. Universal reliability/rootcause không là điều kiện vô hạn trước phase switch; load/release qualification thuộc Phase 7/E08, lịch sử FAIL không bị viết lại.
4. **Every native/headless API must be mutable in UI:** không có requirement này. AC06/ADR016 cho truthful unavailable khi thiếu native/trusted host. Surface bắt buộc phải có và không fake success, nhưng real auth/supervisor/positive merge không được force-enable chỉ để nút sáng.
5. **Project management beyond registration:** FR04 không mặc định yêu cầu project switching, rename/delete, arbitrary roots hoặc create Git worktree UI. Giữ limitations công khai, không thêm gate mới từ feature ý tưởng.

Đưa các mục này về follow-up/feature-enablement/release gates là sửa phân loại audit về đúng nguồn, không thay approved requirements hoặc xóa historical evidence. Nếu muốn bỏ một screen/editor/i18n requirement thực sự ở bảng trên thì mới là scope change cần owner quyết định.

## Gate kế thừa vẫn giữ riêng

- Native tokenizer/mapping/provider enforcement, real account/CLI policy + official auth/identity, credential/process/OS isolation: ADR009/011/013–016 và AC01/09/12. UI fixture không qualification thật; untrusted workload vẫn block khi isolation không bảo đảm.
- Real owner identity/exact-commit approval và positive merge: ADR007/AC08; merge OFF không phải FAIL của read/review UI, cũng không được đánh merge flow PASS.
- Portable native restore/rebind và supervisor/external effects: headless continuation/readback khác actual native checkpoint restore. Không reset/rotate account khi quota/auth; default unavailable đúng capability.
- Security matrix, live/untrusted qualification, backup/restore/release tests, packaging/signing/notarization/deploy: E08/Phase 7 hoặc trước enablement tương ứng; bắt đầu Phase 7 không đồng nghĩa đã qua release gates hoặc có quyền dùng credentials/deploy.

## Phần tối thiểu làm một đợt để chốt Phase 6

1. Hoàn tất shell/navigation + real Dashboard + scoped Logs + actual Settings/i18n, reuse Projects/Tasks/registry/rules panels hiện có.
2. Thêm visual workflow editor/published versions với graph validation và controlled publication/pinning; không đổi core resolver hoặc thực thi native.
3. Hoàn tất Recovery dialog metadata/validation/missing-data/confirmation availability; default unsupported host phải rõ, không cần giải quyết real OS/provider qualification trong đợt UI.
4. Một closing integration/actual desktop suite: đủ destinations và locale, create/register/task/Agent/Rule/Workflow paths, conflict/unknown/empty/error/stale/cross-scope, persistent reopen và historical pins; retain actual security boundary regression.
5. Freeze source, independent fresh full/actual QA, cập nhật matrix bằng evidence thật, chốt checkpoint toàn Phase 6. Nếu đạt thì thực hiện owner conditional transition sang Phase 7 với native/merge OFF và danh sách carry gates; không hỏi lại owner cho scope đã cho phép, không tự đánh PASS khi còn gap bắt buộc.

**Kết luận audit ban đầu (được closing matrix phía trên supersede):** khi bắt đầu đợt này Phase 6 chưa READY vì các surface/editor/i18n/closing-QA bắt buộc còn thiếu. Những gap đó đã được implementation và final QA đóng trong cùng đợt. Không cần hoàn thiện requirements editor, generic artifact verifier hoặc chứng minh universal cold-start trước khi đóng E07. Không có scope change hoặc permission mới được QA tự cấp trong tài liệu này.
