# Phase 4 — Durable action ledger

Tiếp nối host/results/checkpoint.json, owner tiếp tục Phase 4. Native và merge giữ tắt, không Phase 5 hoặc provider/account/network/command thật.

Schema 12: immutable action intent, outcome và reconciliation receipts. Reservation commit trước privileged effect; execution/pin/lease được đối chiếu trong transaction. Fingerprint payload bỏ execution/action IDs, unique trong project/task để chống replay qua restart và execution mới; không lưu path, text, URL hoặc output vào ledger. Reads không có side effect nên không nằm trong ledger.

Gateway nhận trusted injected ledger, tùy chọn yêu cầu durability để fail closed khi thiếu. Legacy gateway vẫn chỉ in-memory và không được gọi là durable. Pending/unknown intent chặn admission execution mới và privileged action mới. Hoàn tất outcome chỉ từ lease còn hiệu lực, chưa reconciliation. Reconciliation ràng buộc exact intent hash, source đã fence/no active task, approval/supervisor/evidence refs; đây là trusted host assertions, chưa signed authority hoặc proof tiến trình thật đã dừng.

Không auto retry kể cả receipt not-applied: fingerprint vẫn consumed. Không suy unknown thành success; không replay payload sau crash. Test crash thực bằng child termination ở trước/sau effect, reopen DB, concurrent reservation, stale completion, wrong scope/pin, cancel/expired lease và reconciliation. Independent QA isolated source build với hash-verified installed dependencies, không cold npm ci.
