# Independent design review — project/worktree registration

Ngày2026-11-29, reviewer `/root/phase5_gate_review`. Trước implementation, checkpoint desktop506:30requirements/338source/65artifacts hashes và predecessor đều match. FR04 yêu cầu project/worktree registration; không bắt buộc tạo hoặc xác minh Git worktree trong mốc đăng ký directory này. Scope phù hợp baseline nếu UI ghi rõ registered directory, không Git-worktree proof.

## Scope và authority

Main-only service/subpath giữ approved roots và projectId từ trusted configuration hiện tại. Renderer chỉ read project summary IDs/names/status qua fixed IPC và validator; không paths, dev/inode, root selectors, API registration hoặc Node import. Native/merge/Git execution vẫn tắt.

Registered project mất approved-root configuration, root bị revoke/đổi hoặc metadata revalidation fail phải unavailable và workflows failclosed. Không downgrade thành legacy unregistered hoặc chọn approved root khác từ DB. DB lưu proof/reference, không biến thành nguồn cấp quyền root. Legacy project chưa từng registration có thể tiếp tục metadata-only workflow reads nếu UI ghi unregistered; không được suy ra quyền filesystem execution từ path registration/read admission.

## Path và persistence checks

- Absolute bounded paths, path-component containment (không lexical prefix), canonical equality và lstat từng ancestor để reject symlink, gồm root itself. Metadata owner/no group-world write enforced trong approved root; policy ancestor ngoài root cần rõ, không yêu cầu arbitrary root-owned OS ancestors phải user-owned.
- Roots hẹp, deny system/credential directories kể cả user cố cấu hình root quá rộng; không đọc auth/config/content. Không assume owner-supplied broad root tự an toàn. Existing worktree directory phải trong đúng registered project, không chỉ trong một approved root bất kỳ.
- Device/inode nhận dạng root/project/worktree lưu chính xác (bigint/string nếu cần), revalidate trước registration commit và mỗi read admission. Deleted/replaced/symlink/permission changes phải failclosed. Không claim metadata checks giải quyết mọi TOCTOU/inode reuse/host-owner tampering hoặc tạo execution sandbox.
- Schema18 migration không làm mất schema17 data hoặc bắt legacy workflow rows phải có project registration mới. Immutable identities, exact idempotent retry hoặc conflict rõ ràng; không upsert silent rebind projectId sang path khác. Multi-record registration failure rollback; integrity checks trên stored bodies giống các metadata contracts trước.
- Error/corruption không lộ canonical path/raw diagnostics. Names bounded/primitive và không control characters; DTO copied/frozen, project/worktree scope verified cả service và bridge. React text rendering không dùng raw HTML.

## QA cần thực hiện

Migration17→18/legacy preservation; reopen persistence/idempotency/conflicts/SQL failure rollback; path traversal/prefix sibling/symlink ancestor/deletion/replacement/root revoke/permission mutation/crossproject worktree; paths không tới renderer/bundle; legacy unregistered versus registered-invalid distinction; project read exact schema/bounds/correlation; actual desktop registered/unregistered/unavailable và workflow failclosed. Tests chỉ private temporary synthetic directories/journal, không real repos/credentials/Git commands.

Không blocker thiết kế nếu các gate trên được giữ. Đây là registration + read admission, chưa project picker, worktree creation/Git qualification, filesystem execution authority hoặc whole Phase6/release proof.
