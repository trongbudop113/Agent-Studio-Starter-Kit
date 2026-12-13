# QA độc lập — chốt Phase 8

Ngày 2026-12-07 (Asia/Ho_Chi_Minh). Reviewer: `/root/phase8_closure_qa`.

**Verdict: PASS — Phase 8 đủ điều kiện COMPLETE_LOCAL_VERIFIED trong phạm vi local/development và host tổng hợp đã kiểm chứng.** Không còn blocker chức năng trong 12 acceptance EXT01–03 dưới đây. Có thể thực hiện yêu cầu có điều kiện của owner để bắt đầu Phase 9. Release vẫn BLOCKED; native và merge OFF. Đây không phải production/provider/OS/supervisor/managed-rollout qualification.

## Phương pháp và kết quả thực tế

QA thực hiện độc lập với developer: review code, viết 14 adversarial tests riêng, tái hiện lỗi trước sửa, kiểm lại sau sửa và chạy fresh clean copy sau khi source đóng băng. Không sửa production source. Chỉ dùng dữ liệu/role/Agent/account/provider tổng hợp; không cài dependency, truy cập mạng hoặc đăng nhập thật.

Bản sao: **417 source files, 30 installed dependency trees**. Root và copy giữ nguyên SHA256/size/mode của source và bytes/size/mode/link của dependencies trước/sau full Node, GUI và hai kiểm tra manual. Copied installed dependencies không phải cold npm-ci, independent download hoặc publisher-signature verification. Provenance: [reproduction.json](results/qa-isolated/reproduction.json), [kiểm tra cuối](results/qa-isolated/final-audit.json).

| Kiểm tra trên copy | Kết quả và bằng chứng |
|---|---|
| Fresh TypeScript build | PASS, 1.551 giây; [default check](results/qa-isolated/check/summary.json) |
| C Git reader helper build | PASS, 0.119 giây; manifest source/binary hash đã đối chiếu |
| Typecheck | PASS, 1.059 giây |
| Default Node regression | **916/916 PASS**, 0 fail/cancel/skip/TODO; 453 + 463, thời gian hai shard 46.917 + 43.961 giây, aggregate 90.878 giây |
| Focused adversarial QA | **14/14 PASS**, nằm trong 916; lượt focused riêng không cộng lần hai; [log](results/qa-isolated/focused-skills.log) |
| Fresh desktop bundle | PASS; [build log](results/qa-isolated/build-desktop.log) |
| Actual Electron | **21 modes / 177 checks PASS**, gồm 9 checks progress mới và 168 checks hồi quy; [summary](results/qa-isolated/electron/summary.json) |
| Manual rollback trong copy | PASS riêng, không cộng vào 916; [evidence](results/qa-isolated/rollback.json) |
| Manual provider/account rebind trong copy | PASS riêng, không cộng vào 916; [evidence](results/qa-isolated/rebind.json) |

Node và GUI chạy tuần tự, không chồng tải với developer full suite. QA không nới production CLI/core/provider timeouts hoặc bỏ assertion để qua gate.

## Runner và toàn vẹn coverage

Default runner hiện chia **115 test files** đã sort thành hai tập theo index chẵn/lẻ, mỗi file đúng một lần. QA đối chiếu manifest với toàn bộ `tests/*.test.ts` trong copy, kiểm hai tập disjoint/union chính xác, argv từng shard và TAP counts. Mỗi shard concurrency4/cap90s; tổng test budget **180s**, tăng từ tổng90s của command cũ. Outer QA check dùng240s. Đây là thay đổi runner có ghi nhận, không gọi cùng command/budget baseline.

Timeout/nonzero của một shard làm toàn bộ check FAIL; không retry/quarantine/skip. [Manifest](results/qa-isolated/check/test-manifest.json), [shard 1](results/qa-isolated/check/test-shard-1.log), [shard 2](results/qa-isolated/check/test-shard-2.log). Lượt developer unsharded cũ chạm90s tại871 case vẫn FAIL/timeout, không đổi thành PASS; giữ ở `results/developer-unsharded-timeout/`. Không thấy assertion FAIL trước timeout đó; qualification cuối dựa full command mới đủ916 case.

