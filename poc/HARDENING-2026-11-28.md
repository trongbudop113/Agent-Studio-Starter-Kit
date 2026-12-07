# Phase 0 — credential isolation, checkpoint durability và Claude

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Nhánh `codex/phase-0-technical-poc`. **Gate tổng: BLOCKED; chưa bắt đầu Phase 1.** Quyền chuyển Phase 1 có điều kiện của owner vẫn được ghi nhận; điều kiện chưa thỏa vì phần Claude chưa được kiểm chứng kỹ thuật và QA tổng cuối chưa hoàn tất.

## Kế hoạch và phạm vi đã thực hiện

Đã đọc lại AGENTS.md, README, DECISIONS, TECHNICAL-POC và docs/prompts/rules/backlog. Không sửa baseline approved. Mọi code/evidence mới nằm trong `poc/`; workload và process crash chỉ chạy trên fixture dùng một lần. Không đọc/copy/log credential thật; không đụng các profile Codex test đã đăng nhập ở milestone trước. Không cài package/provider mới, merge/deploy hay xây UI/Provider SDK Phase 1.

Ba phần được xử lý riêng: (1) broker/worker dùng official sandbox với fixture; (2) durable checkpoint candidate và fault injection; (3) scope/policy gate Claude fail-closed, không tự chuyển sang API.

## Cách ly credential

Implementation: [credential-isolation.py](credential-isolation.py). Lệnh: `python3 poc/credential-isolation.py <evidence>`; chạy ngoài nested sandbox bằng escalation cho phép để kiểm tra enforcement macOS thực sự.

Probe dùng **`codex sandbox` chính thức**, profile mới với `:root=deny`, `:minimal=read`, deny broad tmp roots, chỉ workspace fixture được write và một file fixture được read, network disabled. Không có model call hoặc login. Broker launch bằng env allowlist và `env -i` cho worker, đóng FD; staging reject symlink/hardlink/special file trước execution. Chmod/profile riêng chỉ là phần phụ, không được coi là sandbox.

Developer và QA độc lập đều xác nhận **19 checks đạt**, worker exit 0:

- Own read/write và readonly read là positive controls.
- Foreign-profile, broker store, own-provider credential marker và fake Keychain file đều bị deny EPERM; không có token thật trong các file này.
- Traversal, symlink read, tạo hardlink tới foreign marker, foreign/readonly write bị deny EPERM. Imported aliases bị preflight từ chối; QA có thêm 5 case đối kháng độc lập gồm root symlink và FIFO.
- Process cháu đọc foreign marker cũng bị deny. Broker có env sentinel được seed và FD được đánh dấu inheritable; worker không nhận env provider/private, FD đóng với EBADF.
- TCP/Unix listeners reachable ở control nhưng worker connect bị deny EPERM.
- Public Mach service lookup `com.apple.securityd.xpc`: control 0, worker 1100. Đây chỉ là lookup service port, **không query hoặc read Keychain item**.

Lượt đầu dùng tên service không có positive control nên BLOCKED được giữ ở `dev/isolation-initial.json`; không đổi kết quả đó thành PASS. QA cũng phát hiện các test env/FD ban đầu còn yếu; đã bổ sung controls rồi chạy lại. Source hiện tại được ràng buộc hash trong evidence QA cuối.

Evidence chính: `results/hardening-2026-11-28/dev/isolation-final-v2.json`, `qa/isolation.json`, `qa/isolation-adversarial.json`. QA độc lập: [ISOLATION-AUDIT.md](results/hardening-2026-11-28/qa/ISOLATION-AUDIT.md).

**Verdict trong phạm vi PoC: PASS** cho kiến trúc trusted broker → untrusted worker qua official Codex sandbox đã đo. Không suy rộng thành mọi protocol/OS version, mọi IPC/endpoint hoặc Electron production đã an toàn. Provider/broker có quyền auth là trusted; không chạy workload untrusted trực tiếp trong process hoặc env đó. Staging/store phải ngoài write permission của worker. Actor cùng UID có quyền ngoài sandbox vẫn là threat; preflight đơn lẻ không giải quyết mọi TOCTOU.

