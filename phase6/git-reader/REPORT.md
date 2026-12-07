# Phase 6 — Đọc Git loose objects bằng descriptor helper

Đã xây helper C và nối acquisition từ repository thật tới Git review chỉ đọc. Đây là phạm vi **trusted helper + dữ liệu repository không tin cậy**, không general-purpose sandbox cho worker hoặc Git CLI. Native provider và merge tắt; không auth/token/account/model/API hoặc production data, deployment/Phase7.

## Thay đổi và boundary

packages/studio/native/git-object-reader.c mở từng component bằng openat tương đối với descriptor vừa mở, O_DIRECTORY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC. Root/project path phải absolute canonical, component-bound containment và expected dev/inode khớp. Ownership/current UID và không group/world write được kiểm từ approved root tới project; .git/objects/fanout cũng phải directory thật an toàn. Mọi read dùng descriptor đã mở, không lstat-path rồi tự tin open theo alias.

Object path chỉ được tạo từ40lowercase hex OID. Object phải regular, current owner, nlink1, mode an toàn,1..256KiB; FIFO/device/directory/symlink/hardlink bị từ chối. Helper đọc bounded toàn file, kiểm EOF/fstat/dev/inode/size/mode/nlink/mtime/ctime và directory permissions trước khi phát stdout. Error exit2 không raw diagnostics hoặc object bytes. RLIMIT_CPU1s, core dump disabled, không syscall tạo/sửa file, không Git/config/hook/network/exec API trong helper. Parent timeout≤500ms/call, global2s/66calls/4MiB và parser bounds vẫn giữ.

Nội dung repo không được thực thi. Chỉ requested commit/tree OIDs được acquire; malformed OID có thể trỏ object type khác, bytes được đọc để kiểm header rồi reject. Không tuyên bố tuyệt đối không bao giờ đọc bytes của blobtyped malformed object; đúng là không follow blob entries hoặc đọc auth store/workingtree content. Không trả compressed/raw bytes, author/message/config hoặc exception cho renderer.

Tham chiếu flags đã kiểm qua [Apple open manual](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/open.2.html); descriptor-walk/race properties được kiểm bằng helper thực tế trên host, không suy từ tên flag. Các probe /dev/fd và restrictive sandbox-exec cũ vẫn BLOCKED trong checkpoint547; kết quả đó không bị sửa hoặc gọi denialPASS. Helper openat là implementation khác đã kiểm riêng.

## Trusted host và tính toàn vẹn executable

Helper và manifest là trusted application installation ngoài **toàn approved root**, không chỉ ngoài project directory. Ancestors phải canonical, không symlink/group/world-writable, root/current-user owned; /private/tmp sticky ancestor cho private QA workspaces là ngoại lệ, các descendant trusted directories vẫn kiểm mode/owner. Binary mở O_NOFOLLOW, regular/nlink1/current owner/executable/bounded1MiB và SHA256 đúng manifest; post-run mở lại/kiểm identity/stat/hash. Manifest mở descriptor với nofollow/nonblock, regular/nlink1/current owner/mode/size≤4096.

Đã thử exec qua /dev/fd/3 nhưng host trả EACCES; macOS SDK hiện không cung cấp fexecve/execveat cho hướng này. Vì vậy **hash trước/sau không phải atomic executable pin**. Trusted host/main/app installation không bị chiếm quyền là assumption; hostile repository authority không bao gồm vùng helper vì overlap approvedRoot bị chặn. Malicious cùng UID có quyền sửa host code/main process nằm ngoài threat model của boundary này. Không tuyên bố immutable root-owned installation, signed binary hoặc chống host compromise; signing/release hardening vẫn gate riêng.

Không nhận helper path/hash/executable hoặc repo path/base/command từ renderer. Constructor có tùy chọn trusted host phục vụ composition/QA; production factory chỉ dùng bundled helper/manifest cố định. Raw repo data không thể chọn executable mới.

## Acquisition, main và UI

StudioProjectHost.authorize là main-only authority, kiểm current root grant và persisted root/project/worktree identities trước/sau acquisition. collectGitSnapshot nhận loader hẹp, parse SHA1/type/header/size/full-zlib-consumption trước khi recurse tree directories; cap global objects/bytes/depth/entries, không follow symlink/gitlink/file entries. GitSnapshotReview kiểm lại snapshot defensive copy và path differences.

StudioReadService vẫn lấy exact latest merge proposal của project/run tại main. Sau reader, kiểm lại workflow revision/current project gate; decision hoặc proposal đổi trong lúc đọc => READ_FAILED, không trả stale comparison. Renderer tiếp tục đối chiếu task proposal/commit với Git response. Source DTO none/memory/repository phân biệt defaultblocked, injected memory fixture và acquired repository objects. UI ghi “Object từ repository” chỉ cho nguồn này, bỏ stale changes khi acquisition lỗi.

