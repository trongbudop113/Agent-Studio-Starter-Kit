# QA độc lập — resolution sau reject và mandatory reports

Ngày 2026-12-12 (Asia/Saigon), reviewer `/root/phase95_qa`.
**Verdict: PASS trong phạm vi main/operator API, core/journal và hồi quy local đã kiểm.**
Release BLOCKED; native và merge OFF. Không đóng toàn Phase 9 hoặc mở managed rollout.

## Môi trường và phương pháp

macOS arm64, Node24.22.3. Reviewer viết17 ca riêng trong `tests/qa-team-gates.test.ts`, không sửa implementation.
Chạy default `scripts/check.mjs`, focused QA và Electron trên bản sao source, HOME/profile riêng; provider giả,
SQLite và artifact synthetic, không mạng/auth thật/install/sign/deploy/commit/merge hoặc dữ liệu production.
480 input nguồn/cấu hình/driver và30 cây dependency đã cài được copy và kiểm hash/size/mode/link trước–sau.
Input repo và private copy giữ nguyên; **sourceUnchanged=true, dependenciesUnchanged=true**, không amendment.
Dependency là bản cài đã pin được đối chiếu, không cold npm ci, download độc lập hoặc publisher signature mới.

## Kết quả chạy thật

| Kiểm thử | Kết quả |
|---|---|
| Build TypeScript / C git reader / typecheck | PASS |
| Full Node | **1104/1104 PASS**,132file,565+539;124.720s |
| Focused độc lập | **17/17 PASS**, đã nằm trong1104; chạy riêng cũng PASS |
| Fresh desktop build | PASS |
| Legacy Electron21mode | **177 PASS** |
| Reports desktop / Team desktop | **13 /9 PASS** |
| Source/dependency đối chiếu cuối | **480 /30 khớp** |

Hai shard exact/disjoint union của toàn bộ132file, concurrency4,90s/shard và180s tổng Node không đổi.
GUI producer giữ50s mỗi mode; timeout80s wrapper Reports/Team không thay production hoặc producer cap.
177+13+9=199 kiểm tra GUI hồi quy, không cộng lặp17focused vào1104. Không chạy lại/chứng nhận mới toàn bộ
master state/pixel matrix của mốc9.4; parent checkpoint/evidence vẫn giữ nguyên.

Commands/logs và summary tại [reproduction](results/qa-final/reproduction.json),
[default check](results/qa-final/check/summary.json), [focused](results/qa-final/focused.log),
[legacy GUI](results/qa-final/electron/summary.json), [Reports](results/qa-final/reports-desktop/summary.json),
[Team](results/qa-final/team-desktop/summary.json).

## Acceptance và negative cases

- **G01:** Offer vẫn lưu kết quả/source finish để report có thể publish; thiếu report chặn propose/review và không
  đổi revision. Phiên bản report mới nhất pending chặn dù phiên bản cũ PASS; report sửa đúng mở gate.
- **G02–G03:** Reject chưa resolve không thể accept hoặc reserve worker; owner resolution pin exact rejection,
  run/revision/source và quay đúng source Agent. Sai hash/revision, thiếu quyền, document guard abort và conflicting
  requestID không commit; retry cùng request trả receipt cũ. Four-role pins/requirements/workflow giữ nguyên.
- **G04/G12:** Đổi phiên bản report của source hoặc lịch sử làm thay delivery proof, acceptance cũ không cho plan;
  đổi sau reservation làm admission từ chối trước lease/provider. Pending trong report lịch sử chặn người tiếp theo.
- **G05–G06:** Resolution attempt thứ3 của cùng run dừng owner; retry counters giữ nguyên. Restart/replay giữ receipt,
  revision và số execution, không tự launch hoặc đổi Agent/account/run để reset budget.
