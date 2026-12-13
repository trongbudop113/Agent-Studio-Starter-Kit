# QA độc lập — Phase 9.4 team UI và E2E

Ngày 2026-12-12 (Asia/Saigon), reviewer `/root/phase94_final_qa` tiếp quản QA16 từ `/root/phase94_qa`.
**Verdict: PASS trong phạm vi local đã kiểm chứng; checkpoint audit cuối chờ checkpoint của implementation author.**
Release BLOCKED; native và merge OFF. Không đóng toàn Phase 9.

QA dùng source copy, HOME/profile riêng và 30 dependency tree đã cài, kiểm hash/size/mode/link trước–sau;
không mạng, cài đặt, tài khoản thật hoặc dữ liệu production. Đây không phải cold npm ci, tải độc lập hoặc
xác minh publisher signature. Evidence ở `results/qa-isolated-final/`.

| Kiểm thử độc lập | Kết quả |
|---|---|
| Default build/helper/typecheck/full Node | 1084/1084 PASS,130 file;2 shard538+546 exact/disjoint, concurrency4;90s/shard,180s tổng; thực tế102.246s |
| QA contract riêng |16/16 PASS, đã nằm trong1084; chạy lại riêng cũng PASS |
| Fresh desktop build và21 GUI legacy mode |177 assertion PASS |
| Reports desktop / Team desktop |13 /9 assertion PASS |
| Read-state GUI độc lập |5 nhóm PASS: empty,error,late-run,compact/focus,host unavailable;5 ảnh actual |
| Reports master / AgentProgress consumers |3 actual consumers PASS;4 target,40 PASS/8N/A;40 composed PNG/56 tiles pixel audit PASS |
| Requirements-conflict correction E2E bổ sung |8 actual fake-provider steps và8 reports PASS: Analyst→Designer→Dev→QA→Analyst→Designer→Dev→QA |

T01–T08 của QA-PLAN được kiểm ở contract, service/database và actual Electron preload/main/renderer.
T02/03: preview dùng policy/profile/permissions/context hiện tại, chỉ bộ skill host duyệt; create pin atomic và guard
cuối transaction; drift trong callback/confirmation/await bị chặn. T04/05: đúng recipient/session read-only, payload
không đưa expectedReadback cho host; mismatch và artifact drift bị chặn; durable receipt/exact retry/reopen không
commit hoặc launch thêm. T06: cancel/busy/frame/navigation/document epoch/abort/timeout giữ nguyên; relay chung
không tăng listener limit. T07:3role/4role Designer join/skip, QA fail→Dev fix→QA retest, thirdfailure ownerpause và
quota/auth/cancel không đổi Agent hoặc xoay tài khoản. T08:keyboard Enter/Tab/focus,16s stale thật, giữ choices,
unknown ACK và retry cùng ID, error/empty/unavailable và response của run cũ không thay run mới đều PASS.
ACK test giữ real IPC nhưng rút client timer120000ms→150ms; không tuyên bố đã đợi120s wall clock.

Bốn finding contract trước đã sửa và QA tái hiện PASS: criteria/artifacts rỗng; thiếu requirements/design context;
field order làm sai semantic exact retry; source drift trong enrollment callback vẫn commit. Không có finding
production chưa xử lý trong phạm vi này.

Freeze có **một sửa fixture đã ghi nhận**, không sửa runtime hoặc Node test: `tests/team-desktop-smoke.mjs` bổ sung
catalog IPC counter và đợi preview enabled để không nhận nhầm trạng thái ready cũ sau keyboard refresh.
483/484 input còn lại giữ nguyên; toàn bộ GUI chạy sau sửa. `producer-amendment.json/.diff` lưu before/after.
Runner gốc cố ý giữ nguyên nên assertion all-input-unchanged FAIL; bản gốc còn tại
`reproduction-original-assertion-failure.json`. `postqualify.py` kiểm exact1diff và30dependency tree rồi lập
`reproduction.json` PASS với `sourceUnchangedAfterRun=false`, `runtimeAndNodeTestsUnchanged=true`.
Không trình bày đây là original484inputs unchanged PASS.

Visual review đọc actual ảnh skill preview,5read states,3Reports consumers và AgentProgress sample. Phát hiện
2ảnh producer mang tên rejected/owner thực chụp team-create do first DOM selector; không dùng chúng chứng minh
handoff visible. Supplemental `capture-handoff.py` chỉ đổi selector chụp trong bản sao, giữ50s cap và9assertions;
đã chụp và xem đúng rejected receipt/disabled actions, owner-review và English compact handoff. Không cộng lại9
vào coverage. Hai lần sandbox Electron abort(-6) trước app entry/no output được ghi riêng; authorized local GUI
run sau đó PASS. Không sửa source đã freeze để chữa ảnh.

Reject ghi receipt, chặn admission và giới hạn3lần; **không tự tạo correction step/reroute**. Requirements-conflict
và QA fail correction là tuyến core riêng. Structured main readback attestation không chứng minh model hiểu
nội dung, chất lượng tuyệt đối hoặc OS enforcement. Native/realprovider/auth/Git/signed-owner/managed rollout/
release và ký/notarization còn gate riêng. Không có blocker local thuộc scope9.4; các gate trên vẫn bị chặn.
