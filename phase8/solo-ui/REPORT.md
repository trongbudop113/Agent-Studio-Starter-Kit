# Phase 8.2B — UI chọn role/Agent và tạo task solo

UI dev đã nối backend solo25 qua native confirmation và project-scoped IPC. Release BLOCKED; native/merge OFF. Không bật packaged/managed rollout hoặc auto execution.

## Hành vi

Trên Tasks/Workflow, form làm riêng cho phép chọn role rồi exact Agent trong approved catalog, xem purpose/skill version/write ceiling và nhập title, requirements, ordered acceptance criteria. Không tự chọn người thay thế. Loading/empty/error/refresh và submit gates rõ; UI VI/EN, keyboard Tab và compact được kiểm trên Electron. Chi tiết task giữ mode, tên role/Agent lúc tạo và literal nội dung, không bịa Agent đã chạy hoặc QA đã PASS.

Native dialog review exact snapshot. Project root/inode, Agent/role revisions, approved solo/skill/catalog versions và rules được kiểm lại trong same create transaction. Permission không đến từ renderer. Private host grants chỉ create/enroll đúng hash/target, tiêu thụ một lần và clear finally; không publication hoặc handoff grant. Generated solo workflow bị chặn khỏi generic publish/clone/team-create để không bỏ role ceiling bằng đường khác.

Durable receipt tái sử dụng initial context/assignment/enrollment, không thêm schema26: deterministic scoped run/task IDs và canonical UI request/hash/choice snapshot/TaskDefinition cùng transaction. Lost ACK retry trả task cũ không thêm dialog; conflict nếu cùng ID nội dung khác. Unknown response giữ nguyên request và khóa sửa trước đối soát, kể cả khi catalog hiện tại không còn lựa chọn cũ. Detail/lookup kiểm historical proof, không dựa current labels/profile để viết lại task cũ.

## Mode dev và cách mở

Dùng `APP_STUDIO_SOLO_MODE=development npm run desktop` với project/approved roots và backend-approved role/Agent/solo profile/skill profile đã cấu hình. Không auto seed role, skill, account hoặc task giả vào app. Dev mặc định ghi userData/solo-development-state; nếu chọn APP_STUDIO_STATE_DIR, phải chọn dev state riêng đã được cấu hình, không trỏ managed/production state. Project registration vẫn qua host root authorization hiện có.

Mặc định không flag vẫn old desktop22. Packaged app không nhận dev opt-in; actual app.isPackaged truyền từ Electron, reject trước mở journal. Managed protocol1 vẫn22 và từ chối25, không sửa bootstrap/receipt/update gates. Cần migration/backup/update/rollback và release qualification riêng trước packaged enablement. Tạo task không cần login và không launch provider.

## Findings

Developer focused initial3/4: assertion phân loại denial quá hẹp (SOLO_FIELDS khi hook trảnull), sửa kỳ vọng, không sửa grant policy. Final4developer +9independent focused PASS. QA fixtures có3 lỗi setup/regex ban đầu đã giữ log và sửa đúng semantics; không gọi business regressions.

Independent actual wire finding: bridge đọc response.requestId trước descriptor validation, getter chạy1lần dù response bị từ chối. Đã snapshot full response trước correlation/ok access; retest zero getter reads. Cũng strict primitive enums, dense own-value arrays và purpose/profile/history binding; không dùng Node builtin trong browser contract.

Initial Electron solo10cases có6PASS rồi timeout ở fixture root inode: confirmation lần retry lại thay inode nữa thay vì trả kết quả hủy theo scenario dự kiến. Sửa fixture lần retry sang cancel, log initial giữ nguyên. Sau đó10/10 actual PASS; bổ sung tên role/Agent, choiceId response correlation và Tab thật. Duplicate window closed listener làm vượt EventEmitter threshold đã bỏ vì webContents.destroyed +valid destroyed checks đã fence close; không tăng max listener để giấu cảnh báo.

## Qualification

Combined13focused PASS và fresh renderer/preload build PASS trên source cuối. Electron focused10 PASS gồm actual IPC/native-dialog/React/journal, không là provider hoặc managed install proof. Full controlled build/helper/typecheck **878/878 Node PASS** command79.852s/cap90/concurrency4, source390code files trước/sau giữ nguyên. Fresh renderer/preload build cuối exit0 riêng trước19mode Electron (10solo+148legacy); Developer **19mode/158Electron assertions PASS** (10solo+148legacy), không skip. Independent fresh-copy **878/878Node PASS** command82.754s/cap90/concurrency4, own9focused PASS, fresh desktop build và **19mode/158Electron PASS**. 396 source/30 installed dependency trees không đổi hash/mode/link trước/sau; không cold npm-ci hoặc publisher verification mới. Đã inspect actual PNG form/detail/compact VI/EN: literal nội dung, label role/Agent rõ và không tràn ngang. Chỉ chốt checkpoint sau actual evidence đủ; focused counts không cộng thêm vàofull.

Inherited8.2A có hai full môi trường gốc FAIL ở CLI fixture availability, nguyên nhân chưa rõ. Milestone này dùng recipe private HOME/TMPDIR/PATH từ lần full đầu, giữ nguyên scripts/check.mjs, cap90/concurrency4 và production probe caps/assertions. Không claim đã sửa hoặc chứng minh nguyên nhân inherited failures; giữ risk trước enablement/release.

## Giới hạn

Đây là dev UI create-only, chưa nút execute/recovery/handoff/training/office avatar trong UI. Backend solo/core vẫn giữ gates tương ứng; profile provisioning do trusted backend, không UI publication. Catalog bounded100; vượt ngưỡng báo unavailable thay vì giấu lựa chọn. Không real provider/account/credentials/OS isolation hoặc signed release mới; không network/install/deploy/merge.

## Chốt mốc

8.2B **SCOPED_COMPLETE — dev UI create-only trong môi trường kiểm soát**. UI chọn role/Agent, native review, durable create/read/retry/reopen đã nối backend; không còn blocker chức năng trong scope này. Checkpoint nối8.2A và giữ mọi initial failures/evidence cùng parent requirements30. Phase8 vẫn IN_PROGRESS; Office dashboard, UI execute/recovery/handoff, benchmark calibration/level UI/training lifecycle và managed migration/release qualifications còn riêng. Release BLOCKED; native/merge OFF.
