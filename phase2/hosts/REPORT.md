# Phase 2 — Managed Claude/Gemini CLI host candidate

Ngày 2026-11-28, Asia/Ho_Chi_Minh; nhánh codex/phase-2-registry. Tiếp scope ADR011 sau owner “tiếp tục”. Không Phase3. Mốc trước: phase2/providers/results/checkpoint.json (149 tests + scoped QA PASS), giữ nguyên evidence/report cũ.

## Đã triển khai

`ManagedCliHost` trong providers/headless cung cấp factory thực hiện HeadlessHost, nhận executable canonical + expected SHA/version, policy review reference và cấu hình profile. Không có auto-discovery/fallback binary hoặc default real host. Probe --version/--help chạy trong empty private home/workspace; exact version và required flags phải match, hash/mode/owner kiểm trước/sau probe và mỗi launch. Tên/version do CLI tự báo và entrypoint hash không là publisher signature hoặc proof dependency closure (đặc biệt CLI script/npm).

Profile homes/workspaces private/canonical, không overlap trong danh sách host. Workspace chặn links/hardlinks/special files, startup config/.env trong cây và metadata ancestor; không đọc auth stores. Host tạo policy JSON riêng trong .agent-studio-cli, kiểm hash/mode/type/owner và không overwrite file khác nội dung. Native CLI auth/config của owner không bị sửa hoặc copy. Partial/mismatched policy fail-closed.

Profile lock mkdir/inode phối hợp host instances trước policy file creation/check và subprocess. Lock giữ cho tới confirmed group close; stale lock không tự delete. Unknown probe closure giữ private temp probe root, không xóa khi worker chưa chắc đã dừng. Nếu operator không xác nhận được process thì không reset/quarantine-cleanup tự động.

Launch shell=false với fixed flags, prompt stdin, không inherited process.env. Synthetic parent API keys/Node options có negative fixture; không dùng secret thật. Chặn leading slash-command và whitespace-prefixed @ import để tránh CLI xử lý prompt như command/context import. Đây vẫn không phải OS boundary cho mọi input/native CLI behavior.

Claude command plan dùng documented restricted/safe-mode, disable builtin tools, strict empty MCP, host settings disable hooks, no permission prompts và no-session persistence. Không dùng bare mode để tự chuyển API auth. Gemini dùng explicit CLI home/system-settings/defaults paths, host config yêu cầu hooks/admin extensions/MCP/skills off, core tools sentinel allowlist. Các config/flag controls mới được kiểm argv/config qua fixture, chưa chứng minh vendor CLI thực sự áp dụng chúng. Enterprise managed policy hoặc transitive helpers vẫn cần review.

Composition từ trusted application (các giá trị executable/hash/version/profile và policyRef phải được review riêng):

```ts
const host = await ManagedCliHost.create(verifiedCliConfiguration);
const adapter = new ClaudeCodeAdapter({host, policy: 'verified'});
// Inject adapter vào provider registry; AccountManager vẫn kiểm binding/identity.
```

Không lấy verifiedCliConfiguration hoặc policy flag từ model/prompt để cấp quyền chạy.

## Status/auth và tích hợp

Claude status chạy chính native `auth status` trong configured home/workspace và cùng profile lock; stderr không decode/log. Chỉ trả status/authenticated/identityVerified; configDirectory phải khớp, loggedIn phải đúng boolean, exit code/authMethod phải nhất quán. claude.ai + email metadata có mặt là identity supported theo contract candidate, không persist email; missing identity vẫn false. Không đọc auth file/keychain trực tiếp. Invalid/partial metadata không suy ready. API/key-helper/thirdparty modes trả unknown; không tự thay phương thức auth/billing.

Gemini status là unknown/authenticated=false/identityVerified=false; không gọi model để đoán identity và không invented whoami command. Native official identity/status contract chưa được xác minh nên AccountManager vẫn từ chối managed binding. Gemini host lower-level launch được fixture kiểm stdin/config/JSONL qua adapter, không phải verified account integration. Gemini quota discriminator cũng giữ unsupported từ mốc trước.

Managed host không có custom login hoặc OAuth callback; adapter authenticate báo chưa configured, user native official login là bước kiểm chứng tương lai. Host.open là trusted low-level launcher, không phải account admission authority: application phải dùng AccountManager/provider policy gates và không gọi raw launcher để bỏ auth/billing requirements. Default registry real providers vẫn disabled, SDK sandbox null nên untrusted không chạy.

Claude fixture đi qua host native-shape status → AccountManager binding → adapter/core → SQLite audit metadata → local shutdown. AccountManager track cả profile dùng cho authenticate/status trước khi gọi provider, không chỉ profile đã execute. HeadlessAdapter.waitForIdle delegate thêm host attestation; ManagedCliHost kiểm active.lock còn tồn tại thì không xác nhận cleanup. Nhờ vậy status fail với unknown process closure không bị đổi thành safe shutdown dù operation row đã release. File lock attestation nói về workers do managed host quản lý, không chứng thực mọi native CLI khác ngoài application hoặc remote daemon.

