# Phase 6 — Bounded plaintext content diff

Tiếp tục checkpoint583; chỉ source review đã được owner yêu cầu trong Phase6. Các extension role skills/office dashboard/solo vẫn hoãn. Native provider/merge tắt.

1. Fixed git-diff/runId/path request: path phải từ exact verified comparison, không renderer OID/base/project/filesystem path. Main giữ current proposal/root/revision fences.
2. Descriptor reader acquisition session dùng chung budgets/pre-post checks cho tree và selected regular-file blob OIDs. Kiểm SHA1/type/size, không follow symlink/gitlink/untracked/workingtree/auth paths.
3. Chỉ allowlisted UTF8 text,≤32KiB/side,400lines/side,160000LCS cells,800rows và64KiBUTF8 toànDTO. Chặn whole file khi unsupported/binary/known-sensitive-content/limit; không xuất patch một phần.
4. Line DTO có exact old/new number và endings lf/crlf/none, phân biệt absent với empty, giữ mode-only/newline changes. Shared text policy và reconstruction checks ở engine lẫn bridge.
5. UI plaintext, click verified path, generation fencing và clear stale content on refresh/root/revision. Independent reconstruction/negative/real object/Electron QA/checkpoint. Không coi blob checksum là artifact/test/owner/merge approval.