- **G07/G09:** Verifier callback và final commit guard đổi artifact bị phát hiện; resolution rollback cursor/receipt.
- **G08:** Quota/auth/cancel chưa có report vẫn terminal cleanup và pause đúng, chỉ một worker, không deadlock gate.
- **G10/G14/G15:** Owner từ chối enrollment rollback run. Không enroll trực tiếp legacy backlog hoặc analysis active;
  schema30 legacy run không được admission ngầm. Bỏ handoff policy không tạo route ungated.
- **G11:** Actual fake-core four-role path tới Developer; recipient reject → owner chọn requirements-conflict →
  Analyst → reviewed Designer. Compiled correction input chứa exact rejection hash, lý do người nhận và owner;
  graph/requirements/Agent pins giữ nguyên, không tự dispatch.
- **G13:** QA narrative FAIL ở report mới nhất chặn owner proposal dù criterion offer trước đó PASS. Report đúng
  phiên bản mới cho phép proposal; không suy proposal thành signed approval, Git proof hoặc quyền merge.

Developer E2E trong full suite bổ sung gated Analyst→Designer→Developer→QA fail→Developer fix→QA retest.
Bằng chứng là contract/fake provider, không model comprehension hoặc bảo đảm chất lượng tuyệt đối.

## Findings và lượt FAIL giữ nguyên

Review trước freeze chỉ ra vòng phụ thuộc offer/finish/report, nested transaction/read reentry, thiếu correction reason
trong input, finalguard drift và khả năng enroll legacy trước reservation. Implementation author sửa composition,
kiểm trước/sau callbacks, compiled correction context và exact atomic creation guard;17 ca cuối PASS.
Root bổ sung chặn route không policy và history latest-version proof. Reviewer không sửa source implementation.

Lượt focused đầu12ca có10PASS/2FAIL vì assertion kỳ vọng tên lỗi authority; runtime đã từ chối bằng validation
`TASK_SKILL_FIELDS`. Đã chỉnh expectation nhận lỗi thực tế, giữ nguyên ca kiểm và giữ log ban đầu.

Fresh qualification đầu **FAIL timeout shard1**: build/helper/typecheck PASS,77 test emittedPASS, không failing
assertion;90s cap trả ETIMEDOUT/exit7. Clock ghi nhận Python monotonic35.599s cho check trong khi Node shard
performance941.485s và UTC lệch lớn. **Root cause chưa chứng minh**; không gọi là bug đã sửa hoặc bỏ qua timeout.
Toàn bộ attempt tại [qa-initial-timeout](results/qa-initial-timeout/reproduction.json) và
[note](results/qa-initial-timeout-note.json). Sau root GUI idle, copy mới với **exact480metadata như cũ**, cùng30deps,
source/test/caps giữ nguyên, chạy toàn bộ defaultcheck+focused+GUI lần cuối PASS. Không ghép partialPASS của hai lượt.

## Giới hạn và phần chưa được chứng nhận

Schema30 là opt-in host rõ ràng; default/dev/managed không tự bật. Operator gọi main API `teamGates.resolve` qua
owner authority và document guard; **chưa có IPC/nút UI tự phục vụ resolution**. Existing Team UI có thể còn hiện
canAccept sau reject và backend từ chối khi bấm; đây là affordance limitation đã ghi nhận, không admission bypass.
199GUI là hồi quy fixtures hiện có; không claim chạy resolution schema30 qua UI mới.

Offer/finish cursor archival được phép trước report để tránh vòng phụ thuộc; next business admission, readback
accept và review progression bị gate. Resolution lưu audit và trả đúng tuyến, không tự chạy worker hoặc sửa approved
requirements. Owner identity/approvalRef/readOnly là trusted host contracts, không signed owner/OS enforcement.
Managed migration/backup/update/rollback, provider/credential/supervisor/readback thật và release/ký/notarization còn gate riêng.

Checkpoint và audit cuối được ghi riêng sau khi report này freeze; xem
[audit độc lập](results/independent-checkpoint-audit.json). Không sửa parent9.4 checkpoint.
