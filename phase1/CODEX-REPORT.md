# Phase 1 — Codex App Server adapter candidate

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Nhánh `codex/phase-1-provider-core`. **Milestone foundation + Codex candidate PASS trong phạm vi đã kiểm; chưa hoàn tất toàn sản phẩm hoặc Phase 1 integration.** Owner đã duyệt Phase 1 và hoãn Claude theo ADR-009. Không Phase 2, merge, deploy hay commit.

## Implementation và findings

Package `packages/providers/codex` thực thi SDK qua App Server stdio chính thức; core vẫn không import provider cụ thể. Transport correlate JSON-RPC, giới hạn line/queue/request, timeout/abort, từ chối mọi server approval/tool request, không chạy shell và không lưu stderr/raw diagnostic. Adapter giữ metadata tool đã allowlist, kiểm thread/turn scope trước emit, map structured rate-limit/auth errors; không retry hoặc đổi account.

Tài liệu/điều khoản chính thức đã đối chiếu trong [provider-policy.md](../poc/results/provider-policy.md) (snapshot 2026-11-27); đây là căn cứ thử nghiệm có giới hạn, không phải phê duyệt mọi subscription hoặc phân phối sản phẩm. Gate enablement vẫn yêu cầu rà soát policy phù hợp triển khai.

Factory pin CLI version, schema methods và SHA-256 binary; recheck hash/mode/owner mỗi launch. Probe dùng home rỗng. Managed homes/workspaces canonical, private và không overlap trong cấu hình factory; workspace startup config/symlink/hardlink bị reject. Named permission profile có root deny, workspace write và network false; adapter kiểm profile provenance + approvalPolicy trước turn. Environment allowlist; không đọc/copy auth store. Profile lock phối hợp các factory và chỉ release sau confirmed process close; stale lock cần đối soát thủ công.

Official authentication qua browser callback của trusted caller; chỉ native ChatGPT flow, kiểm origin/path authorize, timeout/cancel và đọc lại account metadata. Không thu thập OAuth token, không thay API login sẵn có, không tự mở login trong execute. Status chỉ trả boolean/ready, không persist account identifiers. Live tests dùng profile đã đăng nhập trước đó, **chưa kiểm login browser tương tác của TypeScript adapter trên account thật**; nhánh đó kiểm bằng fixture.

Independent QA đã phát hiện và kiểm tra lại lỗi capability metadata lọt journal, malformed capabilities, binary tamper, workspace writable, concurrent auth, profile mutation unlock và executable mode thay đổi. Đã sửa implementation, giữ evidence lỗi cũ; xem QA-REPORT.md.

## Kết quả kiểm thử

| Check | Kết quả / evidence |
|---|---|
| Developer compiler + test typecheck | PASS — `results/codex-developer-final/summary.json` |
| Developer regression | 74 PASS, 0 FAIL — `results/codex-developer-final/tests.log` |
| Independent QA compiler/typecheck/regression | 74 PASS, 0 FAIL — `results/qa-codex-live-review/`; gồm QA adversarial riêng |
| Clean install offline, không copy build/node_modules | PASS npm ci --ignore-scripts, build/typecheck/74 tests và demo — `results/codex-repro/` |
| CLI thật, profile mới signed-out, không model | PASS — `results/codex-live/signed-out.json` |
| Authorized test-b streaming marker | PASS — `results/codex-live/authorized-test-b.json` |
| Cùng test-b: streaming → native resume → cancel | PASS — `results/codex-live/lifecycle-test-b.json` |

Node v24.22.3, macOS arm64; CLI `0.171.0-alpha.13.2`, SHA-256 `e1c3d034b7fd295d160d6ab412357f9c54241c8ed7a2a861f4730b8a4dd88ddb`. Live evidence ghi tám method schema-supported, marker match, scoped event types; không lưu output thô, email, native session ID hoặc token. Không cộng test cases thành số AC đạt.

Native resume lặp đúng marker từ turn trước trên cùng session; cancel yêu cầu sau first delta trả terminal `CANCELLED` và fixed reason `REQUEST_CANCELLED`. Đây là local cancellation + bounded interrupt/process cleanup, **không xác nhận remote interrupt acknowledgement hoặc hoàn tác side effect**. Không tool events trong live legs. QA không tự chạy real-account tests; live results do developer thu thập.

Sau live run, script verdict được siết thêm: exception luôn BLOCKED dù initial leg PASS; tool events trong resume/cancel cũng BLOCKED. Đây là guard stricter và negative fixture được review riêng, không giả rằng script mới đã chạy lại model thật. Checkpoint lưu hash script hiện tại cùng evidence live giữ nguyên.

## Giới hạn, rủi ro và blockers

- Registry mặc định vẫn disabled cho Codex và Claude. `sandbox=null`; core chặn untrusted request. Permission-profile provenance và marker smoke không chứng minh đầy đủ enforcement cho mọi workload. Trusted home/config vẫn là trust boundary.
- Binary hash pin không chứng thực publisher/signature; alpha CLI/schema có thể thay đổi. Kiểm path/hash còn TOCTOU với actor cùng UID bên ngoài sandbox. Process group POSIX không bao phủ daemon cố ý tách session hoặc OS khác.
- Native resume hiện là API adapter, giữ tối đa 100 session references trong memory; chưa nối ExecutionService/journal hoặc portable checkpoint production. Không hứa cross-provider native resume.
- Chưa có account/role CRUD, UI, workflow engine hay release migration/retention. Journal sync SQLite còn cần đo contention/UI responsiveness ở phase thích hợp.
- Claude DEFERRED/DISABLED do owner chưa có account; policy/technical verification còn là gate riêng. Không cài/auth hay tự chuyển API/cloud.
- Blocker cho enablement untrusted/release: enforcement end-to-end trên adapter mới chưa được chứng minh; các PASS Phase 0 không tự chuyển sang source TypeScript. Không blocker còn lại trong fixture suite đã chạy.

## Checkpoint và bước tiếp

`results/codex-checkpoint.json` ghi hash source/test/docs/evidence, previous checkpoint, changed files và pending work. Repo chưa có HEAD; patch `results/codex-source.diff` biểu diễn source mới so với rỗng, không dùng git diff trống làm proof. Dist/node_modules không là source authority. Checkpoint foundation cũ giữ nguyên.

Tiếp tục E02 trong Phase 1: tích hợp managed adapter với core/journal bằng fixture, kiểm durable metadata/quota/cancel qua toàn boundary và xác định contract native resume khi restart. Chưa bật provider mặc định, chưa chuyển Phase 2.
