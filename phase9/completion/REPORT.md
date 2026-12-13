# Phase 9 — triển khai và QA local cuối

Kiểm thử2026-12-12; chốt kết quả2026-12-13 (Asia/Saigon). **LOCAL_QA_COMPLETE_PENDING_OWNER_REVIEW** — đã hoàn tất triển khai và kiểm thử local; chưa ghi owner approval hoặc Phase10. Parent9.9 `d1fd933cda6c0547f7e8505286655c01b1884b737b785c69359be43cd3f2a059`; proof9.1–9.9 bất biến. Release BLOCKED, native provider execution/merge OFF.

## Kết quả triển khai

Hoàn thiện UI import thay cho chỉ catalog fixture: nhập canonical goal/criteria, chọn component và nhiều source reference, native folder/file selection trong approved registered roots, xác nhận phạm vi trước capture. Main tạo fresh refs/hash bằng transient selection grant, không dùng dummy hash/renderer paths, không quét/clone/chạy repo. Draft tạm được ghi rõ; publish qua preview/native confirmation mới persist archive/consents/receipt. Unknown ACK retry cùng operation không mở picker mới; broker singleflight bảo vệ nhiều callers.

Archive optional trong immutable source bundle body31 lưu metadata, required source subset, goal và selection request hash. Reopen khôi phục catalog/file consents và historical ACK; current file/root/hash/grant vẫn kiểm trước task admission. Không tự thay hash, pin hoặc run cũ. Gateway không persist raw source cache; task core vẫn có selected approved context text theo hợp đồng cũ. Thư mục đã đăng ký có confirmation metadata riêng và còn nếu hủy chọn file sau đó.

Dart/ARB/text plist/xcconfig/pbxproj, source BE/SQL/docs được hỗ trợ bounded. Hidden/auth/signing/dump/unsupported/binary vẫn deny. C unowned ancestors kiểm identity/mode/uid/named bindings không linkcount biến động vì sibling ngoài source; owned roots/dirs và file giữ security guards. Secret heuristics không universal.

Sửa gap Designer solo: createWithTask atomic với approved task policy/facts, exact actor/role và4context kinds/design baseline; không legacy enrollment trước rồi ghi thêm. Guard/authority/context/selection drift và SQL fault rollback toàn workflow/context/skill/solo. Reopen giữ old pins, interrupted execution cần explicit recovery/readback và stable Agent, không dispatch người khác. Legacy solo25 và normal UI giữ compatibility; task-aware backend là opt-in26+, không giả mọi Solo UI invocation đã dùng task policy mới.

Source development mode mở import trong main thật, state riêng/schema31, không tự provision fake accounts, role/policy hoặc Team execution. Configured Team host integration được kiểm qua Node/Electron fixtures với fake providers; không claim một imported definition bất kỳ tự thành executable Team task trong source-mode. [Cách dùng và giới hạn](USAGE.md), [plan](PLAN.md), [findings](FINDINGS.md).

## Kiểm thử và acceptance

Focused trước freeze: developer importer2, existing source regression6 và design consistency22; independent18import +6Designer closing PASS. Electron importer mới8checks: typed IPC/path injection, literal task/refs, cancel, native read-consent cancel, heldACK duplicate/retry, preview/publish/durable archive/Team pin, actual fake3role/handoff/report/owner gate, compact English/warm controls. Developer và QA độc lập đạt 1.193 Node/143 tệp (603+590), gồm 2 ca importer mới và24ca QA import/Designer closing trong tổng; mỗi bên đạt27mode Electron/237checks (177legacy +8Import +10Source +11real-file Source +9Team +13Reports +9Resolution). 525input được đối chiếu qua hai qualification stages;30dependency trees/2derivedhelpers và backend/Node-test sources không đổi. OverallsourceUnchanged=false vì4UI-only amendments, cóbefore/after,49Node liên quan ở developer và40Node ở QA +6GUI/60checks kiểm lại trên currentUI; original fullNode/27GUI proof giữ nguyên. Concurrency4,90s/shard/180s tổng, GUI50s/mode giữ nguyên; không skip/cancel/TODO. Release BLOCKED; native provider execution/merge OFF.

Closing coverage phải ánh xạ P9-01–22 từ current tests và immutable evidence, gồm controlled master propagation/nested variants/newapp/migration/rollback, không suy AgentProgress matrix thành full-app/WCAG. Real provider/model comprehension/OS sandbox/owner identity/managed31 không được suy từ fake-provider PASS.

## Phần chưa thể kiểm chứng

Owner trả lời chưa có project Flutter test. **Real Flutter app build/emulator/device/API/DB: NOT_RUN**, không install/invokeSDK, real auth/account, productiondata, networkclone/sign/deploy/merge. Đây là gate thực tế riêng, không đổi thành PASS bằng file Dart/SQL tổng hợp.

Default/managed không tự mở31, không certify migration/update/backup/rollback31; unsupported visibly disabled theo P9-12. Source-mode là approved-root import composition, Team policies/providers cần host đã duyệt riêng. Release/signing/native/merge và real OS/supervisor/Git gates kế thừa vẫn đóng.

`phase9/PLAN.md` yêu cầu “Owner review kết quả trước đóng phase”. Lượt này hoàn tất công việc đã được yêu cầu và tạo evidence cụ thể để review; không tự ghi owner approved, không bắt đầu phase tiếp theo.


## Bàn giao cuối

Developer và QA độc lập đạt 1.193 Node/143 tệp (603+590), gồm 2 ca importer mới và24ca QA import/Designer closing trong tổng; mỗi bên đạt27mode Electron/237checks (177legacy +8Import +10Source +11real-file Source +9Team +13Reports +9Resolution). 525input được đối chiếu qua hai qualification stages;30dependency trees/2derivedhelpers và backend/Node-test sources không đổi. OverallsourceUnchanged=false vì4UI-only amendments, cóbefore/after,49Node liên quan ở developer và40Node ở QA +6GUI/60checks kiểm lại trên currentUI; original fullNode/27GUI proof giữ nguyên. Concurrency4,90s/shard/180s tổng, GUI50s/mode giữ nguyên; không skip/cancel/TODO. Release BLOCKED; native provider execution/merge OFF. Audit22acceptance và currentmasters/consumergraph +controlled propagation/nested/newapp/migration/rollback evidence đạt trong phạm vi khai báo, không full-app/OS/semantic/WCAG.

[Coverage P9-01–22](COVERAGE-MAP.md), [QA độc lập](QA-REPORT.md), [reproduction](results/qa-final/qualified-reproduction.json), [acceptance audit](results/qa-final/ui-amendment/acceptance-audit.json), [checkpoint](results/checkpoint.json), [code thay đổi](results/changed-code-files.txt).
