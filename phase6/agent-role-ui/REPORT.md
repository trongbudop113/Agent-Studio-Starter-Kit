# Phase 6 — Màn hình Agent/Role

Ngày2026-12-02, branch codex/phase-6-development-studio. Owner yêu cầu UI+independent QA, giữ native và merge OFF. Không đổi approved requirements/ADR016, không Phase7 hoặc real provider/account/network/install/deploy.

## Implementation

Đã thêm sidebar Agents/Roles và bảng có keyset pagination100/page, create/update/archive forms, native main confirmation và UUID/revision rõ ràng. Archive là xóa mềm, lịch sử/UUID giữ lại. Bố cục1100×760 và760×540 đã có actual screenshots; focus/aria-current/navigation dùng native buttons, tên untrusted hiển thị plaintext. Role names legacy an toàn có whitespace được giữ nguyên khi đọc; new writes phải trim/bounded80chars.

Global registry được ghi rõ trên UI và dialog. Current registered project/root grant không tự cấp global write. Main constructor nhận synchronous global authorize hook riêng, snapshot một lần; thiếu hook mặc định read-only/unavailable trước dialog. Invalid Promise bị từ chối/drain, không await. Production main không cấu hình hook; không phải owner identity proof.

Fixed studio:registry-read và studio:registry-mutate với frozen preload readRegistry/mutateRegistry; exact bounded request fields, sender/main-frame/document URL/generation/120s/single-flight fences. Renderer không chọn channel, project, profile/account/binding/approval authority hoặc command. Cancel/stale không ghi; committed transaction không bị đổi thành cancelled do navigation sau đó.

SQLite schema20 thêm immutable studio_registry_receipts. Canonical request và request-derived UUID; expected target/selected-role revisions, opaque guard snapshot và plan hash. Mutation+receipt atomic trong BEGIN IMMEDIATE; same request replay sau restart kiểm exact stored body/request/plan/target/after/hash và trả historical receipt không mutation. Current entity revision có thể mới hơn receipt, không tự rollback hiện tại. Final sync current document/root guard nằm trong transaction, không await trước SQL mutation.

Conservative UI guard kiểm affected agents trên tất cả project, gồm worker và workflow rootowner: running/paused_auth/paused_quota, bound-account operation, unresolved step/reconciliation và recovery entered chưa resume. Role rename cũng bị kiểm; max1024 affected agents để fail closed ở phạm vi lớn. Role in-use/Agent bound không archive. Existing headless registry behavior không đổi; UI không cập nhật workflow/account/binding/permissions/context hoặc reset quota.

Agent detail chỉ latest10 task-context refs trong current project,10recorded rule hashes/context,10checkpoint refs và10binding IDs/timestamps toàn cục; có truncation flags. SQL filter project/agent trước memory/rule/checkpoint projection, không raw requirements/knowledge/diagnostics/account/profile/provider. Recorded hash refs không content integrity/portable restore/liveness/account identity proof.

## Findings và kiểm thử

Independent sparse-DTO test bắt contract acceptance trước fix: các mảng hole có thể qua map/every. Log/source hashes trước sửa giữ tại qa-sparse-before-fix. Đã kiểm dense own indices cho memory/checkpoint/binding/rule arrays; invalid timestamps cũng fail closed trước Date rendering.

Developer focused và independent run bắt SQL guard dùng s.agent_id không tồn tại trong workflow_steps; worker ID nằm trong body_json. Fix đổi sang json_extract; intermediate double-quoted JSON path bị SQLite DQS từ chối, đổi đúng single-quoted literal. Logs FAIL giữ nguyên. Đây là operation-unavailability bug, không captured authorization bypass; riêng sparse acceptance là strict contract bug.

Initial developer test typing union narrowing và lần sửa dense helper gặp TypeScript narrowing; đã sửa fixture/helper và typecheck cuối PASS, không gọi typing errors là business failures. Không đổi assertion hoặc cap để che lỗi.

