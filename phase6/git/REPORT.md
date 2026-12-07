# Phase 6 — Git snapshot review; filesystem reader còn BLOCKED

Đã thêm snapshot engine và read-only Git review UI trên codex/phase-6-development-studio. **Reader trực tiếp repository vẫn BLOCKED và không được bật trong production.** Native/merge tắt; chưa chốt Git read/diff tooling hoặc toàn Phase6.

## Qualification và blocker thực tế

Đã kiểm cách mở directory-relative qua /dev/fd/<directory-fd>/child trên macOS arm64: trả ENOENT. Không thay bằng check/open/check vì O_NOFOLLOW cuối path chưa bảo vệ ancestor swap. Probe sandbox-exec allow-default chạy Node control PASS, nhưng restrictive file-read allowlist khiến cả Node và /bin/cat SIGABRT trước output. Allowed synthetic inside, outside và symlink đều chưa thực hiện được; SIGABRT **không phải bằng chứng outside/symlink access đã bị từ chối đúng cách**.

Evidence tái lập ở results/sandbox-probe.json và scripts/git-sandbox-probe.mjs. Những profile này chỉ là candidates chưa qualified. Không suy ra sandbox-exec nói chung không dùng được hoặc nguyên nhân SIGABRT đã xác định; cần chẩn đoán loader/runtime allowance hoặc một helper dùng openat/descriptor-based boundary và kiểm thử race/escape thực tế sau này. Không auto-review rejection hoặc thiếu owner approval gây blocker; đây là kết quả kỹ thuật chưa đạt.

Vì gate chưa đạt, app main không cung cấp filesystem loader/Git subprocess/reader config. Không đọc repository, .git/config, refs/HEAD, hooks, token/auth hoặc file workingtree của người dùng. Production git-review trả blocked/sandbox-unverified khi đã có merge proposal; không có proposal thì no-merge-proposal. Các chức năng project/task read trước vẫn hoạt động.

## Snapshot engine đã triển khai

GitSnapshotReview ở main-only @agent-studio/studio/git chỉ nhận Map object đã ở trong memory; module không import fs, child_process hoặc network. Constructor kiểm project/run/base binding exact, snapshot getters một lần và defensive-copy byte arrays. Giới hạn66objects,256KiBcompressed/object,4MiBaggregate,256KiBdecompressed/object. Vòng lặp input cũng bị cap để không tin custom map.size hoặc iterator vô hạn.

Mỗi loose commit/tree phải zlib giải nén trong bound và tiêu thụ toàn bộ compressed input, SHA1 object checksum khớp40hex ID, type/size header khớp body. Commit lấy tree ID đầu header, không trả author/message. Tree parser UTF8 strict, tên không slash/control/traversal/duplicate, mode allowlist, depth≤16,64tree visits và1000entries mỗi cây. Không đọc blob object; blob OIDs chỉ là references chưa xác minh tồn tại/nội dung/size. Symlink/gitlink được hiển thị mode/OID, không follow hoặc recurse vào submodule.

Private/hidden path components và tên credential/token/key bị reject toàn snapshot trước output; không partial listings. Đây là conservative path filter, không được gọi là phát hiện mọi bí mật trong mọi tên/nội dung. Không có blob content để log hoặc render. Không expose arbitrary repo text hoặc raw parser exception.

Engine so sánh hai tree thành sorted added/deleted/modified path/mode/OID references, tối đa100changes. Thiếu object, packed-only snapshot hoặc SHA256 format chưa hỗ trợ => blocked, không fallback Git/network/disk. Không rename detection, line patch, workingtree status hoặc merge-base/ancestry proof. Base là explicit constructor40hex ID; target luôn commit của latest recorded merge proposal trong scoped journal, không renderer-chosen.

