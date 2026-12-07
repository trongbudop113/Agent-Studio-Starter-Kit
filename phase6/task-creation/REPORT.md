# Phase 6 — Task creation và authoritative criteria

Đã thêm luồng tạo task từ desktop cho project đã đăng ký và đang có current main grant. Schema19 giữ task creation receipt/spec immutable; workflow/run/memory vẫn là durable state. Native provider/merge OFF; không account/model/API/auth thật, deploy hoặc Phase7.

## Nội dung và runtime binding

Pure database/task-definition subpath không import SQLite/filesystem, dùng chung backend và preload. Request chỉ requestId/title/requirements/ordered acceptanceCriteria/agentId/workflowId/version/workflowHash. Title≤512UTF8bytes, requirements≤8192bytes,1–16criteria≤512bytes/item, definition JSON≤12288bytes và wire≤16384bytes. Dense arrays, strict keys, primitive text, control/bidi/unpaired-surrogate checks; không silently truncate hoặc trim authoritative text. Criteria trong UI là mỗi dòng một mục, bỏ dòng trống trước khi gửi; phần nội dung của từng mục giữ nguyên.

Memory requirements là canonical JSON schemaVersion1 chứa title, verbatim requirements và ordered criteria. Requirements SHA256 dùng đúng chuỗi canonical này, không chỉ hash mô tả hoặc tạo UI shadow field. Initial contextHash lưu riêng và hiển thị là context lúc tạo. Core fresh-context admission và workflow handoff tiếp tục dùng các cơ chế hiện có; actual fake-provider test đọc được đủ criteria, handoff với hash sai bị từ chối, hash đúng được chấp nhận.

SQL insert guard giữ canonical requirements và project/agent scope của root task đã tạo. Ordinary knowledge/progress revisions, approved adoption và rule migration giữ nguyên requirements vẫn hợp lệ; shadow requirements bị chặn, kể cả direct SQL insert trong test. Đây là invariant của task spec hiện immutable; sửa yêu cầu/criteria cần luồng version/approval/migration riêng, chưa có trong mốc tạo task. Legacy contexts/runs không tự được gán spec hoặc thay authority.

## Transaction, idempotency và plan

Một BEGIN IMMEDIATE/COMMIT ghi initial context, run, revision0/start node, task-workflow binding, controlled-run marker và immutable receipt. Internal putContextInTransaction yêu cầu db.isTransaction, không export từ package entry; private createRun dùng chung validation cũ. Không đổi global transaction semantics hoặc mở nested transactions/public rawSQL.

UNIQUE(projectId,requestId) và canonical requestHash lưu cùng transaction. Hai prepared plans cùng key/payload chỉ tạo một task; lost-response retry sau restart hoặc sau khi cursor đã advance trả cùng IDs/spec, không reset workflow hoặc mở dialog mới. Same key/different payload CONFLICT. New UI giữ requestId cho retry cùng nội dung trong phiên form; reload không tự retry hay launch. Không dùng content hash để ngăn người dùng cố ý tạo hai task có nội dung giống nhau với keys khác nhau.

Prepare plan giữ current active agent/role IDs/names/revisions, exact workflow version/hash và latest-version check, effective rule hashes, main-generated run/task IDs. Commit tính lại plan trong SQL transaction; đổi agent/role/rules/workflow trước commit bị từ chối và không có partial rows. Task metadata không đòi account ready, không tự connect/bind/rotate. New tasks controlled ngay từ creation: metadata completed không thay cho admitted core execution và typed handoff. Vẫn chưa có desktop run/operator mutation endpoint.

## Desktop boundary và UI

Fixed studio:create-task channel; main xác minh owner webContents/main frame/exact document trước decode. Một create operation/window,120s expiry và generation invalidation khi navigation/reload/process loss/destroy. Main service xác minh registered current root/directory trước lookup/prepare và identity equality trước synchronous commit. Sau dialog không await giữa final fences và commit. Retry receipt vẫn cần current main project grant.

