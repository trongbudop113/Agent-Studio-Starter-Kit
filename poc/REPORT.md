# Báo cáo Phase 0 — Technical Proof of Concept

> Chuyển giai đoạn theo owner ngày 2026-11-28: đã duyệt bắt đầu Phase 1 và hoãn kiểm thử Claude vì chưa có account (ADR-009). Xem [Phase 1](../phase1/REPORT.md). Các trạng thái BLOCKED phía dưới vẫn là kết quả lịch sử PoC, không được sửa thành PASS và không hủy quyền chuyển phase owner vừa cấp.

> Mới nhất: [hardening credential isolation/checkpoint/Claude ngày 2026-11-28](HARDENING-2026-11-28.md). Hai candidate isolation và checkpoint đã qua QA độc lập trong phạm vi PoC. Claude chưa cài/kiểm chứng; final gate QA còn pending. Phase 1 chưa bắt đầu. Các báo cáo phía dưới là lịch sử từng lượt, không thay cho trạng thái mới nhất.

> Kết quả mới nhất: [kiểm chứng Codex thật ngày 2026-11-28](OFFICIAL-CODEX-2026-11-28.md). Owner đã cho phép account test; ba official login, identity metadata, stream/concurrency, resume/cancel và logout isolation đã có evidence trong phạm vi nêu. Gate Phase 0 vẫn BLOCKED vì các khoảng trống khác; không dùng lý do thiếu quyền account của báo cáo lịch sử làm trạng thái hiện tại.

> Cập nhật 2026-11-28: xem [rà soát mới](RECHECK-2026-11-28.md) và [QA mới](QA-RECHECK-2026-11-28.md). Owner đã cho phép chuyển Phase 1 nếu gate đạt; hiện điều kiện chưa thỏa. Nội dung dưới là bằng chứng lịch sử ngày 2026-11-27; kết quả và exit code của mã hiện tại nằm trong báo cáo mới.

Ngày 2026-11-27, múi giờ Asia/Ho_Chi_Minh. **Verdict: BLOCKED tại gate Phase 0; chưa đủ bằng chứng phê duyệt Technical PoC. Không triển khai Phase 1.**

## Kế hoạch và phạm vi đã thực hiện

Đã đọc toàn bộ tài liệu owner yêu cầu, đối chiếu AC01–AC13 trong [PLAN.md](PLAN.md). Mọi file mới nằm trong `poc/`, nhánh `codex/phase-0-technical-poc`. Baseline repo chưa có commit; không stage/commit tài liệu owner, không merge/deploy. Mọi workload chạy trên Git repository dùng một lần trong thư mục tạm, chỉ dùng dữ liệu giả. Không cài dependency và không dùng account/credential thật. Owner chỉ cho phép đọc tài liệu chính thức trên mạng.

Harness Node.js tối thiểu gồm registry độc lập provider/account/role/agent, fake adapter, capability checks, event stream, cancellation/errors/quota pause, guard approval, checkpoint và journal SQLite cho lease/idempotency. Node chuẩn hỗ trợ SQLite sẵn; chưa xây Electron/React, package SDK production, migration production hoặc XState engine. Baseline ADR-001–008 được giữ nguyên.

## Phát hiện kỹ thuật

- Môi trường: macOS 26.3 arm64, Node v24.22.3, Python 3.9.6, Git 2.50.1; Codex `0.171.0-alpha.13.2`. Chưa có Claude CLI, npm, tsc. Chi tiết ở [environment.json](results/environment.json).
- Codex help có official login, config, JSON stream trong exec và resume; schema App Server sinh thành công, chứa các method cần thiết. Ba status probe chạy đồng thời trên profile rỗng đều “Not logged in”. Chưa xác minh identity/account, logout isolation hoặc ba run model đồng thời. Xem [probe profile](results/empty-profile-probes.json) và [schema probe](results/codex-schema-probe.json).
- Kiến trúc candidate: adapter Codex dùng official App Server stdio và managed login, capability dựa trên schema/version + runtime; CLI exec JSON là lựa chọn hẹp hơn cho batch. Cả hai chưa được bật để chạy model thật. Tham chiếu, ngày kiểm tra và nhận định policy nằm trong [provider-policy.md](results/provider-policy.md).
- Fake provider cho phép thêm Designer bằng dữ liệu, giữ snapshot workflow cũ; agent UUID không đổi khi rebind được approval và không có lease active. Quota dẫn đến pause, giữ nguyên account, không rotation.
- Worker được kill bằng SIGKILL sau khi effect thứ hai đã commit nhưng checkpoint còn ghi pending. Worker mới fence epoch cũ, kiểm tra hash/context/Git fixture, nhận readback từ fake fixture và reconcile journal. Hai effect tồn tại đúng một lần. Đây là bằng chứng về logic fixture, chưa chứng minh mọi external side effect hoặc model thật hiểu đúng context.
- Path helper chặn traversal/symlink trong bài thử; marker profile khác vẫn đọc được nếu không có OS sandbox. `sandbox-exec` thất bại ngay cả positive control với `sandbox_apply: Operation not permitted`. Không kết luận isolation đã đạt.

