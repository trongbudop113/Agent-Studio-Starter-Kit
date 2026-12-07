# Checkpoint — Durable host actions

Tiếp tục từ `phase4/host/results/checkpoint.json` trên `codex/phase-4-rule-engine`. Đọc PLAN, REPORT, QA-DESIGN, QA-REPORT và results/checkpoint.json trước khi sửa. Repository chưa có commit; không merge/deploy.

Schema 12 intents/outcomes/reconciliation immutable; commit trước effect, current lease/pin/tools guards, per-task permanent effect digest, unresolved admission/recovery fencing. Gateway phải inject ledger và yêu cầu durability khi cần; legacy memory-only vẫn được phân biệt rõ.

Không auto retry unknown hoặc not-applied. Supervisor thực sự dừng worker, kiểm tra effect, sau đó dùng exact-intent receipt; receipt không chứng minh OS termination và không bỏ quota/claims/policy. Native/merge giữ tắt, không Phase 5. Kết quả thực và provenance trong verification/checkpoint, predecessor giữ nguyên.
