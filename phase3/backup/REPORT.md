# Phase 3 — Backup/export/inspection restore và retention archive

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Tiếp scope ADR012 theo “tiếp theo”, nhánh codex/phase-3-memory-recovery. Previous checkpoint ../results/checkpoint.json (198tests, scoped QA PASS) giữ nguyên. Mốc này không đóng toàn Phase3/không Phase4.

## Implementation và giới hạn dữ liệu

CheckpointEngine.exportBackup chọn checkpoint latest đã restore/verify theo context/Git/rules/workflow expected. Giữ cùng DB writer transaction với publication để không export view đang thay đổi. Bundle JSON schema1 chỉ có source manifest/digest và map artifacts được chọn rõ; luôn có requirements.txt và worktree.diff. Không recursive copy store hoặc journal DB/accounts/bindings/profile/config/auth/locks. Không đọc các file auth/token kể cả khi ở cạnh artifact root; chỉ blobs được index+manifest tham chiếu mới được đọc.

Caller phải chỉ định allowlist artifact; duplicate, path traversal, artifact không có trong manifest và tên chứa auth/credential/secret/token/cookie/session/config/password/private/.env bị chặn. Source manifest vẫn chứa hash của các artifact không export để giữ provenance; không tự copy nội dung của chúng. Context, requirements/diff/decisions/test evidence vẫn là dữ liệu caller đã cung cấp cho checkpoint: không universal secret scanner, không hứa scrub secret bị người dùng tự nhúng vào nội dung. Không credentials thật trong tests.

File backup tạo exclusive O_EXCL/O_NOFOLLOW với mode0600; fsync file+parent, không overwrite/repair file tồn tại. Parent canonical/private, path không ở artifact source root, bounded size8MiB và selected content tổng2MiB. Expected digest phải do caller giữ bên ngoài bundle; digest tự khai trong file không là authority hoặc chữ ký.

verifyBackup kiểm digest byte của file, strict top-level schema, manifest source digest/context checksum/scope/artifact names+bytes, requirements/diff bắt buộc và size/type/owner/private permissions/no symlink/hardlink. Manifest normalize phải giữ nguyên source digest; noncanonical representation bị từ chối trước tạo destination. Không shell/archive extraction, không path do manifest quyết định.

## Restore trên bản sao sạch

restoreBackup chỉ sau verify mới tạo **destination mới**, mode0700, viết snapshot.json create-exclusive/fsync rồi verify lại bytes. Không nhận thư mục đã tồn tại (kể cả rỗng), không overwrite snapshot/DB/profile. Kết quả readOnly=true là **ngữ nghĩa inspection-only/no execution**, không phải filesystem0444: owner vẫn có thể sửa file0600 nhưng digest verification sẽ phát hiện.

Bản restore không tạo registry/account/execution index hoặc claim, không import snapshot vào live broker, không auto replay tools/side effects và không reset one-shot recovery. Native account/provider profile không được đưa vào backup. Product adoption vào live DB cần luồng authority/reconciliation/claim preservation riêng chưa triển khai ở mốc này; static verify/restore không phải recovery authorization. Context và IDs cần thiết cho scope được giữ, không anon toàn bộ knowledge.

## Retention

SQLite schema5 thêm memory_checkpoint_archive metadata; checkpoint/context/index/artifacts immutable vẫn giữ. retentionPlan(scope,keepLast>=1) bảo vệ latest N theo publication history và tất cả checkpoint có recovery claim, kể cả claim chưa launch. Plan hash gồm scope/policy/IDs/context hash/history digests; archiveCheckpoints trong BEGIN IMMEDIATE tính lại plan và yêu cầu hash/approval ref khớp trước insert metadata. Context/history/claims thay đổi hoặc connection khác archive trước làm stale plan bị reject.