CLI fixtures là executable script tạo mới trỏ Node fixture, không giả official Claude/Gemini binary hoặc account. Không model/network/login/installation; không đọc control/profile/auth thật.

## Kiểm thử, QA và findings

Developer tests: pinned version/hash/help flags, stdin/env/config, cross-instance lock, anonymous/invalid/partial status, API unknown, Gemini unknown, binary content/mode tamper, disjoint/private/canonical paths/startup configs, settings tamper, stale lock preservation, prompt/preabort, caller mutation và synthetic env isolation. Old 149 regression giữ chạy.

QA source review phát hiện ready status chưa yêu cầu loggedIn===true, unknown probe cleanup vẫn xóa temp root và profile policy kiểm trước lock có thể thấy partial file. Đã siết loggedIn/exit/authMethod checks, quarantine trên unknown close và lấy lock trước prepare; QA negative/retest ghi tại QA-REPORT.md. Các guard này được sửa trước negative execution, không giả có pre-fix runtime FAIL.

Riêng QA-H04 đã tái hiện runtime FAIL: escaped synthetic status descendant giữ pipe làm host giữ active.lock, nhưng adapter idle cũ vẫn true. Đã thêm host cleanup attestation và AccountManager auth/status profile tracking, rồi QA kiểm lại; giữ transcript/evidence provenance trong QA report. Không mô tả lỗi này thành chỉ source finding hoặc sửa log cũ thành PASS.

Evidence cuối: results/developer-final/, results/repro/, QA-REPORT.md và independent result directory ghi trong QA report. Counts/hash/source diff chốt tại results/checkpoint.json; không lấy git diff trống làm bằng chứng vì repo chưa có HEAD.

## Kết quả và trạng thái QA cuối

Developer cuối: build PASS, typecheck PASS, **168 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** tại `results/developer-auth-fence-final/`. Bản copy sạch cài dependency offline rồi chạy compiler/typecheck/tests có evidence tại `results/repro-auth-fence-final/`.

QA độc lập: **167 tests PASS**, build/typecheck PASS tại `results/qa-managed-account-final/`, gồm H04 đã tái kiểm qua actual host/adapter/manager. Sau đó Developer thêm auth fencing khi provider lookup còn await: kiểm lại closing/account revision/exact reservation trước native authenticate/status và sau authenticate. Test mới xác nhận zero auth/status calls nếu recovery/shutdown xảy ra trước lookup hoàn tất. Tổng mới gồm 149 regression + 13 managed-host developer cases + 1 lifecycle fencing case + 5 QA cases.

**Thay đổi auth fencing cuối còn chờ independent QA.** Reviewer báo usage limit khi nhận follow-up; không đổi reviewer/account để né giới hạn. Report QA167/source hash được giữ nguyên. `packages/account-manager/src/index.ts` mới khác reviewed hash; testcase bổ sung nằm trong `tests/lifecycle.test.ts`. Không gán sign-off167 cho source168 hoặc tuyên bố toàn mốc đã đóng. Addendum do Developer tại cuối QA-REPORT.md phân biệt trạng thái này.

Không cần test account thật để hoàn tất checks offline. Phiên bản Node v24.22.3/macOS arm64; cài sạch dùng pinned npm ci --offline --ignore-scripts với config rỗng, không secret/user config. Checkpoint lưu actual source/evidence hashes, drift so reviewed hashes và blocker cuối.

## Giới hạn và bước tiếp

Real Claude/Gemini vẫn BLOCKED: chưa installed/vendor-verified CLI, native auth/profile/keychain isolation, effective settings/tool enforcement và account/deployment-specific policy evidence. Status/config fixture không giải quyết gate này; không tự cài hoặc thử account, không API billing. Gemini managed account admission còn unsupported identity. Stale file lock/quarantined probe có thể cần operator supervised cleanup riêng; account-operation recovery không tự xóa file locks.

Host checks là trusted application boundary, còn TOCTOU với same-UID actor và không bảo đảm mọi daemon chủ động tách session. Profile disjointness chỉ trong cấu hình host; không global filesystem registry của mọi host/process. Binary hash là entrypoint pin, không code-signature/runtime closure. Busy filesystem/probe work và UI responsiveness chưa đo; UI/IPC/Phase3/release không thuộc mốc này.

Bước đầu: cùng reviewer kiểm auth fencing cuối và rerun suite khi khả dụng, rồi owner review kết quả scoped. Sau đó mới kiểm chứng exact native installations/accounts/settings/isolation khi được cho phép để bật provider; không suy PASS fixture thành real enablement hoặc quyền Phase3/merge/deploy.