Nguồn primary: [Permissions](https://learn.chatgpt.com/docs/permissions), [Sandbox](https://learn.chatgpt.com/docs/sandboxing). Profile áp dụng cho spawned commands; traffic dịch vụ của client, connector/browser và MCP là các boundary riêng. Không coi command network-deny là policy toàn bộ ứng dụng.

## Độ bền checkpoint

Implementation candidate: [durable-checkpoint.mjs](durable-checkpoint.mjs), worker [durable-worker.mjs](durable-worker.mjs), test [durable-checkpoint.test.mjs](durable-checkpoint.test.mjs).

Các thay đổi đã có bằng chứng:

1. Blob và manifest content-addressed, publish không overwrite, fsync file và thư mục trước khi row snapshot được commit. Giữ lịch sử manifest, không dùng một `manifest.json` mutable làm authority.
2. SQLite WAL, synchronous FULL, fullfsync/checkpoint_fullfsync; snapshot rows append-only qua API/trigger. DB quyết định snapshot nào committed; orphan/pending không tự trở thành checkpoint hợp lệ.
3. Pending cleanup và toàn bộ save dùng cùng SQLite writer transaction. Live writer không bị constructor thứ hai thu gom file đang ghi. Fencing token được kiểm trong transaction; stale writer, scope khác và sequence regression/conflict bị chặn.
4. Requirements artifact phải khớp `requirementsHash`. Restore kiểm schema/hash/row linkage và context đã pin; valid newer context mismatch dừng, không fallback qua quyết định mới.
5. Fallback khi corruption chỉ diễn ra khi caller opt-in, có danh sách publication bị loại. Backup export một snapshot đã validate và artifact của nó, không copy profile hoặc dữ liệu task khác.

Developer: **14 PASS / 0 FAIL**. QA độc lập: **14 PASS / 0 FAIL** và **6 case đối kháng PASS** sau sửa hai lỗi QA tìm được (pending cleanup race, requirements metadata/content mismatch).

Tám fault stage đều dùng process SIGKILL thật: artifact fsynced, artifact published, artifact directory fsynced, manifest fsynced, manifest published, manifest directory fsynced, DB trước commit và DB sau commit. Restart chỉ restore state đã committed, retry candidate an toàn và SQLite integrity check `ok`. Reconcile side effect qua fake provider/journal không chạy trùng; stale worker bị fence.

Evidence chính: `dev/durability-final.json`, `qa/durability.json`, `qa/durable-adversarial-final.json`; evidence trước sửa được giữ. QA: [DURABILITY-AUDIT.md](results/hardening-2026-11-28/qa/DURABILITY-AUDIT.md).

**Verdict: PASS cho process-crash/durability candidate đã thử.** SIGKILL và các syscall không phải physical power-cut test. Hash/SQLite trigger không chống attacker được phép sửa cả DB hoặc file. Store phải được OS bảo vệ khỏi worker. Legacy save/restore trong `harness.mjs` được giữ làm fixture lịch sử; chúng không tự được nâng cấp, không có migration production. Candidate mới là hướng implementation sau gate, không tuyên bố ứng dụng production đã dùng nó.

## Phạm vi tích hợp Claude

Đề xuất chi tiết: [CLAUDE-SCOPE-2026-11-28.md](CLAUDE-SCOPE-2026-11-28.md). Đã phân biệt native unmodified launcher, headless subscription orchestration, API/cloud và credential routing bị loại. Không sửa ADR-002/006; không bỏ blocker Claude khỏi TECHNICAL-POC để làm gate xanh.

`claude-scope.mjs` giữ adapter disabled/capabilities unavailable nếu thiếu bằng chứng. Bảy fixture tests đều PASS ở developer và có artifact chạy QA tại `qa/claude-scope.json`; chúng **không phải test Claude thật**. Kể cả facts fixture đầy đủ cũng chỉ trả ready-for-owner-review, không enable adapter chưa tồn tại.

Claude CLI hiện **NOT_INSTALLED**, auth/sandbox/lifecycle Claude chưa test. Phạm vi đã được soạn cụ thể nhưng chưa thể xác nhận automated integration. Native CLI headless có sẵn không tự giải quyết policy embedding của sản phẩm; bare mode không dùng subscription login. Nguồn chính thức và các điều kiện được ghi trong scope document.

BOOTSTRAP.md yêu cầu xin phép installation/real account tests. Owner đã cho phép Codex trước đó; lựa chọn cài/test Claude chưa được chốt rõ. Câu “tiếp tục” được áp dụng để hoàn thành công việc Phase 0 đã có quyền, không tự diễn giải thành quyền cài provider mới, dùng account Claude hoặc chấp nhận commercial terms thay owner.

**Verdict: policy scope/fail-closed fixture đã có; technical verification Claude BLOCKED.** API/cloud chỉ thực hiện khi owner phê duyệt riêng, không phải fallback quota/auth tự động.

## Kiểm tra bổ sung và regression

| Bộ kiểm tra | Developer | QA độc lập | Evidence |
|---|---|---|---|
| Legacy fake harness trên host | 21 PASS / 0 FAIL / 0 BLOCKED | Lượt host tổng mới chưa có xác nhận QA cuối | dev/legacy-host-regression.json |
| Durable checkpoint | 14 PASS / 0 FAIL | 14 PASS / 0 FAIL; adversarial 6 PASS | dev/durability-final.json; qa/durability.json; qa/durable-adversarial-final.json |
| Isolation | PASS, 19 checks, worker exit 0 | PASS, 19 checks; preflight 5 PASS | dev/isolation-final-v2.json; qa/isolation.json; qa/isolation-adversarial.json |
| Claude fail-closed fixtures | 7 PASS / 0 FAIL | Có artifact 7 PASS; review tổng chưa hoàn tất | dev/claude-scope.json; qa/claude-scope.json |
| Codex local RPC error controls | 3 PASS / 0 FAIL | Chưa QA độc lập | dev/codex-protocol-errors.json |

RPC controls dùng profile ephemeral chưa đăng nhập, xác nhận official App Server trả numeric error code cho method không tồn tại, params sai và thread không tồn tại; không gọi model/real account, không lưu raw message. Không thay thế mọi lỗi model/network hoặc rate limit. Quota vẫn chỉ simulate bằng fake.

Không cộng các check/case trùng thành số AC đã đạt. Exit 0 của một suite không cấp quyền chuyển phase.

## QA, gate và next step

Hai báo cáo QA độc lập durability/isolation đã hoàn tất. Lượt QA tổng tiếp theo bị chặn bởi **usage limit**; không tạo agent/account khác để né giới hạn và không gán kết luận độc lập cho primary agent. [QA index](QA-HARDENING-INDEX-2026-11-28.md) chỉ tổng hợp provenance của các báo cáo thật, không giả lập final sign-off.

So với báo cáo trước, isolation fixture và checkpoint candidate không còn blocker kỹ thuật chưa có bằng chứng trong các phạm vi đã thử. **Gate tổng vẫn BLOCKED** bởi Claude technical/policy integration cần hoàn tất trong scope được phép và QA gate tổng cuối còn thiếu. Quyền chuyển Phase 1 có điều kiện không bị yêu cầu xin lại; hiện điều kiện chưa đạt.

Bước cần owner chốt: có cho phép cài CLI Claude Code chính thức và thử account Claude test qua chính flow Anthropic hay giữ disabled? Phương án giữ Claude disabled không tự tương đương owner đã duyệt gate Codex-only. Nếu thay scope/gate, phải ghi nhận approval cụ thể trước sửa baseline.

Checkpoint mới ở `results/hardening-2026-11-28/checkpoint.json`, kèm hash baseline, source, diff và evidence. Không commit/merge/deploy, không đọc/copy credential thật, chưa Phase 1.
