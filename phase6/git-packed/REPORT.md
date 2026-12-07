# Phase 6 — Packed Git objects và registered linked worktree

Đã bổ sung acquisition khi repository chỉ còn packed objects và khi main chọn linked worktree đã đăng ký. Branch codex/phase-6-development-studio, schema18 giữ nguyên; native provider/merge tắt. Không auth/token/production data, provider/model/API, deploy hoặc Phase7. Các extension trong backlog/POST-PHASE-EXTENSIONS.md vẫn hoãn.

## Transport và parser

Trusted helper C giữ full openat descriptor walk, expected root/project identity, owner/mode/nlink/nonregular checks, bounded read và prestdout verification. Fixed operations mới chỉ liệt kê tối đa8recognized pack-index hashes và đọc objects/pack/pack-<40hex>.idx hoặc .pack tương ứng; không nhận arbitrary path hoặc shell. Danh sách sorted/unique được main kiểm lại. Pack directory/file symlink, hardlink, FIFO, unsafe mode hoặc oversized input bị từ chối, không raw bytes tới renderer.

Helper exit3 chỉ biểu thị missing loose fanout/object hoặc missing pack directory; permission/format/identity/security failure vẫn exit2. Main chỉ fallback sang pack khi loose object không tồn tại. Có loose symlink độc hại và valid packed copy cũng không được silent fallback. Không đọc alternates, config/includes, refs, HEAD, hooks, filters, fsmonitor hoặc gọi Git/remote từ app.

GitPack pure parser defensive-copy pack/index, SHA1 checksums của pack/index/trailer và pack filename phải khớp. Chỉ version2 của cả hai; exact fanout/count/index length, sorted unique OIDs, valid unique entry offsets, pack object count và entry CRC32 được kiểm. Offset table64bit unsupported fail closed thay vì truncate. Header/varint dùng arithmetic có giới hạn, không overflow signed bitwise. Mỗi entry zlib phải tiêu thụ toàn bộ segment giữa offsets, đúng declared size.

OFS delta phải trỏ entry boundary trước đó, nonzero/in-range; REF delta phải có base trong cùng pack. Chặn missing/thin external base, cycles và chain quá16. Delta source size/result size/copy bounds/insert length/full instruction consumption và opcode0 kiểm chặt, copy size0 áp dụng65536 theo format. Requested decoded objects và delta bases được kiểm SHA1 object identity trước khi dùng; commit/tree acquisition sau đó còn qua snapshot parser/type/path budgets cũ.

Giới hạn:8pairs,8MiB/pack,1MiB/index,512entries/pack,256KiB inflated entry,8MiB inflated/pack,16MiB tổng acquired/inflated/decode work,2s tổng reader và84helper calls. Các giới hạn là supported subset, không cam kết đọc mọi repo lớn. Parser xác minh cấu trúc và giải nén các pack entries có thể gồm blob/tag/delta bases; packed bytes và temporary decoded bodies chỉ ở trusted host, không được log/render. Không tuyên bố acquisition pack tuyệt đối không đọc blob bytes. Tree traversal vẫn không follow file/symlink/gitlink content, blobContentsVerified tiếp tục false.

