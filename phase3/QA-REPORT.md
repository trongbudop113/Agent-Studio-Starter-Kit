# QA độc lập — Phase 3 memory/checkpoint/recovery

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner duyệt Phase 3 theo ADR-012; nhánh codex/phase-3-memory-recovery. QA cùng reviewer/account, sandbox mặc định, không thay reviewer/quota bypass. Chỉ thêm QA test/report/evidence; không sửa implementation hoặc báo cáo/checkpoint trước.

Đã đọc baseline/PLAN và memory-engine, database memory repository/schema v4, checkpoint-engine, admission trong core/journal/AccountManager và tests. Không đọc real auth/control/profile/token, không chạy provider CLI/model/network. Tests dùng synthetic content, fake adapter, disposable SQLite/files và process fixture; child-execution SIGKILL không chạm process/account owner.

## Kết quả và lịch sử thực thi

| Lượt/evidence | Expected | Actual |
|---|---|---|
| qa-initial full checks | Candidate regression đạt trước QA negatives | Build/typecheck/tests PASS ở revision ban đầu |
| qa-initial/adversarial.log | Chặn stale recovery context và retry crash link | **3 FAIL thực tế** trước sửa |
| qa/summary.json | Publication transaction hardening không đổi postcommit semantics | Build/typecheck PASS, **194 PASS / 1 FAIL**: after-db-commit hook còn nằm trước outer COMMIT |
| qa-final-complete | Sau sửa ba gap và hook | PASS; **196 tests, 0 FAIL**, trước hai admission cases cuối |
| qa-admission-final | Source cuối cùng: same-journal + source-execution fencing | **Build PASS, typecheck PASS, 198 tests PASS / 0 FAIL**, exit 0 |

Command cuối: `node scripts/check.mjs phase3/results/qa-admission-final`. Node v24.22.3, macOS arm64. Source/test/lockfile và final log hashes tại `results/qa-admission-final/source-hashes.json`. 198 gồm regression trước; không gọi là 198 recovery tests mới hoặc số AC hoàn tất. Logs FAIL được giữ nguyên, không đổi thành PASS.

## Findings và kiểm tra lại

| Gap QA phát hiện | Bằng chứng trước sửa | Sửa và actual retest |
|---|---|---|
| Recovery chuẩn bị rồi context approved đổi trước consume vẫn launch old instructions | QA-P3 case 1 FAIL, missing expected rejection | Journal.begin kiểm claim/latest context/checkpoint trong cùng admission transaction; case PASS, không tạo execution |
| Context đổi lúc async capabilities lookup vẫn bypass preparation check | QA-P3 case 2 FAIL, run thành công thay vì error | Admission guard chạy sau await; case PASS, không tạo execution |
| Crash sau hardlink publish trước unlink để digest nlink=2, retry kẹt vĩnh viễn | QA-P3 case 3 FAIL CHECKPOINT_FILE_DENIED | Pending reconcile kiểm owner/mode/link/inode/dev dưới cùng DB writer transaction với save; retry PASS, không rewrite content |
| Transaction refactor làm after-db-commit hook thực tế chạy trước commit | qa/tests.log FAIL assert index ở postcommit crash | Hook chuyển ra sau withPublication return; postcommit SIGKILL index tồn tại, precommit không valid — PASS |

Developer bổ sung hai admission guards cuối trước QA final: manager recovery phải dùng chính journal object của claim; claim pin latest interrupted source execution ID, journal admission từ chối nếu task đã có execution khác xen vào. QA đã đọc source và chạy hai case tương ứng PASS; không nhận đó là pre-fix failure do QA đã thu được.

## Memory và authority

Context revisions immutable/scoped project-agent-task, strict schema/list/hash/size checks và optimistic revision; requirements/approved decisions giữ nguyên bytes, source revision/hash kèm nội dung. Budget đo UTF-8 bytes rõ ràng, overflow chặn toàn snapshot, không tokenizer claim hoặc silent truncate. Knowledge/summary không tự đổi thành approved decision/hidden reasoning.

QA thêm tổng cộng sáu test: hai context launch races, pending-hardlink retry, failed readback/budget không consume claim, caller sửa restored manifest không đổi authoritative store, hai connection không overwrite context revision/reclaim checkpoint. Tất cả PASS cuối. Schema/checksum/path/size và migration v3→v4 giữ registry/execution/binding được chạy lại; migration fixture không chứng minh mọi DB production hỏng hoặc mọi forward schema.

## Durability và recovery

Snapshot chỉ tại stable terminal sequence của latest task epoch; running/interrupted không tự publish checkpoint mới. Artifact/manifests content-addressed, file fsync/link/unlink/directory fsync trước DB commit, trusted writer transaction serialize publication và pending reconciliation. Tám fault stages có SIGKILL gồm linked-before-unlink; trước commit không chọn orphan, sau commit restore đúng, retry phục hồi được. Actual execution-worker SIGKILL riêng để lại durable running, fence expired execution thành interrupted rồi restore checkpoint completed trước đó.

Restore chỉ latest index, đối chiếu scope/context/Git/rules/workflow và artifact bytes; corruption/mismatch fail-closed, không tự fallback decisions cũ. Git HEAD/diff là artifacts caller cấp, không có tự mutate/reconcile workspace thực tế. Chưa physical power-cut/hardware durability proof từ SIGKILL hoặc fsync code.

Readback được so sánh cấu trúc với requirements hash/decision IDs/completed/pending/context hash trước claim; receipt là trusted approval/supervisor/side-effects refs, không OS supervisor hay signed authority. New execution đi qua AccountManager/core để giữ stable agent/task và binding approved hiện tại; không native cross-provider resume, không hứa model reasoning giống nhau.

Durable one-shot claim ghi **trước launch**; không consume stream cũng giữ claim, crash/begin failure không tự reclaim/retry. Wrong readback/budget trước claim không đốt quyền; same checkpoint chỉ claim một lần qua connections/reopen. Journal admission chặn stale context/changed source execution ngay trước insert/launch. Không tự replay completed external side effects; supervisor phải reconcile thật trước receipt.

## Verdict và giới hạn

**PASS scoped cho Phase 3 headless memory/versioned context/checkpoint/portable recovery candidate đã kiểm trên source cuối 198 tests.** Không có finding chưa xử lý trong các case cuối; primary có thể checkpoint mốc này với evidence/limits đã ghi. Bản 196 là interim, không thay cho final198.

Broker store/DB vẫn phải nằm ngoài quyền worker; Python/Node path checks và immutable triggers không chống trusted same-UID actor sửa DB/trigger/files hoặc mọi TOCTOU. Store thuộc journal writer boundary; không cấu hình hai DB độc lập cùng quản một artifact root. Lưu nội dung caller cấp không phải universal secret scanner, không tự copy credential/workspace. Không kiểm backup/export production ở mốc này.

Real providers vẫn default disabled/unknown gates như trước; không auth/model/account integration mới. Lifecycle/local cancellation không thành remote ack/rollback. Chưa UI, signed approval authority, automatic recovery scheduler, Phase 4 workflow/rules hoặc release/merge/deploy approval từ QA này. Historical reports/checkpoints giữ nguyên.
