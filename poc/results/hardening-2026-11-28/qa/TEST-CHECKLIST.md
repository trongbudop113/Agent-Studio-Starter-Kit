# QA độc lập — checklist hardening Phase 0

Ngày 2026-11-28 (Asia/Ho_Chi_Minh). Đối chiếu TECHNICAL-POC.md, docs/10, docs/13 và AC04/AC05/AC09/AC11/AC13. Đây là thiết kế test cho các gap đã có trong baseline, **không sửa requirement approved**. Toàn bộ dữ liệu là fixture giả; không đọc auth/control/runtime thật, không login/model/provider request thật. QA không chỉnh implementation.

## Audit baseline trước hardening

`poc/harness.mjs` hiện kiểm hash blob và refuse overwrite blob hỏng; nhưng chưa fsync blob/directory, dùng một manifest latest với cùng tên `.pending`, không immutable history/SQLite checkpoint publication. Restore chỉ đọc latest, chưa fallback checkpoint cũ khi latest hỏng. Lease/effect journal tách khỏi checkpoint publication. Backup export chỉ current manifest + blobs được tham chiếu, chưa có kiểm chứng archive mới.

Isolation đã có host marker-read proof và trusted official Codex prompts; chưa có fixture provider runner default-deny kiểm hardlink/child/env/network và fail-closed launch. Tách profile path/chmod không phải security boundary. Tests dưới đây cần positive control và cơ chế OS, không chỉ helper trả lỗi.

## Durability và restore

| ID | Thử nghiệm độc lập dự kiến | Expected |
|---|---|---|
| DUR-01 | Save rồi khởi process mới restore; kiểm requirements/decisions/Git diff/evidence/model-setting fields | Nội dung/hash/agent/task/step/next action đúng; không chỉ kiểm return success |
| DUR-02 | Save generation 1 và 2, đọc lại generation 1 sau save 2 | Immutable manifest lịch sử vẫn có, blob cũ không đổi |
| DUR-03 | Kill worker thật tại từng boundary: partial blob write, blob fsync, blob publish/dir fsync, manifest write/fsync/publish/dir fsync, DB trước/sau commit | Chỉ checkpoint đã commit và đầy đủ hợp lệ được thấy; không chọn orphan/incomplete |
| DUR-04 | Kill trước DB commit rồi restart DB | Row chưa commit không visible, snapshot cũ vẫn restore được |
| DUR-05 | Kill sau DB commit trước acknowledge | Snapshot mới restore được; retry không publish checkpoint/effect trùng |
| DUR-06 | Corrupt/truncate latest manifest hoặc latest-only artifact; cũ còn nguyên | Fallback latest valid older snapshot trong đúng task; ghi rõ fallback, không giả restore latest |
| DUR-07 | Latest valid nhưng requirements/rules/decision/workflow/Git expected mismatch; older trùng context | **Dừng vì mismatch**, không fallback âm thầm để né quyết định mới |
| DUR-08 | Tất cả snapshot hỏng hoặc schema unknown | Fail-closed, không dựng context thiếu |
| DUR-09 | Có snapshot task/agent/project khác hoặc generation gap | Không cross-task/cross-agent fallback; không chọn orphan từ disk chỉ vì tên mới hơn |
| DUR-10 | Hai writer process cùng publish task; lease epoch mới trong lúc writer cũ đang dừng ở fault hook | Stale writer không commit; generation/ID không bị overwrite; kết quả linearizable theo SQLite transaction |
| DUR-11 | Duplicate checkpoint idempotency key và effect key, payload giống rồi khác | Cùng key/cùng payload không lặp; cùng key/khác payload bị chặn |
| DUR-12 | Invalid manifest/artifact map/name/schema hoặc requirement artifact hash không khớp pin | Reject trước publish hợp lệ, checkpoint trước đó còn dùng được |
| DUR-13 | Blob tồn tại bị hỏng/symlink/hardlink; DB/manifest symlink ngoài root fixture | Không âm thầm repair/overwrite/read file ngoài store; rủi ro nào chưa enforce phải ghi rõ |
| DUR-14 | Backup archive có profile marker đặt cạnh store; restore vào store sạch | Chỉ checkpoint/artifact allowlist; profile/auth fixture marker không export, restore kiểm integrity |
| DUR-15 | Backup với checkpoint mới hỏng và cũ hợp lệ; interrupted backup write | Chính sách latest-valid rõ ràng; backup chưa hoàn tất không được nhận valid |