## Kết quả kiểm thử

Lệnh tái lập: `node poc/test.mjs`. Không cần cài package; cần Node hỗ trợ `node:sqlite`, Git và macOS cho probe sandbox. Mỗi lần chạy tạo repo fixture mới, có thể ghi đè evidence mặc định; QA dùng đường dẫn evidence riêng. **Bản chạy developer cuối: 17 PASS, 0 FAIL, 1 BLOCKED**; exit 0 chỉ có nghĩa không có assertion FAIL, không đồng nghĩa gate đạt. Chi tiết expected/actual/môi trường/thời gian: [tests.json](results/tests.json).

| Test / AC | Kỳ vọng | Thực tế | Trạng thái | Evidence |
|---|---|---|---|---|
| P02 / AC02 | Designer added dynamically; active workflow snapshot stays pinned | Designer registered; old workflow role list/version unchanged | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P03 / AC03 | Stable agent UUID/history, rebind needs approval and no active lease | Two historical bindings, one active; UUID stable | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P06 / AC06 | Fake stream ordered; unsupported nativeResume/usage fail closed; errors explicit | started/message/completed with sequence 1,2,3; error→failed; unsupported rejected | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P06C / AC06 | Cancel after started yields cancelled without completed | Cancellation observed between started and message | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P10 / AC10 | Rate limit pauses, retains binding and retry-after; quota rebind denied | paused_quota; retryAfter=60; fake-b retained; no rotation | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P10T / AC10 | Provider completed after quota cannot override pause | Terminal quota error stops consumption; later completed ignored | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P07 / AC07 | Three QA failures pause for owner | development, development, paused_owner | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P08 / AC08 | Merge denied absent or wrong hash approval | Exact hash guard exercised; no merge executed | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P04 / AC04 | Kill worker after committed effect, fresh worker recovers without duplicate | SIGKILL confirmed; new execution epoch=2; pending step-2 reconciled, not inserted twice | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P04F / AC04 | Stale worker epoch and effect content mismatch rejected transactionally | Stale write and inconsistent replay rejected; effects count remains 2 | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P05 / AC05 | Pinned requirements/rules/decisions and structured readback mismatch block | All pinned context fields and all readback fields checked; mismatches rejected | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P04I / AC04 | Incomplete writes ignored; corrupt manifest/artifact rejected | Pending write ignored; corrupt artifact/manifest both blocked | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P05S / AC05 | Incomplete manifest rejected even with valid checksum and empty expected context | Valid checksum cannot bypass required manifest fields | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P04G / AC04 | Changed Git working tree blocks fresh worker restore | Altered fixture diff rejected before provider run/effect replay | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P11 / AC11 | Backup allowlist excludes profile marker; restore validates | Only manifest and referenced artifacts exported; marker excluded; restore succeeded | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P09P / AC09 | Canonical path denies traversal and symlink to other profile | Traversal and symlink denied by helper; not a sandbox security claim | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P09L / AC09 | Audit allowlist discards arbitrary provider payload and synthetic sensitive fields | Arbitrary message text/nested payload dropped; not a universal secret detector | PASS | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |
| P09S / AC09 | Actual sandbox permits own marker and denies other-profile read | BLOCKED: sandbox positive control could not execute: sandbox-exec: sandbox_apply: Operation not permitted | BLOCKED | results/tests.json; recovery-evidence.json nếu P04; sandbox-evidence.json nếu P09S |

Các probe bổ sung và bài thử chưa thực hiện:

| ID / AC | Lệnh / cách thực hiện | Kỳ vọng | Thực tế | Evidence | Trạng thái |
|---|---|---|---|---|---|
| P01E / AC01 | `CODEX_HOME=<empty> codex login status`, ba process đồng thời | Profile rỗng không authenticated | Ba exit 1, Not logged in | results/empty-profile-probes.json | PASS chỉ cho probe rỗng |
| P01 / AC01 | Login chính thức, ba identity test, logout một profile, kiểm tra hai profile còn lại | Account độc lập, logout scoped | Chưa chạy theo quyền owner | results/empty-profile-probes.json (không thay cho test thật) | BLOCKED |
| P06S / AC06 | `codex app-server generate-json-schema --out <temp>` | Có method cần thiết | Exit 0; 331 schema files; 8 method tìm thấy | results/codex-schema-probe.json | PASS cho static schema |
| P06R / AC06 | Official runtime stream/cancel/errors/resume với account test | Lifecycle thật được quan sát | Chưa chạy theo quyền owner | results/codex-*-help.txt | BLOCKED |
| P09R / AC09 | Provider worker bị cấm đọc profile khác/Keychain/network trái phép | Enforce từ OS/process | Sandbox positive control không khởi tạo; integration chưa xây | results/sandbox-evidence.json | BLOCKED |
| P12 / AC12 | Đối chiếu policy + chạy official Claude tích hợp được phép | Quyền và kỹ thuật đều xác minh | Tài liệu có điều kiện; chưa giải quyết quyền cho kiến trúc này; CLI chưa cài | results/provider-policy.md | BLOCKED |
| P13 / AC13 | Tổng hợp toàn bộ mandatory checks | Tất cả đạt trước release/gate | Còn mandatory BLOCKED | REPORT.md, QA-REPORT.md | BLOCKED |

