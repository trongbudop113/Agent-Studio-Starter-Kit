# Phase 6 — Project registration UI

Desktop có luồng đăng ký thư mục cho project đã được cấu hình bởi main. Đây là ghi metadata có kiểm soát; workflow vẫn chỉ đọc, native provider và merge tắt. Schema18 giữ nguyên. Chưa project switching, worktree creation/registration UI, task creation hoặc operator approval.

## Authority và persistence

Preload thêm đúng registerProject bên cạnh read, hai fixed channels độc lập. Request chỉ requestId/name primitive bounded128characters, không control/bidi/unpaired surrogate. Main wire≤2048UTF8bytes, exact schema; foreign contents/subframe/document bị chặn trước dialog. Response chỉ minimal project DTO và fixed errors; không path/root/inode/raw diagnostics. Pure createStudioBridge vẫn giữ API read-only để các consumer cũ không nhận quyền ghi ngầm.

Main kiểm canRegister từ current trusted roots và project chưa đăng ký. No-root/revoked-root/existing registration trả UNAVAILABLE trước picker. Root authority không được phục hồi từ SQLite. Native picker chỉ chọn một existing directory, không security bookmark hoặc create-directory option. Main admission reject ngoài root/symlink/permission/path policy trước khi hiển thị confirmation. Confirmation tên/path chính xác, mặc định và Escape đều Hủy; không cấp execution/Git/merge authority.

prepareRegistration giữ directory dev/inode cùng root proof trước confirmation. Callback commit single-use, kiểm lại current root/project/worktree identities và permissions trước atomic registration. Existing register API dùng cùng đường prepare/commit; không thay schema hoặc silent rebind. Những kiểm tra metadata này không phải atomic filesystem snapshot hay OS process isolation.

Một operation active mỗi window. Main document generation tăng khi navigation/in-page navigation/process loss/destroy; epoch được kiểm trước truy cập event frame cũ để tránh stale-frame access. Sau mỗi await kiểm generation, owner/frame/document,120s expiry và registration state. Không await giữa kiểm cuối, identity revalidation và synchronous DB commit. Cancellation không ghi; lỗi commit trả fixed failure, renderer luôn đọc lại state để đối soát nếu outcome không rõ. Không dùng requestId làm quyền owner hoặc replay capability.

## UI và QA method

Form chỉ xuất hiện khi project chưa đăng ký; tên và nút bị khóa trong lúc dialog operation/refresh. Sau kết quả, UI đọc lại journal; registered/unavailable không có form rebind. Native/merge gates rõ, workflow readonly. Native dialog nằm ngoài DOM; renderer không nhận selected path hoặc tự gửi confirmation result.

Actual Electron fixtures dùng main-only injected dialog answers để kiểm real preload/IPC/React/persistence/reload/inode fences. Injection chỉ là main dependency constructor, không environment flag hoặc renderer hook. Chưa chứng minh tương tác native dialog của người thật hay owner identity/signing. Định nghĩa API đối chiếu tài liệu chính thức [Electron dialog](https://www.electronjs.org/docs/latest/api/dialog/) và [webContents navigation lifecycle](https://www.electronjs.org/docs/latest/api/web-contents/).

Developer scripts/check.mjs đạt614/614tests,0fail/cancel/skip, cùng build/Ccompile/typecheck PASS.598baseline+10developer+6QA. Test command concurrency4,60s timeout; actual48.03s. Historical parallel598failure vẫn giữ ở mốc trước, chưa xác định root cause; không nới production deadlines.

Developer actual Electron54/54PASS =46regressions+8registration. New8 kiểm cancel picker, ngoài approvedroot trước confirmation, cancelconfirmation, actualforeignpreloadIPC, sameURLreload trongconfirmation, inode replacement trướccommit, exact registration→UIrefresh→journal reopen và grant revocation qua restart. Main-only synthetic dialog answers ghi rõ trong runtime summary. Initial runtime8PASS có stale-event-frame warning; generation-first short circuit đã sửa, final-runtime8PASS không warning. Developer đã mở xem ảnh unregistered/registered; labels/form/trạng thái rõ, không path leak.

Independent final isolated614/614tests PASS trong44.31s, build/Ccompile/typecheck/freshbundle PASS và actual54/54Electron PASS.239sourcefiles/20installedpinneddependencytrees unchanged trước/sau. Reviewer mở xem4ảnh unregistered/rejected/registered/revoked, không visual blocker. Không cold npm ci, independent Electron download hoặc human-native dialog proof. Final verdict/source/evidence hashes tại QA-REPORT.md và results/checkpoint.json; changed-files.txt/source.diff ghi các file thay đổi so với predecessor. Native provider/real accounts/production data/deploy/merge không được thử. Phase6 vẫn cần task creation/criteria/evidence và controlled operator UI trước closing QA; chưa chuyển Phase7.