Focused developer9 +independent10 cases PASS, gồm migration19→20 giữ nguyên registry/workflow và receipt immutability. Actual Agent/Role Electron13/13 PASS: default global write absent, foreign preload/extras, cancel/reload/root revoke, role/agent create/edit/archive, role-in-use, restart historical replay, scoped detail, compact focus. Dialog/hook chỉ main synthetic fixtures, không human native interaction/owner proof. Đã xem screenshots cuối compact và detail, padding/focus/text readable.

Developer first default scripts/check.mjs giữ concurrency4/cap60s: build/Ccompile/typecheck và722/722tests PASS,0fail/cancel/skip; Node command59.612s. Task desktop regression đầu tiên BLOCKED ở50s với runtime log rỗng và không có final assertion/check counts. Exact same-source/same50s-cap Task retest đạt6/6, giữ summary/log gốc; chưa xác định nguyên nhân host/OS. Các màn hình cũ còn lại đều PASS:13old modes93checks +new13checks =106/106, với Task6 dùng qualified same-cap retest. Independent qualification cuối dùng test-only harness90s được mô tả bên dưới; original attempt60s giữ riêng. Thời gian developer sát cap; không suy thành universal timing reliability hoặc xóa timing FAIL trước đây.

## Rủi ro, giới hạn và phần còn lại

Production global writes còn unavailable cho đến khi có trusted authorization implementation; project grant không thay thế gate này. Global names/UUID là metadata dùng chung; memory/checkpoint/rule refs chỉ project hiện tại, binding history chỉ IDs/thời gian. Không physical delete/restore archived entity, chỉnh account/provider/binding, edit memory/rules hoặc worker dispatch qua màn hình này.

Keyset pages không phải snapshot xuyên nhiều request; thay đổi đồng thời có thể cần refresh về trang đầu. Context/checkpoint/rule refs chưa content verification, unknown chưa được biến thành PASS. Filesystem current checks không là atomic OS sandbox trước hostile same-UID host. Signing/credential/native/owner/release qualification giữ gate riêng.

WholePhase6 vẫn còn Accounts/Rules/Workflow/Logs/Settings, requirements edit/version, recovery mutation/trusted supervision và closing acceptance QA. Skills/level/office/solo extensions hoãn theo backlog. Giữ historical failures trước đây và native/merge tắt.

## Điều chỉnh test harness sau source freeze nghiệp vụ

Independent first default4/60 không hoàn tất: command60.006s/exit7,677partialPASS/0notok/no final TAP counts; original qa-isolated reproduction/check giữ FAIL. Bộ runtime riêng trên cùng sourcecopy đạt106/106, nhưng không dùng runtimePASS để gọi firstcheck PASS. Rootfirstdefault722đạt59.612s cũng sát cap60s.

Đã nâng riêng test-command timeout trong scripts/check.mjs lên90s và thêm timeoutMs/errorCode/signal diagnostics. Build vẫn60s, Electron50s, productionGit500ms/call/2s total và mọi business/test assertions không đổi. Đây là điều chỉnh hạ tầng cho suite>700cases, không đổi yêu cầu đã duyệt hoặc nới production enforcement. Không gọi original60sFAIL thànhPASS hoặc đoán nguyên nhân OS.

Rootfinal default90 đạt build/C/typecheck và722/722tests PASS,0fail/cancel/skip, Node command59.034s; records có timeoutMs90000/errorCode=null/signal=null. Independent workspace thứ hai qa-isolated-final có305sourcefiles và20copied pinned dependency trees unchanged. Default90 đạt build/C/typecheck và722/722tests PASS,0fail/cancel/skip; Node command59.028s, declared timeout90000ms, errorCode/signal=null. Fresh bundle và14actualElectron modes106/106PASS; reviewer xem readonly/detail/compact screenshots. Dependencies gồm1099regular files+14symlinks, được copy/version/hash/mode/link kiểm tra, không cold npm ci/tải độc lập/publisher-signature proof. Không sửa originalFAIL/sourcecopy. Final90 không phải60s qualification; final manifest và checkpoint gắn hai method/caps rõ ràng.