Native confirmation chứa full title/requirements/criteria, agent/role, workflow version/hash và exact plan hash, default/cancel=Hủy. Confirmation chỉ tạo metadata, không chứng nhận content đã qua QA hoặc owner identity/approval. Actual Electron dùng main-only synthetic answers; chưa kiểm chứng native long-content rendering, human interaction hoặc signed owner authority.

Catalog bounded100active agents và100latest workflows cho project; vượt giới hạn fail closed, không silently pick/truncate selection. Không account/profile/path/permissions/raw snapshot trong DTO. Criteria/detail có fixed read kinds task-catalog/task-definition, không nới old task DTO. Task legacy hiện rõ chưa có spec; foreign run không đọc được. Bridge copy/freeze và correlation project/run/request/content, fixed error redaction. Renderer không có generic invoke/Node/SQL/path/root/command authority.

Form có keyboard labels/focus và expandable details để không đẩy workflow ra khỏi viewport mặc định. Tạo xong chọn task mới, đọc lại authoritative definition, render requirements/criteria bằng React plaintext; literal HTML không thành DOM. Workflow transition view vẫn readonly. Chưa sửa criteria, test/change evidence panel hoặc controlled operator UI.

## QA và giới hạn

Independent QA-TC01 phát hiện actual FAIL: SQL JSON path đọc agentId tại $.run thay vì $.plan.run khiến cả legitimate unchanged-requirements progress bị chặn. Đã sửa path, thêm positive tests cho progress/adoption/rule migration cùng negative shadow edit. Evidence candidate FAIL/source/dist hashes giữ tại results/qa-negative-initial; không sửa expected để che lỗi. Schema19 là candidate chưa release khi phát hiện; migration baseline từ18 dùng trigger đúng, không gọi candidate temporary databases là production migration qualification.

Developer focused9 + independent focused8 PASS/typecheck PASS sau fix. Developer full scripts/check.mjs build/Ccompile/typecheck và631/631tests PASS,0fail/cancel/skip,44.995s Node suite; concurrency4/60s cap không đổi.631=614baseline+9developer+8QA. Developer actual62/62Electron PASS =54regressions+8taskcreation. Hai ảnh task-form/task-created đã mở xem, field/criteria/readback rõ và HTML literal không thành DOM. Independent final isolated build/Ccompile/typecheck631/631tests PASS trong44.76s và freshbundle+actual62/62Electron PASS;251sourcefiles/20installedpinneddependencytrees unchanged trước/sau. Reviewer mở xem2ảnh task-form/task-created, plaintext criteria/hash rõ, không visual blocker. Không cold npm ci, independent dependency download/signature hoặc human-native proof. Root tests fault-inject từng context/run/revision/control/spec stage, reopen/idempotency/conflict/crossproject/latest workflow/agent-role-rule CAS, real fake-provider core input/handoff và SQL invariant. Không đọc user secrets/auth stores hoặc dùng production data.

Actual Electron tests kiểm real sandbox/preload/IPC/React/journal với injected dialog answers, malformed/foreign renderer, cancel, agent drift, sameURLreload, directory replacement, exact criteria/plain HTML/no worker launch và receipt replay sau restart. Final independent isolated verdict SCOPED PASS tại QA-REPORT.md; source/evidence/dependency/predecessor hashes và exactcounts được kiểm bởi results/build-checkpoint.py trước ghi results/checkpoint.json. Changed files và current source snapshots ghi tại results/changed-files.txt/source.diff.

Rủi ro/giới hạn giữ nguyên: host metadata checks không phải atomic filesystem snapshot/general OS sandbox; owner/human-native proof chưa có. Historical Git helper parallel failure vẫn được giữ ở Git diff evidence, chưa chứng minh nguyên nhân; harness concurrency4/60s và production deadlines không nới. XState declaration skipLibCheck/copy-installed dependency provenance không trở thành cold installation/signing proof. Phase6 còn criteria edits/evidence/operator và các baseline screens theo COMPLETION-GATES.md; role skills/level/office/solo extensions tiếp tục hoãn.
