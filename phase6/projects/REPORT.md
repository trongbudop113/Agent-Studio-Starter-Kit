# Phase 6 — Project/worktree registration và path admission

Đã triển khai phần đăng ký tại trusted main và project view chỉ đọc, trên codex/phase-6-development-studio. Native/merge tắt, không provider thật/auth/token/production data, không Git command, deploy hoặc Phase7.

## Triển khai và phát hiện kỹ thuật

SQLite journal schema18 thêm studio_projects/studio_worktrees, immutable update/delete triggers, project foreign key và unique path/ID. Registration batch dùng transaction; exact retry giữ record cũ, conflicting identity/name/path không được overwrite. Kiểm root overlap giữa project, worktree phải trong chính project và giới hạn100worktrees. Migration17→18 giữ nguyên workflow/registry đang có; không auto-register project từ các workflow cũ.

StudioProjectHost nằm ở @agent-studio/studio/projects, chỉ main import. Danh sách approved roots đến từ cấu hình main hiện tại, không lấy persisted DB làm grant. Đường dẫn phải absolute/canonical, bounded4096 ký tự; không symlink ở mọi ancestor, không sensitive directory component hoặc broad system/home root. Directory từ approved root tới target phải thuộc current UID và không group/world-writable. Chỉ lstat/realpath metadata, không đọc nội dung file, Git config hoặc auth store.

Registration pin canonical path cùng device/inode dạng decimal string của root/project/worktree. Mỗi project/workflow read kiểm current grant, identities, symlink và permissions. Root bị thu hồi, thay thế, mất directory hoặc unsafe mode làm registered project unavailable, chặn workflow read bằng READ_FAILED. Không downgrade về unregistered, kể cả caller quên inject path host. Nguyên bản directory được phục hồi với identity cũ có thể đọc lại; thay path bằng directory mới không tự rebind.

Fixed studio:read thêm kind project không nhận project/path/root từ renderer. Main giữ projectId authority; response chỉ projectId/registration/name và worktree ID/name, không absolute paths/device/inode hoặc exception. Bridge kiểm exact fields, scope, coherence, bounded dense array và freeze DTO. Preload vẫn chỉ require electron; renderer không import Node/database runtime. Project UI cho biết trạng thái đăng ký và lỗi, giữ unregistered metadata rõ ràng, bỏ workflow rows cũ ngay khi project unavailable. Không write/picker/Git endpoint.

Legacy project chưa đăng ký tiếp tục đọc workflow metadata như mốc506, UI ghi chưa cấp filesystem access. Đây không phải quyền chạy tool/file action. Project đã có record vĩnh viễn không được dùng legacy mode để vượt gate.

## Cấu hình và chạy

Trusted main đọc hai biến mới, bên cạnh APP_STUDIO_STATE_DIR và APP_STUDIO_PROJECT_ID:

- APP_STUDIO_ALLOWED_ROOTS: JSON array tối đa32 canonical directory paths, giới hạn16KiB text. Không có biến này nghĩa là không cấp root nào.
- APP_STUDIO_PROJECT_REGISTRATION: JSON object name/path/worktrees, giới hạn32KiB. ID project luôn lấy từ APP_STUDIO_PROJECT_ID; mỗi worktree có id/name/path. Không có biến này thì không đăng ký hoặc sửa record.

Ví dụ schema cấu hình (thay path bằng thư mục disposable đã cho phép):

```json
{"name":"Project test","path":"/absolute/approved-root/project","worktrees":[{"id":"task-tree","name":"Task test","path":"/absolute/approved-root/project/worktrees/task"}]}
```

Approved roots cần bao thư mục project trên. Config invalid hoặc root không an toàn làm startup fail với lỗi cố định, không echo path/exception. Record đã đăng ký khác config sẽ conflict; hiện không có archive/rebind/delete API.

