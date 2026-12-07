# Phase 8.2A — Solo role/Agent backend

Chế độ solo dùng workflow một worker, explicit selected Agent ID và role/purpose profile do trusted host duyệt. Không hardcode ba role vào engine. Readonly profiles không nhận write/commands/network/merge; development có thể được profile cấp write/commands ceiling, vẫn phải qua rules/provider/host permission gates. Mandatory deny/conflict không bị solo bỏ qua. Release BLOCKED; native/merge OFF.

## Kết quả triển khai

`journal.solo.publish(...)` tạo versioned purpose/permission profile; `create(...)` chọn exact role/Agent/profileHash/context/skill selection. Assignment mode:'solo' và workflow một work node, parent context, controlled run, skill enrollment cùng transaction. Các private repository views tham gia transaction của SoloRepository; default repositories vẫn strict BEGIN/COMMIT, không thêm public raw transaction. Default SoloAuthority/SkillAuthority thiếu thì mutation bị từ chối.

Workflow plan/admission và guard chung kiểm lại assignment/role/Agent. Thực thi tiếp bằng WorkflowCoordinator→AccountManager→Core→journal/provider, có skill/input/rules pins, lease, audit và checkpoint-compatible context. Caller không thể chọn Agent khác cùng role qua solo run. Quota/auth/error/cancel đi typed pause, không tự resume hoặc chuyển người. Recovery vẫn theo source fencing/owner/supervisor gates hiện có, không tự khởi động lại worker; role/mode/profile/Agent pins không đổi.

Solo done chỉ là output hoàn tất, không independent QA approval hoặc merge. `handoff(...)` chỉ tạo một team controlled run revision0 từ exact completed/finished/cleanup-confirmed source, receipt/sequence/context/evidence và skill pins, no pending action. Giữ requirements/approved decisions, đổi workflow/rule context hợp lệ, thêm structured source provenance/evidence. Không launch Agent/team, không replay side effects hoặc tự bỏ analysis/QA/approval của target graph. Target workflow phải cùng project và có >=2 work nodes.

Handoff retry kiểm lại historical source proof và initial target context/enrollment, indexed row/body/request hash; cùng request trả cùng target, payload khác bị conflict. Target đã advance hoặc source thêm context revision sau transfer không tạo target mới hoặc đổi context đã pin. Create và handoff lỗi SQL rollback workflow/run/context/enrollment/receipt cùng nhau.

## Findings và evidence

Developer initial5/6: source finish receipt hash đã tính sai shape (chỉ receipt, trong khi workflow hash {runId,revision,receipt}); đã sửa, giữ initial log. Typecheck phát hiện dùng tên inspect thay inspectTask, đã sửa test API. Developer6focused cuối PASS, gồm cả ba role qua actual Fake core/provider, exact identity/role drift provideropens0, controlled handoff/no-dispatch/retry, quota/cancel/reopen và SQL creation rollback/schema25 byte refusal.

Independent QA tái hiện rehash transfer.targetContextHash rồi retry vẫn được chấp nhận; log qa-transfer-before-fix.log FAIL giữ nguyên. Đã sửa replay đối chiếu initial target context/enrollment/control+metadata, historical source finish/context/sequence/cleanup/skills và canonical selected skills. Không coi hash/SQLite trigger là boundary trước arbitrary host code hoặc filesystem/SQL owner.

QA9focused PASS: purpose/custom role limits, same-role wrong Agent, mandatory deny/conflict, pre-completion/cleanup/cross-project handoff, SQL handoff rollback+retry, semantic assignment/transfer corruption, schema25 actual managed22 denial/no-op trigger, reopen và historical retry sau target/source context thay đổi hợp lệ. Mandatory rule test ban đầu kỳ vọng narrowed permissions nhưng engine từ chối MANDATORY_RULE_CONFLICT đúng; sửa kỳ vọng test, không phải nới business policy. Combined15focused PASS; counts này sẽ nằm trong full suite.

