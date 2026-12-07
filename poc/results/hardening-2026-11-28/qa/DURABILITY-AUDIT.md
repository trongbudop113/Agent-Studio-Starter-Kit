# QA độc lập — durable checkpoint candidate

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Chỉ fixture dùng một lần, không auth/control/runtime thật. QA chỉ tạo test/evidence/báo cáo dưới thư mục QA, không sửa implementation. Source đầu được hash tại `source-initial.json`.

## Đã thực thi

`node poc/durable-checkpoint.test.mjs poc/results/hardening-2026-11-28/qa/durability-initial.json`: **14 PASS / 0 FAIL**, gồm tám process SIGKILL tại boundary artifact/manifest/DB, integrity check, idempotency/fencing/backup fixture.

`node poc/results/hardening-2026-11-28/qa/durable-adversarial.mjs`: independent edge cases ban đầu **4 PASS / 1 FAIL** tại `durable-adversarial-initial.json`. Sau thêm case bind requirements: **4 PASS / 2 FAIL** tại `durable-adversarial-before-binding-fix.json`.

## Bug có reproducer

| ID | Expected | Actual trước sửa |
|---|---|---|
| QA-DUR-01 | Constructor thứ hai không xóa file pending của writer đang sống | SIGSTOP writer tại artifact-fsynced; constructor thứ hai xóa pending; resume writer thất bại |
| QA-DUR-06 | Requirements artifact khớp authoritative requirementsHash, hoặc save bị reject | requirements.txt khác approved content nhưng save/restore(expected approved hash) vẫn thành công |

Đã thông báo Developer trước sửa. Race cleanup cần serialization cùng publication, không chỉ bảo vệ GC bằng transaction trong khi writer tạo artifact ngoài khóa. Content binding có thể dùng convention requirements.txt trong phạm vi PoC hoặc explicit manifest reference; không cần đổi yêu cầu sản phẩm.

## Case adversarial đã PASS

- Valid latest context mismatch vẫn chặn kể cả artifact mới hỏng và fallback bật.
- Latest-only blob hỏng chỉ fallback khi opt-in rõ ràng, báo rejected publication; mọi snapshot hỏng dừng.
- Orphan manifest không có row DB và task khác không được chọn dù sequence rất cao.
- Expected context thiếu/malformed bị reject.

## Giới hạn và trạng thái

Không chứng minh physical power cut từ SIGKILL/fsync source. Broker store cần quyền OS ngăn worker truy cập; private path/chmod một mình chưa đủ. SQLite row/trigger bất biến là guard trusted broker, không chống attacker có quyền sửa DB/trigger. Backup chỉ snapshot selected, không hứa immutable complete archive hay mọi secret scanner.

## Kiểm tra lại sau sửa

Developer đặt constructor pending reconciliation và toàn bộ save artifact/manifest/publication dưới cùng SQLite writer transaction; thêm binding requirements.txt với requirementsHash ở save/restore. QA không chỉnh implementation.

- `node poc/durable-checkpoint.test.mjs poc/results/hardening-2026-11-28/qa/durability.json`: **14 PASS / 0 FAIL**, bao gồm tám SIGKILL stage.
- `node poc/results/hardening-2026-11-28/qa/durable-adversarial.mjs poc/results/hardening-2026-11-28/qa/durable-adversarial-final.json`: **6 PASS / 0 FAIL**. Case race cuối dùng child constructor để parent có thể resume writer đang SIGSTOP; pending vẫn tồn tại, writer và constructor đều exit 0, snapshot sequence 2 restore đúng. Case requirements mismatch bị reject trước publish.

Hai bug đã được retest PASS, evidence trước sửa được giữ. **PASS trong phạm vi checkpoint candidate/process-crash và các case đã chạy**, không phải toàn bộ gate Phase 0 hay proof power-loss. Legacy harness vẫn là fixture lịch sử, không tự được nâng cấp và chưa có migration production. Các case trong checklist chưa có test tương ứng vẫn là PLANNED, không suy thành PASS.
