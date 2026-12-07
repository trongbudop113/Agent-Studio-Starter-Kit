# Checkpoint — Phase 2 provider candidates và lifecycle

Owner chọn tiếp Phase2 stale auth/lifecycle sau yêu cầu Claude/Gemini; ADR011. Không Phase3. Đọc REPORT.md, POLICY.md và QA-REPORT.md; chỉ mục mới ở results/checkpoint.json, previous checkpoint ../results/checkpoint.json.

Source gồm shared/provider JSONL candidates và trusted-host injection, optional local waitForIdle, managed shutdown có local/DB pending counts và DBschema3 recovery receipts với CAS/status invalidation. Real providers disabled; chưa managed official launcher/auth/identity cho Claude/Gemini, không CLI/account/model tests hoặc API billing. Untrusted vẫn bị core chặn.

Receipt/supervisor refs đến từ trusted application, chưa UI/OS supervisor/approval authority. Không tự xóa stale lock hay gỡ quota; không gọi safe-close khi còn callback có thể chạm DB. Process/group closure không phải remote acknowledgement/rollback.

Checkpoint lưu hash source/test/docs/evidence và requirements/decisions, test counts actual, blockers và next step. Repo unborn nên source.diff là snapshot file mới so với rỗng, không dùng git diff trống làm proof; changed list so checkpoint Phase2 trước. Không commit/merge/deploy; generated dist/node_modules không là source authority.
