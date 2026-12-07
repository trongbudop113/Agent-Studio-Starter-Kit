# Checkpoint Phase 3 — Memory/checkpoint/recovery headless candidate

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner approved Phase3 tại ADR012. Nhánh codex/phase-3-memory-recovery, repo unborn; không commit/merge/deploy. Previous checkpoint ../phase2/results/final-checkpoint.json giữ nguyên.

Đọc PLAN.md, REPORT.md, QA-REPORT.md và results/checkpoint.json. Đây là milestone đầu E04, chưa đóng toàn Phase3 hoặc Phase4. Immutable scoped context, byte-budget gate, fsynced artifacts/manifests trước DBindex, crash pending-hardlink reconciliation, structured readback và durable one-shot recovery claim có admission fences đã được kiểm.

Developer/QA/clean-copy checks và actual counts/hash ở results/. Source.diff snapshot file mới so rỗng do chưa initial Git HEAD; changed list so Phase2 checkpoint. Generated dist/node_modules không là source authority. Các FAIL/retest lịch sử giữ nguyên.

Chỉ fixture/disposable DB/process, không account/model/network/auth-store/control/token thực. Worker SIGKILL không là power-cut proof; trusted reconciliation không là OS supervisor/exactly-once effects. Retention/export/backup/native-session/readback orchestration còn ở Phase3. Real providers disabled, untrusted blocked, no Phase4/release approval.
