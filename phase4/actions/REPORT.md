# Phase 4 — Durable action ledger và reconciliation

Milestone headless tiếp nối `phase4/host/results/checkpoint.json`, branch `codex/phase-4-rule-engine`. Không chuyển Phase 5 hoặc bật native/merge. Approved requirements và ADR giữ nguyên.

## Triển khai và kết quả kỹ thuật

Schema 12 thêm append-only intents, outcomes và reconciliation receipts. `journal.actions.reserve` kiểm tra execution đang chạy, epoch/lease hiện hành, stored effective pin, typed permission và stored tools mode trong SQLite writer transaction; commit intent trước effect. Ledger chỉ lưu IDs, scope, epoch, kind và hashes; không ghi raw file text/path, URL, callback output hoặc exception. Gateway vẫn kiểm host floor/allowlist riêng trước reservation.

Gateway nhận injected synchronous ledger và snapshot method references. `requireDurableLedger:true` chặn khi thiếu ledger; getter `durability` phân biệt `persistent` và `memory-only`. Legacy callers không có ledger vẫn là contract cũ, chưa có durability. Production/native adapter không được bật hoặc tự nhận durable enforcement từ API này.

Effect hash được tạo từ canonical typed payload, bỏ execution/action IDs, unique trong project/task. Reservation không bị xóa sau completed, unknown hoặc reconciliation; cùng payload vẫn bị chặn trong gateway mới, connection mới hay execution mới. Đây là chính sách conservative: cả thao tác hợp lệ muốn lặp lại cùng command ID/URL cũng chưa được retry trong task; chưa có dịch vụ cấp phép retry. Các payload khác nhau nhưng gây cùng external effect vẫn cần semantic idempotency của trusted handler/provider.

Outcome completed chỉ ghi sau result validation, abort check và xác nhận file descriptor đã đóng. Outcome unknown hoặc mất ack giữ evidence chưa rõ; ack lỗi không trả success và đặt sticky cleanup guard. Same-outcome ack idempotent trong live lease; contradictory outcome và unknown→completed bị chặn. Sau execution terminal/expired/fenced hoặc reconciliation, late outcome bị từ chối.

Pending/unknown chưa reconciliation chặn privileged reservation tiếp và admission execution mới. Recovery source/preflight, claim transaction và final admission cũng kiểm gate, tránh dùng counter/readback hoặc tiêu thụ one-shot claim trước reconciliation. Quota pause giữ ưu tiên và không bị receipt xóa.

Reconciliation one-shot đối chiếu exact intent hash, chỉ pending/unknown, source không còn running và không active task execution; expired lease cần explicit fencing. Receipt `applied` hoặc `not-applied` phải có approval/supervisor/evidence references hợp lệ. Receipt chỉ bổ sung lịch sử, không đổi outcome/pin/policy/claims/binding/quota hoặc tự thực thi action. Fingerprint vẫn consumed kể cả not-applied.

## Bằng chứng kiểm thử

Root bổ sung 11 cases: persistent payload-free receipts/reopen/replay, permission/preabort/missing-ledger, unknown/reconciliation, cancel/late completion, ack failure, SIGKILL trước effect/sau effect/sau ack, schema 11→12 thực sự tạo bảng mới, và managed core/journal completion/quota integration. Lượt developer-retest build/typecheck và 373/373 tests PASS trước khi thêm negative QA độc lập.

Kết quả cuối: developer và independent isolated QA đều build/typecheck PASS, TAP **383/383 PASS, 0 fail/cancel/skip** (362 baseline + 11 root + 10 QA mới). Chi tiết và source/evidence hashes nằm trong `QA-REPORT.md`, `results/verification.json`, `results/checkpoint.json`. Giữ nguyên các log FAIL/typecheck từ fixture ban đầu; không đổi log lịch sử thành PASS. QA dùng fresh source copy/build với installed dependency trees đã kiểm hash; không có cold npm ci/registry integrity proof mới. Không model/account/auth/network/command thật, không đọc credential stores.

## Rủi ro và giới hạn

- Trusted ledger/host policy/handlers và supervisor receipts là authority nội bộ, chưa signed approval hay OS process-termination proof. Supervisor phải thực sự dừng worker cũ trước khi xác nhận reconciliation; DB fencing không ngăn callback cũ đã chạy tiếp gây effect.
- Không bảo đảm external exactly-once. Crash trước effect và sau effect đều có thể để pending; phải kiểm tra artifact/service thật trước receipt, không suy từ trạng thái DB.
- File actions vẫn dùng private paths/FD checks của milestone trước, không phải OS sandbox, chưa loại bỏ mọi same-UID TOCTOU. Command/network chỉ callbacks tổng hợp; native capability và provider policy qualification vẫn gate riêng.
- Mất ack/close lỗi giữ gateway idle=false; không có reset tự động. Cần supervisor lifecycle xử lý instance cũ, không tạo gateway mới để bỏ qua unresolved evidence.
- Reads không phải effects và không có ledger reservation; vẫn cần explicit read host floor/tools. Merge luôn chặn. Không purge/retention hoặc credential backup mới.

Milestone này không đóng toàn bộ Phase 4. Bước tiếp là tổng hợp các acceptance/gate còn lại của Phase 4 để quyết định hạng mục kế tiếp; vendor mapping, OS/native qualification và approval authority còn tách riêng.