Không xóa checkpoint rows/blobs/manifests, không reset claims hoặc đổi latest recovery authority. Archived checkpoint vẫn trong history và file vẫn tồn tại; đây là **retention archive bookkeeping**, chưa storage reclaim/physical purge/GC. Vì chưa có approved destructive cleanup flow, không tự delete theo tuổi hoặc lúc mở store. Không nói archive metadata đã xóa dữ liệu nhạy cảm. Mỗi mutation cần explicit approved reference từ trusted caller; chưa UI/signed approval authority.

## Kiểm chứng và lịch sử

Developer initial212tests PASS (198regression +14backup/retention). Tests chọn artifact với fake auth/profile files cạnh store, marker secret-shaped không được export; selected bytes/context/hash giữ đúng qua clean destination/reopen; không có DB/account/index mới. Negative verify digest/scope/schema/artifact tamper/missing mandatory/secret extras/manifest checksum; exclusive write/private path/symlink/hardlink/size/corrupt source. Retention latest+claimed, immutable bytes/history, reopen, stale plan/context/two connections và migration4→5.

QA source review phát hiện normalize manifest có thể làm sourceDigest thay đổi sau verify nhưng trước restore revalidation. QA đã thu actual3PASS/1FAIL tại results/qa-negative-initial/: verify chấp nhận manifest reorder nhưng restore normalize làm source digest không còn khớp sau khi tạo destination. Đã thêm canonical digest check trước write và independent negative retest PASS; không sửa log FAIL cũ. Full actual counts/hashes cuối lưu trong results/checkpoint.json, báo cáo độc lập QA-REPORT.md và logs. Không biến test marker scan thành universal credential detection hoặc testaccount evidence.

## Cài sạch và portability

Lượt clean-copy đầu `results/repro/` build/typecheck PASS nhưng **215 PASS/1 FAIL** do fixture existing-destination: `temporary()` tạo destination trực tiếp dưới TMPDIR=/private/tmp, guard parent0777 chặn BACKUP_PATH_DENIED trước lỗi DESTINATION_NOT_NEW mà test đang chờ. Fixture sửa thành private parent/child existing directory để kiểm đúng điều kiện. Không nới guard hoặc đổi mã lỗi implementation; log cũ giữ nguyên. Lượt mới `results/repro-final/` và independent `results/qa-final/` dùng TMPDIR=/private/tmp kiểm lại source/test cuối.

## Kết quả cuối

**Build PASS, typecheck PASS, 216 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở cả developer, QA độc lập và bản cài sạch cuối. Node v24.22.3/macOS arm64. Không còn finding mở trong phạm vi milestone này.

Các lượt compiler/typecheck/tests và actual TAP counts cuối cùng tại `results/developer-final2/`, `results/qa-final/`, `results/repro-final/check/`; checkpoint ghi hash source/test/evidence và kiểm đối chiếu QA. Suite mới có 14 developer cases +4 QA cases so baseline198, không phải số AC hoặc backup credential thật. Demo `scripts/phase3-backup-demo.mjs` chứng minh selected backup verified/inspection restore/latest protected/physicalFilesDeleted=0, stable agent/task và local safe-close; chỉ synthetic.

## Giới hạn và bước tiếp

Backup/restore ở đây là portable inspection snapshot, không full application backup/live DB adoption hay account/binding recovery. Không có encryption/signature/remote storage/automated rotation; checksum cần trusted expected digest. Retention không giải phóng disk và chưa undo/archive UI; không production destructive command. Physical power-loss and all filesystem TOCTOU/same-UID mutations chưa được chứng minh. Synchronous fsync/export giữ DB writer có thể block event loop; cần worker/performance measurement khi desktop integration.

Provider thật vẫn disabled/untrusted blocked, Claude/Gemini identity/auth/policy gates giữ nguyên. Không CLI/model/account/network tests hoặc đọc credential thật, không commit/merge/deploy/Phase4. Bước tiếp Phase3: trusted readback/context token-budget orchestration; live backup adoption/credential-exclusion product E2E và physical retention cần scope/authority riêng trước enablement.
