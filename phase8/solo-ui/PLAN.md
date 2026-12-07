# Phase 8.2B — UI role/Agent và tạo task solo

Owner yêu cầu UI, nối backend và independent QA. Kế thừa checkpoint8.2A 3269077386efef26e2820304db4448bb6a8529c585bc1345f66afb3ced0ce5c6. Release BLOCKED; native/merge OFF.

## Thiết kế

Dùng schema25 hiện có, không thêm26 hoặc nới managed ABI22. Dev opt-in chính xác `APP_STUDIO_SOLO_MODE=development`; main truyền actual app.isPackaged, packaged flag bị từ chối trước mở journal. Default không flag vẫn schema22. Dev mặc định dùng thư mục state riêng solo-development-state; không tự nâng ordinary studio-state. APP_STUDIO_STATE_DIR explicit chỉ dành dev state đã được owner cấu hình, tránh dùng state managed/production.

Thêm form “Làm việc riêng” riêng với team create. Role→Agent là explicit ID, đổi role xóa Agent; preview purpose/skill version và ceiling, title/requirements/criteria giữ literal. Chỉ catalog/profile được backend duyệt; UI không publish skill/profile hoặc cấp quyền. Empty/error/loading, VI/EN, label/focus/Tab/compact và native confirmation. Chỉ tạo metadata, không launch provider/team hoặc nhận QA/merge approval.

Browser-safe solo-ui contract + frozen preload readSolo/createSoloTask chỉ khi window có host opt-in; main IPC scope sender/mainFrame/documentURL, project fixed, generation/busy/deadline. Review snapshot giữ Agent/role revisions, profile/skill/catalog refs, project dev/inode và effective rules; synchronous guard trong create SQL transaction revalidate tất cả trước mutation.

Main private grants chỉ đúng create và enroll content hash của plan, mỗi grant dùng một lần theo thứ tự, không catalog/profile/handoff grant; clear finally/reentry deny. Solo workflow không được publish/clone hoặc dùng team-create chung; task catalog SQL loại workflow generated trước LIMIT.

## Durability và đối soát

Run/task IDs deterministic từ project+requestId. Initial context chứa canonical TaskDefinition và solo UI provenance: normalized request/hash, approved choice snapshot/purpose/profile/selected refs. Initial context, assignment, workflow, controlled run và enrollment cùng transaction create đã có. Đây là durable receipt, không cần table/schema mới. Readback/lookup kiểm project/IDs/context/profile/purpose/choiceHash/enrollment và request hash, cùng request trả task cũ không prompt lại, khác payload conflict. Retry sau profile/Agent đổi vẫn đọc historical record, không hot-replace.

Unknown response khóa sửa form, nút gửi lại dùng chính request cũ (cả khi catalog unavailable), tránh tạo task mới chỉ vì mất ACK. Stale/decline native không ghi task. Detail đọc qua project-scoped solo API khi generic task-definition lànull, hiển thị tên role/Agent lúc tạo và mode; literal requirements/criteria không HTML execute.

## QA

Node: schema/authority injection/accessor/enum/array validation; live changes/root authority fences; idempotence/reopen/SQLfault/reentry/grant revoke/semantic corruption/cross-project; reserved generated workflow. Electron actual solo-ui: 10 checks selection/Tab, cancel/foreign IPC, Agent drift/reload/root inode, create/detail literal/no launch, lost response/reopen, compact English. Cộng148 legacy Electron regression, source/deps copied/hash independent. Node defaultscript dùng HOME/TMPDIR/PATH riêng từ first attempt, cap90/concurrency4 giữ nguyên; inherited CLI availability failures của8.2A vẫn giữ riêng, không coi đã xác định nguyên nhân hoặc xóa gate trước enablement.