Chỉ APP_STUDIO_GIT_BASE_COMMIT explicit40hex tại main mới tạo reader. Thiếu base giữ hành vi cũ disabled; không tự chọn HEAD hoặc base branch. Factory yêu cầu registered project/current root grant; base/config invalid fail startup bằng fixed error như main hiện có. Không thay đổi schema18. Mặc định native/merge tắt, blobContentsVerified/workingTreeVerified/artifactVerified luôn false dù source repository.

Supported layout hiện là project/.git directory thật với loose SHA1 commit/tree objects. Không Git subprocess, config/includes, refs, HEAD, hooks, filters, external diff, fsmonitor, alternates hay remote. Packed-only objects, gitfile/linked worktree, SHA256 format hoặc missing data fail closed. Không content patch/rename inference/workingtree status/ancestry hoặc artifact/owner proof; blob OIDs trong tree chỉ reference.

## Tests và findings

Developer TypeScript build, C build, strict test typecheck và561/561tests PASS,0fail/cancel/skip:547baseline+6root+8QA. scripts/check.mjs hiện chạy4records, thêm build-git-reader trước typecheck/tests; compiler là /usr/bin/clang có sẵn, không package install. Native build dùng warnings-as-errors, stack protector và fortify; compiler output binary/manifest ở dist ignored.

Root tests kiểm actual loose-object bytes/service comparison, symlink/hardlink/FIFO/oversize, từng .git/objects/fanout escape, wrong identity/replaced project/reopen/revoked grant, helper hash/mode/approved-root overlap và config/hooks/alternates ignored/no blob-entry acquisition. Initial root fixture cleanup gọi manager shutdown sau DB close đã được sửa theo lifecycle; không ghi đó là product failure.

Captured QA-R01 FAIL: helper binary nằm ở sibling project nhưng vẫn trong approved root được tin cậy. Đã sửa overlap với approvedRoot thay vì project path. Initial source/dist/C/binary/test/log hashes giữ ở results/qa-negative-initial; independent focused8PASS/typecheckPASS sau fix. QA gồm80concurrent fanout rename→outside symlink→restore attempts: chỉ actual allowed object hoặc fail/no bytes, không outside marker. Các test outside đều synthetic, không credential thật. QA-R08 còn kiểm exact proposal/revision thay đổi trong reader bị service chặn.

Developer actual Electron32checks PASS:26baseline/project/task/memoryGit và6descriptor UI. Fixture repository thật được tạo trong empty HOME/config, sau đó UI acquisition không inject memory buffers, đi qua bundled factory/current project→Chelper→parser→main→IPC→React. Kiểm source repository/exact target/path changes, symlink block/no stale rows, restore original object path, no authority upgrade/override, root permission fence và restart. Main fixture base là explicit config; không test account/model hoặc merge thật.

Hai ảnh cuối repository-review/repository-denied đã mở xem. UI copy được chỉnh để task recorded review tham chiếu đúng phạm vi Git review, không khẳng định chưa đọc repo sau khi objects đã acquire. Footer vẫn nói chưa có content diff, artifact/workingtree/owner verification và merge tắt. QA độc lập đạt561/561tests, build/Ccompile/typecheck4records, fresh bundle và32/32Electron checksPASS; sourcecopy214files và20installed dependency trees được kiểm. Own helper build source/binary manifest được lưu riêng. Cuối run một comment của git.ts được refresh với tested/final hashes và exact delta; không claim source bytes unchanged hoặc rerun tests khi executable code không đổi. Final verdict tại QA-REPORT.md; checkpoint nối phase6/git/results/checkpoint.json.

## Cách chạy, giới hạn và bước tiếp

macOS arm64 + Node24 + Xcode clang: node scripts/check.mjs <results-directory> tự build TS/helper/typecheck/tests; node scripts/build-desktop.mjs build UI. Khởi động app như mốc desktop, cấu hình trusted APP_STUDIO_ALLOWED_ROOTS và APP_STUDIO_PROJECT_REGISTRATION, thêm APP_STUDIO_GIT_BASE_COMMIT bằng explicit base commit. Helper source ở app trusted installation phải nằm ngoài approved roots. Không có base thì reader vẫn tắt.

Standalone C build: node scripts/build-git-reader.mjs. Actual E2E: python3 scripts/test-desktop.py <output> git-reader, cùng desktop/projects/tasks/git modes cho regression cũ. Compiler/temp hoặc Electron launch có thể cần host execution approval; không hạ security flags. Initial sandbox compiler không tạo được temp; approved host build PASS. Không coldnpmci/dependency download hoặc publisher-signature claim. Developer và isolated helper manifests có thể khác Mach-O build UUID/path; pin từng build source/hash, không gọi binary reproducible nếu chưa so khớp.

Boundary qualified chỉ cho trusted helper đọc loose object paths trong registered root, trên macOS arm64 local filesystem. Không chứng minh general OS/process sandbox, hostile host resistance hoặc arbitrary native worker enforcement. Synchronous bounded acquisition có thể chặn main tới2s khi storage chậm; chưa production latency/network filesystem/cross-platform hoặc release qualification. Pack/linked worktree/content diff và artifact verification còn thiếu. Task/project management và operator UI tiếp tục theo STATUS.md; chưa wholePhase6, native/merge/Phase7/release chưa mở.