## Đối chiếu 12 acceptance Phase 8

| Acceptance | Verdict | Bằng chứng và giới hạn |
|---|---|---|
| EXT01.1 — role profiles khác nhau, selection hợp lệ | PASS | Skill foundation/persistence, solo role tests và QA rejection kiểm catalog/profile/role/pin trước admission; actual progress GUI hiển thị skill Analyst. Không tuyên bố task-aware optimal selection, phần đó thuộc Phase9. |
| EXT01.2 — version pin/rollback | PASS | Existing update/pin/reopen tests; manual rollback publish profile1→2→3 với v3 trỏ approved catalog/skill v1. Actual input/pins 1→2→1, hai pin cũ không đổi, approval provenance và reopen được kiểm. Không sửa version lịch sử. |
| EXT01.3 — evaluation/level có bằng chứng, không cấp quyền | PASS | Evaluation grader actual validated output, fragments/result corruption, quota/cancel không cấp level và dedupe tests. Actual Electron hiển thị approved synthetic campaign level1/1case và Agent chưa đo unavailable; DTO từ chối measured0-evidence. Không có ngưỡng mặc định hoặc chứng nhận năng lực tổng quát. |
| EXT01.4 — stable Agent/role progress qua binding/provider | PASS | Same-role separate Agent, role snapshot, reopen tests; manual E2E gradecase1→explicit approved rebind sang synthetic provider/account khác→progress/pin giữ nguyên→gradecase2 cùng Agent, đạt2case. Agent cùng role khác vẫn chưa đo; history không trả account/provider data. Không phải real-auth test. |
| EXT02.1 — nhân vật gắn stable Agent ID | PASS | Office backend/Electron room/list/rename/role-history/pagination regression; nhân vật tĩnh không tạo execution hoặc bịa liveness. |
| EXT02.2 — giao đúng Agent, audit/race | PASS | Solo/office identity/race tests; actual native-confirmed IPC→WorkflowCoordinator→AccountManager→core→journal chạy đúng Analyst, Developer cancel. Double click/native decline/đổi avatar cùng turn không launch hoặc đổi target. AP08 revalidate authority sau await và AP13 filter Agent trước LIMIT đã PASS. |
| EXT02.3 — trạng thái thật, pause/stale | PASS | Office/core quota/auth/error/cancel/stale/future-provider-time tests, AP05 background finish failure; AP07/12 shutdown fence pending work, không late success hoặc late admission. Cleanup false giữ riêng, không suy lease/shutdown thành worker sống/đã dừng. |
| EXT02.4 — keyboard/list và Agent detail | PASS | Actual office VI room/compact EN list và progress compact keyboard/no horizontal overflow; approved skills/level/history panel trong office, read-only shared panel nối Agent detail qua code review. Legacy Agent detail hồi quy PASS. Không gọi legacy default-schema screenshot là positive measured-Agent-detail GUI test. |
| EXT03.1 — chạy riêng một role/exact Agent | PASS | New Node operation host chạy Analyst/Developer/QA qua actual fake core, mỗi run đúng selected Agent và không launch role khác. Actual Electron positive Analyst execution và Developer cancellation; không suy GUI đã chạy dương tính đủ cả ba role. |
| EXT03.2 — role permission/QA/merge boundary | PASS | Solo custom/Analyst/QA profile không nhận write/commands/network/merge; strict rule/ceiling và wrong-Agent rejection tests. Output-complete tách QA/owner/merge. Host mặc định unavailable; AP14 injected handoff/enroll không được publish catalog/profile. External OS enforcement vẫn gate riêng. |
| EXT03.3 — reopen/recovery/context/pin/pause | PASS | Positive synthetic Node enter/resume exact readback, fenced source, same Agent/skills, new execution; actual GUI reopen và unsupported recovery/default host unavailable. Không tuyên bố actual GUI đã phục hồi worker hoặc real supervisor đã dừng process. |
| EXT03.4 — explicit team handoff/no replay | PASS | Actual native-confirmed Electron handoff tạo exact approved target revision0 và0steps, không team dispatch. Solo transfer SQL rollback/idempotency/corruption tests; AP14 durable retry không cấp grant/dispatch mới. Content/criteria/readback handoff sâu hơn thuộc Phase9. |

