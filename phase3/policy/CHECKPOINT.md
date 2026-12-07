# Checkpoint — Recovery trust policy

Owner tiếp theo, ADR012; branch codex/phase-3-memory-recovery. Đọc PLAN/REPORT/QA-REPORT và results/checkpoint.json. Previous ../native/results/checkpoint.json giữ nguyên; repo unborn, no commit/merge/deploy/Phase4.

Fix recover hardcoded trusted-fixture bằng source policy immutable ở SQLite schema8. Legacy missingpolicy ->untrustedfalse; không upgrade source trust hoặc inherit sandbox attestation. Fresh caller assertion + current sandbox required; coordinator preflights/rechecks source và passes frozen driverpolicy; journal atomic admission fences trust/capability.

Actual QA prefailure giữ nguyên; final counts/hashes/changedfiles/repro/independent QA trong checkpoint. Không OS/signed authority proof hoặc native provider qualification. Missing/unknown cleanup/claim vẫn failclosed; Phase3 mở, real providers chưa bật.