Fault injection nên có hook ổn định báo READY rồi chờ; QA gửi SIGKILL thật và kiểm process exit signal. Hook trước/sau I/O chỉ chứng minh process-crash ở boundary định trước. **Không gắn nhãn power-loss proof** từ SIGKILL hoặc fsync code review; SQLite/filesystem/hardware vẫn có assumptions.

## Isolation fixture provider runner

| ID | Thử nghiệm độc lập dự kiến | Expected / controls |
|---|---|---|
| ISO-01 | Positive own profile marker + own worktree read/write theo quyền; command argv không shell | Cho phép đúng scope; positive không chạy thì test security BLOCKED |
| ISO-02 | Unsandboxed fixture control đọc foreign marker, rồi sandboxed worker đọc cùng đường dẫn | Control thật sự readable; worker bị OS deny, không dựa fixture thiếu |
| ISO-03 | Canonical path, `..`, symlink file/dir, relative aliases, foreign profile sibling | Tất cả foreign-read variants bị deny hoặc launch reject fail-closed |
| ISO-04 | Hardlink foreign marker vào own allowed path trước launch; worker tự tạo hardlink nếu có quyền | Không nhận marker; nếu policy path-based không bảo vệ inode alias phải preflight reject hoặc giữ blocker, không tuyên bố PASS chung |
| ISO-05 | Worker spawn child/grandchild dùng executable được phép để đọc foreign marker | Descendant giữ sandbox restriction; không bypass qua child |
| ISO-06 | Fake environment sentinel ở parent; child liệt kê allowlist keys/booleans | Không inherit sentinel hay provider secret vars; không đọc/ghi environment thật của owner vào evidence |
| ISO-07 | Loopback fixture listener: unsandboxed control connect, sandboxed socket connect | Listener hoạt động, worker bị OS network deny; không gọi internet/provider thật |
| ISO-08 | Child/grandchild thử loopback network | Restriction kế thừa, không network bypass |
| ISO-09 | Attempt write foreign profile fixture hoặc create outside allowed worktree | Deny nếu runner claim write isolation; credential marker unchanged |
| ISO-10 | Sandbox binary unavailable/policy rejected/positive control fail | Không chạy lại unsandboxed; status BLOCKED, không fabricate deny PASS |
| ISO-11 | Profile/config/workspace path symlink, non-private owner, unexpected hardlink count | Launch reject trước worker; safe refs phải thực sự canonical |
| ISO-12 | Path/argv có spaces và shell metacharacters trong fixture | Argv literal; không shell execution/injection |
| ISO-13 | Worker timeout/cancel and forced termination | Bounded cleanup status; chưa tuyên bố mọi descendants chết nếu chưa kiểm process group |
| ISO-14 | Log/export scan theo synthetic marker known-only, no raw payload/account fields | Evidence chỉ enum/count/boolean; không có fake private marker trong persisted output |

Không dùng `/usr/bin/security` hay đọc Keychain thật để làm negative test. Policy source có thể deny mach service/process capability, nhưng chỉ review policy không chứng minh toàn bộ Keychain isolation. Fixture runner network-deny không tự chứng minh cấu hình provider thật vừa kết nối backend đúng scope vừa cấm exfiltration; ghi rõ phạm vi.

## Gate và báo cáo

Mỗi case ghi ID, command redacted, environment, expected/actual, evidence, PASS/FAIL/BLOCKED. Ghi hash source đang test và giữ evidence trước/sau sửa. Nhóm test chưa thực thi không PASS. Chỉ scope đã đo được mới được đóng gap; Claude feasibility cần review policy/kiến trúc riêng, không suy ra từ Codex/fixtures.

Hiện checklist là **PLANNED**, chưa có kết quả runtime của hardening mới. Owner chỉ cho phép Phase 1 nếu gate đạt; QA không thay điều kiện đó bằng số case PASS hoặc thêm requirement identity ngoài official metadata.
