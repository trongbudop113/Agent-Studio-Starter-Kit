# QA độc lập — Managed CLI host candidate Phase 2

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Scope tiếp tục Phase 2 theo ADR-011; không Phase 3. Cùng reviewer/account, không đổi để né quota. QA đọc source, chạy compiler/typecheck/regression và thêm `tests/qa-managed-cli.test.ts`; không sửa implementation hoặc checkpoint/báo cáo lịch sử.

**Không cài/chạy CLI provider thật, không login/model/network, không đọc auth/control/profile thật.** Executables là script fixture mới trỏ Node; native-shape status/email là dữ liệu giả. Negative cleanup tạo descendant Node giả có PID riêng và được supervisor test dừng, không thao tác process/account của owner.

## Kết quả độc lập

| Command/lượt | Expected | Actual | Evidence |
|---|---|---|---|
| `node scripts/check.mjs phase2/hosts/results/qa` | Host/regression + ba QA negatives đầu đạt | Build/typecheck PASS; **165 tests, 0 FAIL**, trước H04/H05 | results/qa/summary.json và logs |
| Direct QA host tests sau thêm H04 | Không false idle khi native status không confirm cleanup | **3 PASS, 1 FAIL** ở H04 | results/qa/status-cleanup-prefixed-observation.json, transcript tool output d0c828 |
| `node scripts/check.mjs phase2/hosts/results/qa-final` | Sau idle propagation/status tracking fixes | PASS; **167 tests, 0 FAIL**, trước enhancement H04 qua actual manager | results/qa-final/summary.json và logs |
| `node scripts/check.mjs phase2/hosts/results/qa-managed-account-final` | Source cuối + H04 actual-host/manager cleanup boundary | **Build PASS, typecheck PASS, 167 tests PASS / 0 FAIL**, exit 0 | results/qa-managed-account-final/summary.json, build.log, typecheck.log, tests.log |

Environment Node v24.22.3, macOS arm64. Final source/test/lockfile/plan/policy/evidence hashes tại `results/qa-managed-account-final/source-hashes.json`. Tổng 167 có regression trước, không phải 167 provider verifications mới hay số AC đã đạt. Observation JSON ghi đúng failed tool run, không dựng lại TAP log pre-fix.

## Probe, launch và profile guards

Đã review ManagedCliHost, shared JSONL transport/parser, AccountManager status/lifecycle và fixture helper. Host snapshot options/profile paths trước async probes; checks canonical/private/disjoint directories, binary mode/owner/link/content SHA và exact version/help flags qua home/cwd mới rỗng. API nhận executable/hash đã được trusted caller chọn; hash không tự chứng minh vendor publisher hoặc transitive dependencies.

Tests thực thi script fixture thật kiểm stdin/env/settings, constructor option mutation, missing version/flags, byte/mode tamper, path overlap/symlink/shared permissions, startup discovery, policy file tamper, stale lock preservation, prompt command/import denial và cross-instance profile lock. Lock được lấy **trước** policy prepare/write/check và chỉ release sau confirmed process-group close. Không tự xóa stale lock theo thời gian.

QA source review đã dẫn tới strict loggedIn status, probe quarantine và lock-before-prepare fixes trước ba negative cases đầu; không có pre-fix runtime FAIL do QA thu được cho các điểm đó.

| QA case | Expected | Actual cuối |
|---|---|---|
| QA-H01 | Missing/non-boolean loggedIn không thành ready dù authMethod/email/configDirectory giống native shape | PASS cho undefined/string/number; anonymous authenticated/identity false |
| QA-H02 | Busy profile bị chặn trước policy read/write; sau close mới lộ policy tamper | PASS: busy trước, policy-denied sau; không tự repair |
| QA-H03 | Probe leader thoát nhưng descendant còn giữ pipe thì không xóa private probe root | PASS: constructor bị chặn, root quarantine còn tồn tại; test supervisor chỉ cleanup fixture sau stopped confirmation |

Quarantine còn cần operator/supervisor flow để đối chiếu process và dọn an toàn; generic error không phải sản phẩm quản lý mọi orphan. Probe directories chứa config fixture rỗng, không credential của owner. Permission/file checks và command flags chưa là OS sandbox hoặc proof mọi hook/plugin/context source đã bị vô hiệu ở native CLI thật.

