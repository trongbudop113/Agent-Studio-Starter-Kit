# Checkpoint — Phase 3 backup/retention inspection milestone

Owner tiếp tục Phase3 scope ADR012; branch codex/phase-3-memory-recovery. Đọc PLAN.md, REPORT.md, QA-REPORT.md và results/checkpoint.json; previous ../results/checkpoint.json không sửa. Đây không đóng toàn Phase3 hoặc bắt đầuPhase4.

Export selected/checksummed artifact JSON + source manifest, external expected digest và scope required; no recursive DB/profile/auth copy. Restore new private directory inspection-only, no execution index/claim/account import/reset. Retention approved plan archive metadata giữ latestN/allclaimed, không physicaldelete hoặc reclaimstorage.

QA canonicalization FAIL/retest và clean-copy fixture portability FAIL/retest được giữ trong results/; không biến log FAIL thànhPASS. Final hashes/counts/QA verification ở checkpoint. Source.diff là snapshot mới so rỗng do repo unborn; changed list từ previous checkpoint; dist/node_modules không là source authority.

Các limits: checksum không là authenticity/signature, text do caller có thể chứasecret tự nhập không universal scanner, readOnly semanticinspection chứ khôngmode0444. No liveadoption/OSsupervisor/physicalpowerlossproof/destructivepurge. Realprovidersdisabled, noaccounts/model/network/auth/control/token thực, no commit/merge/deploy/Phase4. Bước tiếp Phase3: trusted readback/tokenbudget orchestration và authority cho liveadoption riêng.
