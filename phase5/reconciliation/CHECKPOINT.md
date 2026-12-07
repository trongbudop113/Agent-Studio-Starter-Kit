# Checkpoint — Unlaunched operator reconciliation

Predecessor phase5/handoff/results/checkpoint.json456, schema16. Reviewable exact plan hash + trusted stop receipt, immutable tombstone/event/audit + new run revision; same work node/counters không đổi. Old reservation bị fence vĩnh viễn; explicit new plan mới được chạy, không auto retry.

Đọc PLAN/REPORT/QA-DESIGN/QA-REPORT và results/checkpoint.json trước tiếp tục. Core/operator race dùng writerTX; any admitted/terminal execution không phải unlaunched. Callback pending giữ canCloseJournal=false; late callback chỉ bookkeeping, không DB. Không reset root dedupe/quota/claims/policies hoặc approved memory.

Native/merge tắt, chưa authenticated operator console/scheduler/wholePhase5/Phase6/UI/release. Kết quả actual TAP/hash/provenance lưu riêng, lịch sử không overwrite.