Nguồn kiểm thử mới: [developer integration](../../tests/agent-progress.test.ts), [adversarial QA](../../tests/qa-agent-progress.test.ts), [actual Electron](../../tests/agent-progress-desktop-smoke.mjs). Các skill/evaluation/solo/office tests lịch sử đều nằm trong full916 lần này; không chỉ kế thừa scoped verdict cũ để chốt phase.

## Findings, sửa lỗi và evidence thất bại

- **Measured level giả:** AP06 tái hiện DTO chấp nhận evaluated0/level1/không evidence. Đã chặn measured chưa có evaluated, positive level chưa có passed và level vượt bound. Final PASS.
- **Authority đổi trong async preparation:** AP08 tái hiện root permission bị thu hồi trong `ProviderRegistry.require` nhưng provider vẫn mở1. Trusted main admission guard hiện được copy/call sau await, trước journal.begin/provider. Final provider opens0. Callback không gửi tới provider hoặc nhận từ renderer.
- **Pending launch shutdown:** host cũ không track job trước first await. Đã track preparation/controller trước generator invocation, abort/cancel local work, không late journal success/admission. AP07/12 final PASS. AP07 ban đầu đòi chờ provider cố tình bỏ abort trước first event, vượt bounded-core contract; expectation đã sửa có giải thích sang journal fencing/no late success và cleanup-unconfirmed. Không giấu log expectation cũ hoặc gọi bounded cleanup là OS termination proof.
- **Filter sau LIMIT:** review phát hiện global100run trước filter Agent có thể che task. Query mới filter project/Agent trước101cap; AP13 tạo100run Agent khác rồi target sort sau, đọc đúng target. Trên100run của chính Agent thì fail explicit.
- **Narrow handoff grant:** actual GUI fixture ban đầu thiếu operation authority nên bị từ chối đúng. Main injection bổ sung chỉ handoff/enroll; AP14 kiểm default deny, publication deny, target0execution và retry không grant thêm. Trusted callback/approvalRef không chứng minh human owner identity.

Giữ các log `qa-progress-before-fix.log`, `qa-progress-shutdown-retest.log`, `qa-progress-admission-before-fix.log`, `qa-progress-final-focused.log` và các developer Electron initial/fix logs. Intermediate build lỗi iterator.return và AP07 expectation failure không bị gọi PASS. Final clean-copy không retry hoặc sửa source giữa lượt chạy.

## Visual QA và giới hạn cuối

Đã trực tiếp xem actual PNG từ clean copy: [measured progress](results/qa-isolated/electron/agent-progress/agent-progress.png), [office VI](results/qa-isolated/electron/office/office-room.png), [compact EN](results/qa-isolated/electron/office/office-compact-en.png), [legacy Agent detail](results/qa-isolated/electron/agent-role/agent-detail.png). Text/IDs/hash wrap, focus và labels đọc được; ảnh khớp measured synthetic data hoặc trạng thái unknown/recorded. Positive measured panel được nhìn trong office; Agent-detail shared component được review và legacy surface regression, không bịa screenshot coverage.

Training lifecycle được qualify bằng approved synthetic benchmark/policy/attempt→actual grader→derived progress, không XP farming/fine-tuning hoặc tự thay requirements/permission. Default evaluation publisher/attempt authority bị từ chối. Default desktop/managed schema22 giữ nguyên; dev opt-in25, old readers refuse trước mutation. Chưa packaged managed25 migration/backup/update/rollback qualification.

CLI fixture availability failures gốc8.2A vẫn là risk trước enablement, không coi runner sharding đã giải thích hoặc sửa các lỗi đó. Real provider policy/auth, OS credential isolation, worker/supervisor/owner authority, signing/notarization và production release giữ gate riêng. Phase9 cần kế hoạch/implementation/QA mới cho task-aware skill selection, content/criteria/readback và báo cáo từng Agent; Phase8 PASS không chứng nhận các tính năng Phase9 chưa viết.

**Không còn blocker để chốt Phase8 ở phạm vi local đã kiểm chứng và thực hiện conditional Phase9 transition. Release BLOCKED, native/merge OFF vẫn bắt buộc.**