Full đầu build/helper/typecheck PASS nhưng **864/865 Node**, một FAIL ở test CLI fixture không đổi: Claude help --disallowedTools-extra trả CLI_VERSION_UNVERIFIED trước assertion CLI_FLAGS_UNVERIFIED, duration~2097ms. Root cause chưa xác định, không suy nguyên nhân do solo hoặc chỉ host load. Exact focused case chạy lại PASS. Chỉ chạy một exact full retest, code/cap90s/concurrency4 giữ nguyên; initial FAIL và exact log được giữ. Exact full retest có **863/865**: QA-H03 không thấy file location của fixture, QA-N02 trả CLI_VERSION_UNVERIFIED trước flag assertion; cap90 không bị chạm. Không chạy thêm cùng môi trường để tìm lượt xanh. Independent clean-copy mặc định đã **865/865 PASS**; root đã chạy một lần cùng recipe HOME/TMPDIR/PATH riêng, **865/865 PASS**, command77.758s, code unchanged/cap90/concurrency4. Đây là qualification môi trường kiểm soát, không chứng minh môi trường là nguyên nhân của FAIL gốc. Không đổi cap/độ song song/assertion hoặc gọi hai lượt gốc PASS.

## Giới hạn và gate

Schema25 chỉ opt-in headless, default22/skills23/eval24 và managed22 vẫn fail closed trước PRAGMA mutation. Có DDL evaluation trong25 để schema nhất quán nhưng không tự mở evaluation authority/API. Chưa rollout managed25, UI tạo solo task hoặc office dashboard; cần migration/backup/update/rollback và IPC/UI qualification riêng.

Tất cả provider/account/task/evidence là tổng hợp. Ref/hash trong handoff không chứng minh nội dung artifact, independent QA business task, model compliance hoặc OS sandbox thật. Profile ceiling là gate bổ sung, không thay host tool policy/provider enforcement; đọc/commands thực tế của QA cần thiết kế tool/sandbox riêng trước enablement. Không provider thật, training/level mới, cài dependency, network/auth/sign/deploy/merge ở mốc này.

Dedicated solo recovery check đã PASS phía developer và independent: Fake worker bị fence qua journal khác, xác nhận idle/cleanup và explicit owner/supervisor/readback, enter recovery→reopen→resume→step mới giữ Agent/role/selected skill→output-complete. Đây là interruption tổng hợp, không process SIGKILL/OS-supervisor proof. Script riêng không tính thêm vào865tests. Existing whole suite vẫn kiểm actual child kill/recovery của workflow team.

## Qualification môi trường kiểm soát

Developer build/helper/typecheck và865Node PASS trong HOME/TMPDIR/PATH riêng; source380code files trước/sau giữ nguyên. Independent fresh-copy387source/30installed dependency trees stable, default865Node PASS80.082s/cap90/concurrency4, focused9 PASS, recovery PASS, fresh desktop build và18mode/148Electron PASS. Các focused nằm trong865, recovery script là bằng chứng riêng không cộng vào số test. Không cold npm-ci hoặc publisher/native/OS qualification mới.

Root fresh desktop build được kiểm exit0 riêng, sau đó **18mode/148Electron PASS**. Hai FAIL full môi trường gốc vẫn unresolved availability risk; không gọi toàn bộ các lượt defaultPASS, không thay production probe2s, timeout, concurrency, test assertions hoặc bỏ case để lấy kết quả xanh. Chỉ chốt headless solo scope trong môi trường đã kiểm chứng; trước enablement/release cần điều tra harness/host availability riêng.

## Chốt mốc

8.2A **SCOPED_COMPLETE trong môi trường kiểm soát** cho backend/headless solo + explicit team handoff. Không nghiệm thu UI hoặc toàn Phase8. Checkpoint nối8.1C và lưu phương pháp/FAIL gốc; không sửa baseline30 hoặc kế thừa release/native approval. Chưa có blocker chức năng trong scope đã kiểm chứng; **availability của full CLI fixtures ở môi trường gốc vẫn chưa được giải thích**, là risk/gate điều tra trước enablement. UI/managed25/office và provider/OS/release qualifications tiếp tục riêng. Release BLOCKED; native/merge OFF.
