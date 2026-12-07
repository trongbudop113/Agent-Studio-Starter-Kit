> Cập nhật chốt: auth fencing đã có independent QA173 PASS, xem [AUTH-FENCING-QA.md](AUTH-FENCING-QA.md), [FINAL-REPORT.md](../FINAL-REPORT.md) và `../results/final-checkpoint.json`. Blocker reviewer trong nội dung dưới đã được giải quyết; checkpoint JSON cũ giữ nguyên lịch sử.

# Checkpoint — Phase 2 managed CLI hosts

Owner tiếp tục Phase2 trong scope ADR011; không Phase3. Đọc REPORT.md, POLICY.md, QA-REPORT.md và results/checkpoint.json. Checkpoint trước ../providers/results/checkpoint.json giữ nguyên. Nhánh codex/phase-2-registry, repo unborn; không commit/merge/deploy.

Host candidate kiểm executable/mode/hash/version/flags bằng empty probes; private canonical/disjoint profiles, startup discovery, host policy files và cross-instance lock. Claude native-shape status metadata được allowlist; Gemini identity unknown. Không cài/run provider CLI thật hoặc thử account/model/login, không auth-store/token read/copy/log.

Report/checkpoint ghi nguồn, hash source/evidence/requirements, tests actual và changed files; source.diff là snapshot untracked files so với rỗng. Dist/node_modules không là source authority. Scoped PASS không là real provider/policy/auth/isolation sign-off.

Cần operator proof cho stale file locks/quarantined unknown probe; không automatic unlock/rotation/API fallback. Native version/config/auth/identity/OS enforcement còn gate trước enablement. Bước tiếp là owner review và native verification khi được cho phép; giữ Phase2, không tự Phase3.

Trạng thái cuối: source managed-host đã có QA167 PASS; auth-fencing bổ sung sau đó có developer168 PASS nhưng còn chờ QA do reviewer usage limit. Checkpoint không đánh dấu milestone hoàn tất; đọc addendum QA và source-hash drift trước tiếp tục.