## Status và cleanup qua adapter/manager

Claude metadata chỉ ready khi exit/authMethod/configDirectory/loggedIn nhất quán; identity boolean từ supported email field, không persist email hoặc đọc auth store trực tiếp. API/third-party mode không được bật ngầm; no-identity không đủ managed binding. Gemini status vẫn unknown, không suy auth từ home/version/exit code hoặc tạo whoami giả. Native login chưa được host tự động triển khai; user cần flow chính thức ngoài candidate, không token injection.

**H04 là implementation gap được QA tái hiện:** native status process cleanup không confirm nên host giữ active.lock, nhưng adapter cũ xóa memory admission và báo idle=true. Source đã sửa optional host idle attestation, adapter delegation và tracking auth/status profile ở AccountManager, không chỉ execution profile.

- H04 retest dùng actual ManagedCliHost + ClaudeAdapter + AccountManager với escaped **synthetic** status descendant. Host lock còn, status thất bại; adapter idle=false. Manager refresh failure đã release DB reservation và mọi local callback settle, nhưng providerCleanupConfirmed/canCloseJournal vẫn false nhờ native profile tracking.
- H05 dùng host mock không có resource để cô lập cùng boundary: status failure không làm manager quên cleanup attestation. Pending DB/local đều 0 vẫn không tự biến unknown provider cleanup thành safe-close.

Các fixture connection được dọn khi test biết chắc không có late DB callback và descendant chưa từng nhận DB path; không dùng cleanup testcase làm ví dụ cho phép app đóng journal production khi report false. Stale file lock giữ nguyên unknown, không giả operator recovery đã hoàn tất.

## Giới hạn và gate

Đã đọc POLICY.md như source research/thiết kế có điều kiện, không tự xác nhận publisher signature, account-specific terms hay billing. Không có vendor CLI thực tế/flags/version/settings enforcement/native keychain/auth/profile isolation verification từ QA này; Node fixture help/hash không được gọi là official verification.

- Wrapper entry hash không pin runtime/transitive package graph hoặc chống mọi TOCTOU actor cùng UID; version/help có thể do executable giả tự báo. Chính vì vậy real gate vẫn cần provenance/enforcement riêng.
- Host-owned settings hash không chứng minh CLI đã áp dụng đúng merge/precedence, hooks/MCP/extensions/tools policies. Parser phát hiện tool sau event không rollback tool. SDK sandbox vẫn null và core chặn untrusted.
- Same-profile mkdir/inode lock và idle attestation là local discipline, không remote acknowledgement. Unknown/stale lock/probe cần trusted supervisor xác nhận, không auto-delete/rotation/retry hoặc gỡ quota.
- AccountManager canClose nói về journal connection/lifecycle do manager sở hữu; không global shutdown mọi component. UI/IPC ACL, native session persistence/memory/workflow Phase 3 không được sign-off.

## Verdict scoped

**PASS cho managed CLI host candidate và synthetic integration/status/cleanup boundaries đã kiểm, 167 tests cuối không có FAIL.** H04 đã được tái kiểm tra sau sửa; không còn source finding chưa xử lý trong scope cuối. Real Claude/Gemini enablement vẫn **BLOCKED**; không invented account verification, không native login/model run, production-ready, merge/deploy hoặc quyền chuyển Phase 3. Historical evidence/report giữ nguyên.

## Addendum của Developer — source sau independent QA167

Phần QA độc lập phía trên được giữ nguyên theo source hashes của reviewer. Sau sign-off167, Developer bổ sung kiểm lại closing/account revision/reservation trong AccountManager#sync sau async provider lookup và sau authenticate; thêm test `recovery or shutdown fences auth not yet launched during asynchronous provider lookup` tại tests/lifecycle.test.ts.

Developer build/typecheck168tests PASS tại results/developer-auth-fence-final/. Follow-up gửi cùng reviewer nhưng agent báo usage limit, chưa có review hoặc test độc lập cho guard cuối. Không dùng QA167 làm sign-off toàn source mới, không đổi account/reviewer để né giới hạn. Checkpoint ghi drift rõ ràng. Cần independent review/retest riêng thay đổi này trước khi đóng milestone; đây là availability blocker, không phải test failure hoặc automatic approval rejection mới.
