# Checkpoint — Project/worktree registration

Ngày2026-11-29, Asia/Ho_Chi_Minh; branch codex/phase-6-development-studio. Nối phase6/desktop/results/checkpoint.json, giữ nguyên checkpoint/evidence506 lịch sử.

SCOPED PASS: immutable project/worktree directory registration trong schema18, current main root grants, canonical path/owner/mode/device/inode checks, project read DTO/UI và workflow read fencing. Registered project không thể downgrade legacy khi grant/path mất hiệu lực. Không đăng ký từ renderer, không đọc file contents hoặc tạo/xác minh Git worktree.

Developer và independent fresh-copy build/typecheck520/520PASS,0fail/cancel/skip; fresh desktop buildPASS, actual Electron10baseline+5project checksPASS. QA sparse DTO finding đã sửa; project error/loading source finding đã kiểm lại bằng Electron. Bảy ảnh cuối được QA mở xem, không blocker trong scope này.

Independent copy188sourcefiles và20installed dependency trees,1099regular files+14internal symlinks; before/after SHA/size/mode/link checks. Không coldnpmci hoặc publisher-signature/download claim mới. Mốc này không cài dependency hoặc truy cập mạng. Native/merge/provider thật tắt.

Evidence: results/developer/, results/developer-desktop-regression/, results/developer-runtime-retest/, results/qa-isolated/. QA verdict tại QA-REPORT.md và manifest results/qa-final/source-hashes.json. Current source/requirements/artifact hashes và predecessor link tại results/checkpoint.json; changed files/current snapshots tại results/changed-files.txt và results/source.diff. Repo unborn nên snapshot-as-additions không phải incremental predecessor diff.

Chưa wholePhase6: project management/task/operator UI và Git read/review vẫn còn. Directory registration không cấp OS execution permission, không owner authentication, Git integrity hoặc TOCTOU-proof filesystem capability. Native/credential/OS/release gates giữ riêng; không Phase7/deploy/merge.
