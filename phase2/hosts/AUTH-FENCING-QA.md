# QA độc lập — auth fencing và đóng mốc Phase 2

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner yêu cầu “tiếp tục QA phần auth fencing còn lại rồi chốt Phase 2”. **Cùng reviewer/account đã kiểm các mốc trước**, chạy sandbox mặc định; không đổi account/reviewer, elevation hoặc né giới hạn. Lượt này khả dụng và đã thực thi độc lập. Trạng thái reviewer unavailable/pending trước đây giữ nguyên trong checkpoint/báo cáo lịch sử, không sửa thành PASS hồi tố.

QA chỉ đọc implementation và thêm `tests/qa-auth-fencing.test.ts`, report/evidence. Không sửa business source; không chạy CLI provider thật, auth/login/model/network hoặc đọc control/profile/token thật. Tests chỉ dùng fake adapter, disposable SQLite và child executable fixtures từ regression suite.

## Source review

So SHA-256 với baseline QA 167 tại `results/qa-managed-account-final/source-hashes.json`: **package source duy nhất thay đổi là `packages/account-manager/src/index.ts`**. Lượt này đọc lại #sync và Developer regression mới `tests/lifecycle.test.ts`.

`current()` sau provider capability lookup kiểm manager chưa closing, account revision còn đúng và operation ID chính xác vẫn pending trước khi gọi native authenticate/status. Khi authenticate đã bắt đầu, kiểm lại cùng guard ngay sau authenticate trước status. Vì vậy reservation đã recovery/replaced hoặc manager đã shutdown không chỉ fence DB commit muộn mà còn chặn **bước native tiếp theo chưa khởi động**. Account/profile refs được pin; finally xóa reservation bằng đúng ID cũ nên không xóa operation mới.

Gap auth có thể khởi động sau recovery/shutdown trong await capabilities do Developer phát hiện và sửa trước review này. Không có pre-fix runtime FAIL do QA mới tái hiện; không dựng lại failure history. Các FAIL/guard của milestone trước vẫn được ghi ở QA-REPORT.md cũ.

## Kiểm thử độc lập và evidence

Command: `node scripts/check.mjs phase2/hosts/results/qa-auth-fence-final`.

**Build PASS, typecheck PASS, 173 tests PASS / 0 FAIL**, exit 0; Node v24.22.3, macOS arm64. Suite gồm 168 regression cases tại thời điểm review và **5 QA cases mới**, không phải 173 auth cases mới hoặc số AC hoàn tất. Evidence: `results/qa-auth-fence-final/summary.json`, `build.log`, `typecheck.log`, `tests.log`. Hash package/test/lockfile/evidence cùng same-reviewer attestation tại `source-hashes.json` trong thư mục đó.

| Case | Expected | Actual |
|---|---|---|
| Developer held-capability regression | Recovery/shutdown trong lookup phải ngăn cả authenticate và status | PASS: zero auth/status calls; reservation không rò |
| QA-AF held authenticate + recovery | Authenticate đang chạy có thể settle, nhưng status tiếp theo phải bị fence; giữ unknown/replacement operation | PASS: ACCOUNT_OPERATION_FENCED, 1 auth/0 status, replacement ID còn nguyên |
| QA-AF held authenticate + shutdown | Chưa safe-close khi callback pending; sau release không launch status | PASS: pendingLocal=1/canClose=false trước release; ACCOUNT_MANAGER_CLOSING, 0 status; settle rồi shutdown safe |
| QA-AF exact-operation replacement | Không cần đổi revision vẫn phải ngăn callback reservation cũ | PASS: ACCOUNT_OPERATION_FENCED; finally cũ không xóa reservation mới |
| QA-AF normal held authenticate | Guard không phá đường hợp lệ | PASS: sau release đúng 1 auth/1 status, ready và revision tăng 1, reservation hết |
| QA-AF authenticate failure sau recovery | Không launch status, không lộ raw diagnostic hoặc ghi đè unknown | PASS: ACCOUNT_SYNC_FAILED, 0 status, unknown giữ nguyên |

Các test giả supervisor stopped receipt chỉ kiểm trust-boundary contract/fencing; không tuyên bố worker native thật đã bị dừng. Không cố thu credential hoặc mở account để xác minh.

## Kết luận đóng scope

**PASS scoped cho auth fencing còn lại và closure mốc Phase 2 hiện được owner yêu cầu**: headless registry/binding, provider candidates/managed-host fixture integration và stale-operation/local lifecycle. Không có implementation finding chưa xử lý trong source/cases cuối; kết quả này bổ sung baseline 167 và giải quyết trạng thái independent QA pending của source auth fence bằng evidence mới.

Điều kiện/giới hạn giữ nguyên:

- Guard ngăn bước authenticate/status **chưa bắt đầu**; không hủy hoặc rollback bước native đã chạy. Callback đang pending giữ canClose=false, không tự xóa lock/rotation/retry để chạy tiếp.
- Safe-close là lifecycle local của journal connection thuộc một manager; không global shutdown hoặc remote acknowledgement. Trusted registry/supervisor/approval refs chưa là OS supervisor hay signed authority; không trộn raw ExecutionService/DB owner độc lập trên cùng connection.
- Claude/Gemini real enablement vẫn **BLOCKED**: chưa verified vendor CLI/runtime dependency chain, native account/auth/identity/config/tool/OS enforcement/policy. Gemini identity/status/quota limitations không được biến thành PASS. Không cài/account/model hoặc API billing mới.
- Binary entry hashes/settings/profile locks không phải publisher verification hoặc sandbox toàn diện; SDK sandbox null giữ untrusted blocked/default provider disabled.
- Closure này không phải release-ready, permission merge/deploy, hoặc bắt đầu memory/workflow/UI/Phase 3. Report/checkpoint trước giữ nguyên lịch sử; primary cập nhật checkpoint mới với actual QA 173 và scope/limits trên.