Format tham chiếu đã đọc: [Git Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects) và [pack format](https://git-scm.com/docs/gitformat-pack). Mốc này chỉ loose commit/tree subset, không pack parser hoặc full Git fsck. SHA1 ở đây là format checksum, không authenticity, collision-proof security hoặc owner signature.

## IPC và UI

Fixed studio:read thêm kind git-review/runId, giữ sender/frame/schema/bounds/project admission. Main lấy latest merge proposal qua authoritative task snapshot, exact binding project/run/proposalHash/commitHash khi validate optional reader response. Không valid proposal hoặc thiếu current registered project/reader không được thành snapshot. Root revoked/unavailable chặn trước đọc. Journal schema18 không thay đổi.

Bridge validate exact DTO/dense sorted changes/path/mode/OID/null/status coherence và false verification flags. Renderer khi fetch task+review còn đối chiếu cùng proposal/commit trước hiển thị, nếu state thay đổi giữa hai requests thì fail closed để refresh. Không expose hashes/path/objectstore/command input hoặc generic invoke. Renderer và preload không import Node parser; generated preload vẫn chỉ require electron.

Git review UI hiển thị trạng thái chưa khả dụng ở composition mặc định. Explicit main-only fixture injection có thể hiện snapshot path differences. Cả hai trạng thái đều nói chưa xác minh nội dung file/working tree/artifact và chưa có diff nội dung; merge tắt. TaskView vẫn giữ recorded review riêng để không nhầm thành repository/owner verification. Không nút import filesystem, approve, execute hoặc merge.

## Tests và findings

Developer build/typecheck547/547tests PASS,0fail/cancel/skip:534baseline+5root+8QA. Root fixture dùng /usr/bin/git thực sự với argv cố định, HOME/XDG/config trống, systemconfig off, hook template rỗng và fsmonitor false trong repo disposable. Chỉ init/hash-object/mktree/commit-tree để tạo Git-format commits/trees/blobs synthetic; snapshot thu đúng generated commit/tree bytes, không blob bytes. **Production không gọi các Git commands này.**

Root tests kiểm realGit interoperability/path diff/references, production blocked/root fence/crossproject, missing/invalid/bomb objects, defensive copy/target changes và malformed bridge authority. QA kiểm zlib trailing bytes, hash/type/UTF8/mode/duplicate/private/traversal/bounds, missing blobstore references, false verification/sparse changes, exact binding/getter snapshot và custom iterator cap.

Captured QA-G01 FAIL: inflateSync chấp nhận zlib stream hợp lệ có trailing data. Đã sửa info:true và engine.bytesWritten phải bằng input length; independent focused retest8PASS. Initial evidence/source/dist/test hashes giữ tại results/qa-negative-initial. QA fixture sau constructor exact-schema hardening cần bỏ extra review fields khỏi constructor options; đã sửa fixture theo contract, không coi GIT_SNAPSHOT_INVALID do extra keys là regression của parser. Không hạ gate hoặc đổi expected để che lỗi trailing-data.

Actual Electron developer26checks PASS:10desktop+5project+6task regressions và5Git UI. Git UI kiểm default blocked, explicit main synthetic realGit snapshot→IPC→React3changes, all verification/merge flags false, renderer authority override denial và current root permissions xóa stale review. Injection fixture không là filesystem sandbox proof. Hai ảnh blocked/snapshot đã capturePage và kiểm trực quan.

Independent final đạt build/typecheck547/547PASS, fresh desktop buildPASS và actual Electron26/26PASS; hai ảnh Git blocked/snapshot được QA mở xem, không blocker trong snapshot/UI scope. Fresh sourcecopy205files và20installed dependency trees được kiểm hash/mode/size/link trước/sau, không coldnpmci hoặc binary-download claim mới. Verdict/source-copy/dependency/visual evidence tại QA-REPORT.md; checkpoint tại results/checkpoint.json nối tasks/results/checkpoint.json. OS reader gate vẫn BLOCKED. Không package install hoặc external network execution trong milestone; chỉ đọc official format docs, không auth/account/model/API calls.

## Cách chạy và phần còn lại

Build: node node_modules/typescript/lib/tsc.js -b; node scripts/build-desktop.mjs. Regression: node scripts/check.mjs phase6/git/results/developer. Electron: python3 scripts/test-desktop.py <output> git; desktop/projects/tasks modes cho regressions cũ. Probe: node scripts/git-sandbox-probe.mjs <output.json>, cần host execution permission cho candidate sandbox; chỉ synthetic paths, kết quả gate phải đánh giá riêng exitcode.

Scope đã đạt là pure snapshot engine/read-only IPC/UI với production reader tắt. **Blocker còn lại**: qualified filesystem/object acquisition boundary cho repo chưa tin cậy. Sau đó mới hỗ trợ actual repo reads, pack/linked-worktree layout, content diff và binding artifact/approval. Không user approval nào được yêu cầu để bỏ mandatory boundary; chưa thay approved requirements.

Sync parser có bounded size/count nhưng chưa production latency/DoS qualification. Git snapshot fixture không chứng minh blob contents hoặc loaded filesystem inode/canonical scope vì engine không đọc disk. Test runtime chỉ macOS arm64/Node24; chưa packaging/multiplatform/release. Project management, task editing/criteria/evidence body viewers và authenticated operator UI còn trong Phase6; native/merge/Phase7 vẫn tắt.
