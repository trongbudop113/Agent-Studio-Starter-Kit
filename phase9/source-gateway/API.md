# API main-only — selected file gateway

`RegisteredSourceGateway(host,{helperPath,helperSha256,approve})` có `.read` theo SourceFileReader hiện tại. File consent phải trả exact tuple `{projectId,ref,path,revision,sha256,approvalRef,consentRevision}` cho query đã duyệt; grant revision tách file revision. Null, Promise, extra fields, mismatched scope/hash hoặc changed consent đều từ chối. Không tự lấy hash mới để chấp nhận file thay đổi.

Reader chỉ nhận relative source paths trong allowlist text extensions, không dotfile/hidden directory/auth/signing/dump paths. Native helper nằm ngoài mọi approved roots, owner/hash/mode/ancestry được kiểm; configure dùng fixed installation manifest/platform/arch, bỏ qua manifest-provided executable path. Không directory walk, shell/Git hooks hoặc execution từ source.

Helper openat từng component, nofollow/nonblock, pinned root/project device+inode và current named-descriptor bindings; regular single-link owner file không writable bởi group/world,1..8192bytes, metadata trước/sau. Không partial text khi validation fail. Main decode UTF8 fatal và text-safety, đối chiếu approved SHA256, recheck current project/file consent/binary; đọc lại bytes sau consent callback cuối để phát hiện mutation. Mỗi invoke500ms, toàn reader1500ms gồm checks;8192Boutput, không retry và không log stdout/stderr. Trusted synchronous consent/metadata callbacks phải bounded; elapsed check không là OS sandbox hoặc hard timeout của JavaScript callback.

`.assertInput(bundle)` kiểm normalization/metadata/current explicit file consents, không invoke helper hoặc đọc source contents. Denial cùng stable error `SOURCE_GATEWAY_DENIED` như `.read`, main Source/Team coi là stale để refresh, không mắc unknown-response. Lookup receipt đã ghi không gọi lại method này để renew source authority.

`createRegisteredSourceHost(journal,host,gateway,draftsFn)` nối approved main manifests với SourceService/UI; journal phải opt-in31 và cùng host. Draft callback plain bounded records, không renderer/repository config hoặc arbitrary filesystem paths. `.read` được gắn vào journal.sourceBundles.readFile qua lazy delegate khi khởi tạo; project/file consents do main cấp. Không thêm schema hoặc tự mở default/managed.

Không persist bản sao raw source trong gateway. Journal/context hiện hữu chỉ nhận selected safe text projections; SourceBundle lưu immutable refs/hash/grants/UI receipt, đọc lại file khi current preview/admission. Reopen cần rehydrate approved host manifests và file/root consents. Historical ACK khác current-read proof.