Build: node node_modules/typescript/lib/tsc.js -b và node scripts/build-desktop.mjs. Regression: node scripts/check.mjs phase6/projects/results/developer. Electron baseline: python3 scripts/test-desktop.py phase6/projects/results/developer-desktop-regression. Project E2E: python3 scripts/test-desktop.py phase6/projects/results/developer-runtime-retest projects. Cần quyền host launch Electron với sandbox bật; HOME/profile/journal dùng fixture riêng. Không cài dependency mới hoặc truy cập mạng trong milestone này.

## Kiểm thử và QA

Developer build/typecheck và520/520tests PASS,0fail/cancel/skip:506baseline+6root+8QA. Root cases kiểm persist/reopen, exact retry, legacy/registered fencing, root revoke/no host, permissions/inode/symlink, batch validation/overlap, migration/immutability và response authority. QA bổ sung fault-injected SQL rollback, persisted root replacement và các malformed/scope cases.

QA-P01 đã bắt actual FAIL: validator dùng Array.map bỏ qua sparse slot nên trả DTO có phần tử trống. Đã sửa bounded explicit loop kiểm từng phần tử; log FAIL và source/evidence hashes giữ ở results/qa-negative-initial. Source review còn bắt project read lỗi nhưng ProjectView vẫn hiển thị loading; đã thêm explicit loading/error và kiểm actual error state trong desktop runtime. Không gọi source finding là captured runtime FAIL.

Actual Electron developer đạt10baseline checks và5project checks. Project E2E đi qua config registration→SQLite reopen→main service→IPC→React, chặn mutation/scope override, thay worktree inode gây unavailable/ẩn stale rows, phục hồi original inode rồi restart và thu hồi current grant sau restart. Ảnh registered/unavailable/revoked được capturePage sau frame sync và kiểm trực quan. First project harness timeout do predicate async OR/English status sai; sửa assertion đợi row/button state, giữ log. Không đổi security flags hoặc hạ sandbox để pass.

QA độc lập đạt build/typecheck520/520PASS, fresh desktop buildPASS và actual Electron10baseline+5project checksPASS; bảy ảnh UI đã được mở xem. Fresh sourcecopy188files và20installed dependency trees được kiểm trước/sau; không coldnpmci hoặc download/publisher proof mới. Final verdict và provenance tại QA-REPORT.md; checkpoint tại results/checkpoint.json nối desktop/results/checkpoint.json. Không còn blocker trong scope đăng ký thư mục/read admission. Không coi một constructor assertion hoặc fixture flag là chứng nhận OS/credential isolation.

## Rủi ro, giới hạn và bước tiếp

Đây là registration thư mục hiện có, chưa xác minh rằng directory là Git worktree hoặc tạo branch/worktree. Worktree được giới hạn nằm trong project root; layout sibling và Git metadata validation cần mốc riêng. Chưa project picker/CRUD/archive/rebind hoặc authenticated owner authority. Root grant qua main config là trusted host contract, không signed approval.

Device/inode và metadata checks không chứng minh nội dung repo bất biến, không loại hết inode reuse/TOCTOU và không thay cho descriptor-based/OS sandbox khi thực thi file action sau này. Hiện không đọc nội dung hoặc thực thi trong registered directories. Permission grant chỉ áp dụng view admission; CLI/tools vẫn bị gate riêng. Kẻ kiểm soát main/DB không được xem là bị sandbox bởi model instructions.

Sync metadata validation bounded32roots/100worktrees vẫn có thể tốn thời gian trên filesystem chậm; chưa network filesystem/Windows/Linux qualification. Desktop đã kiểm trên macOS arm64, chưa packaging/release. Schema/immutable records chưa hỗ trợ sửa identity đã mất bằng cách ghi đè, phải có migration được duyệt sau này.

Sau mốc này tiếp tục project/task views và Git read/review hoặc controlled operator UI theo phạm vi/QA riêng. Chưa wholePhase6; native/merge và Phase7/release chưa mở.
