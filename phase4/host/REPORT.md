# Phase 4 — Host instructions và action gateway

Đã triển khai milestone headless trên branch `codex/phase-4-rule-engine`, tiếp nối checkpoint lifecycle. Phase 4 còn tiếp diễn; native vẫn tắt và chưa chuyển Phase 5.

## Kết quả kỹ thuật

`compileHostInstructions` xác minh effective pin/hash rồi tạo JSON envelope deterministic, immutable gồm scope, version hashes, instructions và permissions. Không ghi AGENTS.md/CLAUDE.md/GEMINI.md, chưa khẳng định tương thích định dạng instruction của CLI thật.

`RuleHostGateway` ràng buộc execution/project/task với pin đã admission. Gateway snapshot policy, allowlist và handlers trước khi chạy; thiếu `tools` hoặc `tools:none` chặn mọi action. Write, command và network cần đồng thời permission của rules và trusted host policy. Command chỉ nhận ID cấu hình sẵn, network chỉ nhận HTTPS URL canonical đúng origin allowlist. Merge luôn bị chặn đến khi có dịch vụ duyệt exact commit. Rules hiện chưa có read permission: read dùng trusted host policy riêng, mặc định deny, không suy ra từ instruction hoặc write permission.

File actions chỉ trong workspace private canonical, kiểm tra identity, owner/mode, links, protected filenames và giới hạn 256 KiB. Read dùng bounded descriptor; write chỉ tạo file mới bằng exclusive open, fsync, không overwrite. ID và effect fingerprint được giữ trong instance trước effect để chặn lặp, kể cả sau lỗi. Lỗi sau khi tạo file hoặc dispatch handler có outcome unknown; không tự retry/xóa file. Pending handler giữ idle=false đến khi settle. Đóng descriptor lỗi đặt cleanup-unconfirmed, chặn action tiếp theo và không xác nhận idle.

Integration test nối effective pin từ journal qua execution core vào gateway và JSONL child process tổng hợp; kiểm tra allowed write/completion và denied write/failure, pin persistence cùng cleanup. Không đăng ký hoặc bật adapter native.

## Kiểm thử và QA

Bằng chứng cuối cùng và số lượng test được ghi trong `results/verification.json` và `results/checkpoint.json`. Lượt QA độc lập ở `results/qa-isolated-final/check/` build/typecheck PASS, TAP 362/362 PASS, không fail/cancel/skip; focused gateway/integration/QA 21/21 PASS tại `results/focused-final.log`.

QA phát hiện hai lỗi thực: fsync thất bại sau tạo file bị báo như chưa có effect, và lỗi close có thể lộ exception thô. Đã sửa thành outcome unknown/redacted và sticky cleanup guard; QA fault injection xác nhận lại. Giữ nguyên log FAIL ban đầu. Các lượt typecheck lỗi fixture và timeout fixture chờ callback trước khi bật tools cũng được giữ; đã sửa fixture để explicit opt-in, actual property omission và fail-fast trước handler entry.

QA chạy source copy, fresh build/workspace links, đối chiếu hash của 126 source files và ba dependency trees đã cài. Không có cold npm ci hoặc kiểm chứng registry integrity mới; không truy cập network, tài khoản hoặc auth stores.

## Giới hạn, rủi ro và bước tiếp

- Đây là gateway host headless có kiểm thử tổng hợp, không phải OS sandbox; kiểm tra path không loại bỏ mọi race với tiến trình cùng UID. Native qualification vẫn là gate riêng.
- Command/network là trusted injected handlers trong tests, chưa chạy command/network thật. Handler triển khai sau phải kiểm soát subprocess, redirect, tài nguyên và cancellation; signal/idle không chứng minh effect từ xa đã rollback.
- Reservation chỉ trong một instance, chưa durable ledger hoặc exactly-once qua restart. Outcome unknown cần reconciliation trước retry.
- Protected filenames không phải bộ phát hiện mọi secret trong nội dung file. Không đọc credential thật trong milestone này.
- Chưa có signed approval authority, exact-commit merge service hoặc vendor-specific instruction mapping. Chưa đủ bằng chứng đóng toàn bộ Phase 4 hay bật native.

Bước tiếp: durable action ledger và reconciliation qua restart cho effect unknown, rồi QA crash/replay/cancel; giữ merge và native tắt cho đến gate tương ứng được xác minh.