Format đã đối chiếu [Git pack format](https://git-scm.com/docs/gitformat-pack) và [pack-objects](https://git-scm.com/docs/git-pack-objects). SHA1 là format checksum, không authenticity, collision-proof security hoặc owner approval. Không hỗ trợ SHA256 format, v1/large-offset indices, pack v3, external thin bases, multi-pack-index hoặc arbitrary archive import.

## Linked worktree

Main optional APP_STUDIO_GIT_WORKTREE_ID chọn đúng ID từ project registration; renderer không cung cấp ID/path hoặc đổi source. Không có ID thì giữ main repository layout đã kiểm chứng. Có ID nhưng chưa đăng ký/sai project/inode/grant không được fallback main layout.

StudioProjectHost.authorizeWorktree kiểm current project/root và registered directory identity trước/sau reader. Helper nhận expected worktree path/dev/inode từ trusted host, descriptor-walk bên trong project, không symlink và ownership/mode an toàn. Gitfile phải exact absolute gitdir dưới project/.git/worktrees/<single safe component>. Helper dựng đường mở từ known project Git descriptor và safe component, không open đường absolute vừa parse.

Ba metadata files đều O_NOFOLLOW/O_NONBLOCK, regular/current owner/nlink1/safe mode, bounded4096bytes, stablefstat/no embeddedNUL. commondir phải byte-exact ../.. newline; backlink gitdir phải registered worktree path/.git newline. Revalidate cả ba quan hệ trước stdout cho object và pack-list, ngoài initial validation. Đây là hai lần quan sát có kiểm, không atomic snapshot của toàn filesystem; common object store luôn pinned project nên metadata thay đổi không chọn arbitrary outside store.

Supported linked layout hiện là registered worktree nested trong project, dùng common project/.git/objects. Outside-project/sibling linked layouts, relative gitdir hoặc custom common stores bị chặn. Không đọc HEAD/refs/index hoặc kiểm nội dung working tree; malformed HEAD không ảnh hưởng explicit base/target object comparison, workingTreeVerified vẫn false.

## IPC, cấu hình và UI

Fixed git-review/runId contract không thêm renderer authority. Main explicit APP_STUDIO_GIT_BASE_COMMIT vẫn bắt buộc để enable reader; optional APP_STUDIO_GIT_WORKTREE_ID chỉ main chọn registered nested linked layout. Cấu hình base thiếu giữ disabled; base/target/proposal/current grant và revision fences giữ nguyên. Source repository/memory/none không đổi, không upgrade blob/artifact/workingtree/merge verification flags.

Actual UI đọc packed-only repository qua native helper/parser, không memory snapshot injection. Corrupt pack, linked gitfile ngoài scope hoặc symlink index trả blocked với empty changes; refresh không giữ stale paths. Permission revoke ở registered worktree chặn task/Git read; restart dựng lại authority từ explicit main config và journal persisted registration.

## Kiểm thử và findings

Developer build/Ccompile/typecheck583/583tests PASS,0fail/cancel/skip:561baseline+6packed root+3linked root+8pack QA+5linked QA. Root real /usr/bin/git fixture tạo pack/index ở disposable repo với empty HOME/config/hooks, sau đó xóa các loose fixture objects để buộc packed path. Real Git-generated OFS và REF delta được xác nhận bằng entry type6/7, decoded tree bytes so với Git loose objects. Git CLI chỉ seed fixture, app không gọi Git.

QA independently dựng packs/index/CRC/fanout/trailers, tính lại outer checksums để malformed offset/CRC/fanout/delta tests thực sự tới deep parser. Kiểm zero-copy-size65536, depth18, missing/cycle REF, copy/source/result/instruction errors, defensive copy/OID mismatch, pack count8/9, descriptor symlink/hardlink/FIFO và linked metadata corruption/unsafe modes/replaced inode/revoked grants.13independent focused cases PASS/typecheckPASS. Không captured business FAIL trong milestone; source review dẫn tới hardening revalidate linked metadata trước stdout, không gọi đó là runtime failure đã quan sát.

Developer actual Electron39checks PASS:32regressions và7packed/linked checks. Bảy case mới kiểm packed-only real repository + registered real worktree, corrupt bytes/block/restore, outside gitfile/no fallback, index symlink/block/restore, no authority upgrade, worktree permissions và restart. Hai ảnh packed-linked-review/packed-denied đã mở xem. QA độc lập đạt583/583tests, build/Ccompile/typecheck4records, fresh bundle và39/39Electron checksPASS; fresh sourcecopy223files và20installed dependency trees unchanged, own helper manifest được kiểm. Không blocker trong supported subset; finite tests không universal race proof hoặc dedicated concurrent pack-pair injection proof. Final evidence/verdict tại QA-REPORT.md; checkpoint nối git-reader/results/checkpoint.json.

Không dependency install/download mới; chỉ đọc official Git format docs. Trusted helper/main installation nằm ngoài approved roots như mốc561; hashes trước/sau không atomic executable pin, không chống host/main bị chiếm quyền hoặc general OS sandbox. Independent C build có manifest source/binary riêng; không reproducible-binary/signature/notarization/coldnpmci claim.

## Cách chạy và phần còn lại

node scripts/check.mjs <results> build TS/helper/typecheck/tests trên macOS arm64/Node24/Xcode clang. node scripts/build-desktop.mjs build renderer/preload. python3 scripts/test-desktop.py <output> git-packed chạy7case mới; desktop/projects/tasks/git/git-reader modes cho regression. Main cấu hình allowed roots/project registration và base commit như mốc561, thêm optional worktree ID đã đăng ký. Không tạo worktree/branch hoặc prune Git files từ app.

Chưa content/line diff, blob/artifact verification, HEAD/worktree cleanliness, owner authority hoặc actual merge. Task creation/criteria/evidence views, project management và controlled operator UI còn trong Phase6. Resource limits có thể từ chối repo hợp lệ lớn; sync reader vẫn có thể chặn main tới2s, chưa production/performance/cross-platform/release qualification. Native/merge/Phase7 vẫn tắt.
