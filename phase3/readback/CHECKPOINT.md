# Checkpoint — Phase 3 readback/token budget

Đọc PLAN.md, REPORT.md, QA-REPORT.md và results/checkpoint.json. Previous ../backup/results/checkpoint.json giữ nguyên. Owner cho tiếp Phase 3, không Phase 4.

RecoveryCoordinator cung cấp trusted injected counter/driver orchestration, frozen budget/output reserve, strict readback, bounded deadline/cancel/cleanup, durable one-shot proof và actual prompt-hash admission fence. DB schema6 migration giữ claims cũ. Legacy byte recovery vẫn tồn tại; không tuyên bố mọi recover đã tokenizer-enforced.

Actual native tokenizer/model/output/no-tools enforcement chưa được enable hoặc chứng minh; deterministic fixture byte units chỉ để kiểm logic. Cleanup false giữ fail-closed, unconsumed claim không tự retry/reset. Không credential/provider account/model thật, commit/merge/deploy. Checkpoint ghi source/test/evidence hashes; historical FAIL logs được giữ. Milestone không đóng toàn Phase 3.