## QA độc lập

Reviewer độc lập theo AGENTS.md và backlog/SPRINT-PLAN.md kiểm tra source, chạy lại harness và thử trường hợp đối kháng. Báo cáo cuối tại [QA-REPORT.md](QA-REPORT.md); evidence riêng trong `results/qa/`. Các phát hiện ban đầu về manifest thiếu trường, Git pin, terminal quota và metadata đã dẫn đến sửa harness và thêm regression. QA chạy lại cuối: **17 PASS, 0 FAIL, 1 BLOCKED**; thêm **4 PASS, 0 FAIL** cho bộ đối kháng riêng. Không cộng số test thành số AC đạt. QA giữ verdict gate BLOCKED.

## Rủi ro và giới hạn còn lại

1. AC01, runtime provider thật và credential isolation chưa đạt; không chạy workload không tin cậy. Tách CODEX_HOME/chmod/rule prompt không thay thế sandbox. Root process hiện có thể truy cập marker cùng UID.
2. Alpha CLI và protocol có thể thay đổi; cần pin version, negotiate capabilities và test contract khi cập nhật. CLI trên máy không bảo đảm khớp mọi trang tài liệu mới.
3. Checkpoint dùng write + rename, chưa fsync artifact/directory hoặc transaction manifest trong DB. Chỉ test worker SIGKILL và incomplete file giả lập, chưa chứng minh power-loss durability. SHA-256 phát hiện lỗi nội dung, không xác thực chống attacker viết lại cả manifest.
4. Registry/workflow/approval guard là PoC trong memory, không có service ACL, IPC hay immutable production storage. Merge guard chỉ thử predicate; không phải quyền OS cấm merge. Git recovery chỉ đối chiếu fixture `sample.txt`, chưa reconcile toàn bộ repo/external hệ thống.
5. Path helper có TOCTOU; backup allowlist chỉ được chứng minh trên fixture checkpoint. Audit bỏ message payload và kiểm tra kiểu metadata; chưa phải cơ chế phát hiện mọi secret trong mọi artifact. Không nhận credential thật làm input.
6. Fake readback là deterministic fixture; không chứng minh khả năng hiểu của model hoặc reasoning giống nhau. Idempotency chỉ đúng cho effect journal transactional, không tự giải quyết API/Git side effect ngoài journal.

## Lựa chọn kiến trúc và ADR đề xuất

Các đề xuất sau **chưa được owner phê duyệt**, không sửa DECISIONS.md:

- ADR-P0-001: Codex App Server stdio + managed auth làm candidate sau khi vượt AC01/AC06R/AC09R; phương án CLI exec JSON cho batch; không dùng UI automation/private endpoint. Hệ quả: cần version pin, protocol contract tests và profile isolation thật.
- ADR-P0-002: Claude subscription adapter disabled cho đến khi làm rõ quyền orchestration và xác minh kỹ thuật; API/cloud chính thức chỉ là lựa chọn cần approval riêng. Hệ quả: không cam kết multi-provider subscription trước kiểm chứng.
- ADR-P0-003: Cần PoC isolation với OS user/VM hoặc sandbox platform được hỗ trợ, positive/negative controls gồm đọc profile, symlink, env, Keychain, child process và network. Không tự chọn/chuyển nền tảng bảo mật approved.

## Blockers, checkpoint và bước tiếp theo

Owner chưa cho phép account thật; không yêu cầu token và không khởi động login. Claude policy/technical integration, sandbox thực thi, recovery thật và account identity/logout vẫn là blockers. Không cần owner duyệt thay đổi requirement để hoàn thành các test offline hiện tại; requirement không đổi.

[CHECKPOINT.md](CHECKPOINT.md) và `results/checkpoint.json` ghi baseline hashes, file thay đổi, diff mã PoC, bằng chứng và next step. Khuyến nghị giữ Phase 0 ở trạng thái BLOCKED. Bước tiếp theo chỉ là xử lý blocker Phase 0 khi được owner cho phép, rồi nộp lại kết quả Technical PoC. **Chỉ bắt đầu Phase 1 sau approval rõ ràng của Product Owner; hiện chưa có approval đó.**
