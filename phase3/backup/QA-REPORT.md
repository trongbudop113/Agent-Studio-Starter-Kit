# QA độc lập — Phase 3 backup/export và retention bookkeeping

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Scope theo phase3/backup/PLAN.md và ADR-012; không Phase 4. Cùng reviewer/account, sandbox mặc định. QA đọc source, thêm `tests/qa-backup-retention.test.ts`, tự chạy checks; không sửa business code hoặc lịch sử report/checkpoint.

Không real CLI/model/network/auth/control/profile/token access. Context, fake auth-shaped files, manifests, SQLite và restore destinations đều là fixture mới dùng một lần. Test secret exclusion dùng marker giả, không lấy credential thật để kiểm chứng.

## Kết quả thực thi

| Command/evidence | Expected | Actual |
|---|---|---|
| `node scripts/check.mjs phase3/backup/results/qa-initial` | Candidate trước QA negatives đạt | Build/typecheck/tests PASS |
| `node --test --test-reporter=tap tests/qa-backup-retention.test.ts` → qa-negative-initial | Verify/restore và các negative boundaries nhất quán | **3 PASS / 1 FAIL** trước canonicalization fix |
| `node scripts/check.mjs phase3/backup/results/qa` | Source sau fix + full regression đạt | **Build PASS, typecheck PASS, 216 tests PASS / 0 FAIL**, exit 0 |
| `TMPDIR=/private/tmp node scripts/check.mjs phase3/backup/results/qa-final` | Fixture portability sau clean-copy failure được sửa đúng, permissions giữ nguyên | **Build PASS, typecheck PASS, 216 tests PASS / 0 FAIL**, exit 0 |

Node v24.22.3, macOS arm64. Final summary/logs và `source-hashes.json` tại `results/qa/`; failure log tại `results/qa-negative-initial/tests.log` giữ nguyên. Tổng 216 gồm 212 baseline + 4 QA cases, không phải 216 backup tests mới hoặc số AC đạt.

## Tái kiểm tra portability với TMPDIR tường minh

Sau QA đầu, clean-copy thực tế có **215 PASS / 1 FAIL** tại `results/repro/check/tests.log`: test existing destination dùng nguyên `temporary()` làm destination. Khi TMPDIR=/private/tmp, parent của directory đó là `/private/tmp` mode 0777 nên boundary đúng đã trả BACKUP_PATH_DENIED trước DESTINATION_NOT_NEW mà assertion mong đợi. Đây là failure thật của fixture portability; log cũ không được đổi thành PASS.

Developer sửa **test fixture** tạo private parent rồi child `existing` mode 0700, để case chỉ kiểm existing-destination mà không vướng ancestor permission. QA xác minh package implementation hashes **không đổi**, không nới permission checks. Tự chạy lại full suite cùng TMPDIR=/private/tmp đạt 216/216, build/typecheck PASS. Evidence/source hashes cập nhật tại `results/qa-final/`; evidence `results/qa/` trước đó giữ nguyên. Verdict cuối áp dụng test fixture đã sửa và command tường minh này.

## Finding đã sửa

**QA-B01 actual FAIL:** backup có context object cùng nội dung nhưng thứ tự key khác, sourceDigest/expected outer digest đều đúng, được verify chấp nhận. Validator sau đó normalize manifest; restore ghi normalized snapshot cùng sourceDigest cũ rồi fail BACKUP_MANIFEST_MISMATCH, để lại destination đã tạo.

Developer thêm check digest của validated-normalized manifest khớp sourceDigest, reject `BACKUP_NONCANONICAL_MANIFEST` ngay trong verify trước mkdir/write. QA full rebuild/retest PASS: backup được verify chấp nhận phải tiếp tục restore/reverify được, hoặc noncanonical bị từ chối trước destination creation. Export từ canonical checkpoint vẫn valid. Không sửa log FAIL ban đầu thành PASS.

## Backup/export boundaries

Đã review/execute canonical/private file/dir guards, create-exclusive output + file/directory fsync, symlink/hardlink/shared permission rejection, size limits, expected scope/digest, strict bundle/manifest/context/decision keys, artifact filename/content hash và required requirements/diff binding. Không archive extraction, không nhận path traversal.

Export chỉ latest checkpoint đã verify và artifacts được chọn rõ, cộng requirements/diff mandatory. Không recursive DB/home/profile/config copy. Các fixture marker auth/profile/unselected artifact/account/binding không xuất hiện trong exported content; marker test không chứng minh mọi arbitrary text đã sạch secret. Context/requirements/diff là nội dung trusted caller đưa vào, không universal secret scanner. Hash của các artifact unselected còn ở provenance manifest không phải credential bytes export.

Expected digest do trusted caller giữ ngoài bundle phát hiện đổi bytes; **không phải publisher signature/authenticity hoặc authority** nếu attacker thay cả file và expected digest. SourceDigest pin full manifest; restore không tự chấp nhận source khác có nội dung bị sửa. Unknown keys dù recompute digest vẫn fail schema. QA-B02 xác minh nested manifest/context/decision extras bị từ chối trước destination creation.

## Restore và recovery claim

Restore chỉ tạo `snapshot.json` trong directory mới private, verify persisted bytes; không tạo DB/account/binding/execution/claim, không adopt hoặc tự thực thi pending action. `readOnly:true` nghĩa **inspection/no-execution API**, không filesystem immutable/0444: file mode private 0600, trusted owner vẫn sửa được và digest check sẽ phát hiện thay đổi. Không gọi inspection restore là executable checkpoint adoption hoặc backup credential restore.

QA-B03 export/restore một checkpoint đã có durable recovery claim rồi thử claim mới ở source: vẫn bị RECOVERY_ALREADY_CLAIMED; unconsumed claimed execution không tự xuất hiện. Copied snapshot không reset source claim hoặc cấp quyền replay. Luồng adoption mới chưa triển khai, phải có authority/reconciliation riêng nếu sau này được owner duyệt.

## Retention và concurrency

Đã chạy keep-latest-N + protected claimed checkpoints, immutable history/artifact bytes giữ nguyên, approved archive metadata transaction và schema4→5 migration giữ context/checkpoint/claims. Archive là bookkeeping, không delete/GC/purge files hoặc startup cleanup. Getter latest/restore không đổi checkpoint chỉ vì archive metadata.

Plan hash gắn scope/keepLast/context/history/protected/archive IDs, recompute trong writer transaction trước mutation. Các case stale context, applied-plan dùng lại ở connection khác bị chặn. QA-B04 thêm checkpoint mới sau plan qua connection khác: old plan bị RETENTION_PLAN_CHANGED, không archive checkpoint/đổi bytes. Approval ref là trusted caller reference, không signed authority hay product permission flow.

## Verdict scoped và giới hạn

**PASS cho milestone backup/export/inspection restore và retention bookkeeping của Phase 3 trên source cuối 216 tests.** Canonicalization defect đã được retest; không finding chưa xử lý trong các case cuối. Evidence/checkpoint trước giữ nguyên lịch sử.

Không sign-off backup adoption, physical purge/GC, automatic retry/reclaim, cloud upload/encryption, full adversarial same-UID/TOCTOU protection, physical power-cut proof hoặc mọi artifact secret detection. Claimed snapshots/latest được bảo vệ theo metadata hiện tại; chưa có retention UI/unarchive/release authority. Broker store/DB/files phải được OS permission boundary bảo vệ riêng. Real providers vẫn disabled/gated; không Phase 4, release, merge hoặc deploy từ QA này.
