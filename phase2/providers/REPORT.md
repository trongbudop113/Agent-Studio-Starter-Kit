# Phase 2 extension — Claude/Gemini candidates và lifecycle

Ngày 2026-11-28 (Asia/Ho_Chi_Minh), nhánh codex/phase-2-registry. Owner yêu cầu bổ sung Claude/Gemini và xác nhận tiếp Phase 2 stale auth operation/lifecycle, **không Phase 3** (ADR-011). Checkpoint trước: phase2/results/checkpoint.json; report/evidence cũ giữ nguyên.

## Claude và Gemini

Thêm packages providers/headless, providers/claude-code, providers/gemini. Claude parser nhận official stream-json text deltas/result; Gemini nhận init/message/result. Shared JSONL process primitive chạy shell=false, stdin prompt, explicit env, canonical cwd/executable SHA pin, giới hạn line/queue/total bytes và process-group TERM/KILL bounded. Completion cần native terminal success + exit code 0 + confirmed local close; nonzero, incomplete/malformed/trailing output hoặc tool event ngoài scope bị reject. Message và diagnostic raw không persist vào journal. Thinking/subagent text không expose; Claude check session và inner event discriminator, Gemini từ chối session khác nếu field xuất hiện.

`HeadlessHost` là injection boundary trusted cho launcher, native status và login chính thức. **Chưa có managed host production cho hai CLI này.** Không có CLI cài sẵn trên PATH, không cài hoặc thử account/model; transport fixture dùng Node binary đã pin hash, không giả đó là official provider CLI. Không host status thì unknown/identityVerified=false; managed binding bị chặn. Không custom OAuth/token mode/API fallback/billing. Các argument builders chỉ là fragment cần verified host supply stdin, version/config/permissions thích hợp.

Policy=unverified không launch; registry demo hiển thị Claude/Gemini disabled. SDK capabilities: streaming/cancel candidate supported, nativeResume/usage/structuredOutput false, sandbox null. Cancel là local process termination, không remote acknowledgement. Watchdog nội bộ trả DEADLINE_EXCEEDED riêng với cancellation do caller. Native retry của CLI không được suy là đã kiểm soát hoàn toàn; Claude api_retry rate_limit/auth event scoped được map thành pause/error và dừng process, không tự retry/rotation. Gemini official stream error schema chưa có quota discriminator đã xác minh: lỗi không biết là PROVIDER_ERROR, **không đoán quota qua text**. Đây là giới hạn hiển thị, không giả hỗ trợ rate-limit classification.

Nguồn, schema và nhận định có điều kiện tại POLICY.md. Real enablement còn cần exact binary/version/flags, profile/keychain/config/hooks/tools/OS enforcement và account-specific policy review. Observing/rejecting tool events không hoàn tác tool đã chạy bên trong CLI; verified host phải enforce trước launch. Core vẫn chặn untrusted. Fixture PASS không phải real-provider readiness.

## Phục hồi stale auth operation

SQLite v3 thêm operation recovery ledger, giữ nguyên registry/history/mode gate và pending reservations khi migrate từ v2. Không xóa lock bằng TTL, timestamp hoặc restart. Trusted operator dùng AccountManager.recoverAccountOperation với đúng account/operation, owner approval + policy refs và supervisor callback xác nhận worker đã dừng, kèm evidence reference.

DB CAS kiểm đúng operation/account revision trong transaction; chỉ khi hợp lệ mới remove reservation, persist receipt và đổi status về unknown, authenticated/identityVerified=false, tăng revision. Phải refresh/re-auth có kiểm chứng trước run tiếp. Completion auth cũ bị revision fencing, finally cũ không xóa reservation mới. Duplicate/concurrent recovery chỉ một winner. Recovery không gỡ quota, không đổi binding/account hoặc chứng thực remote side effects.

Refs/supervisor callback là trust boundary của application, chưa là signature/approval authority/OS supervisor hay UI. Nếu host không biết worker đã dừng thì recovery bị chặn. Callback còn pending giữ local pending count/reservation; không timeout rồi tự gỡ khóa.

## Lifecycle và đóng journal

SDK thêm optional waitForIdle(profile, timeoutMs) cho **local** cleanup; Codex, headless và fake implement tương ứng. Một journal instance chỉ có một AccountManager owner (constructor guard); muốn manager mới phải mở connection mới. canCloseJournal áp dụng cho connection do manager sở hữu, không phải global quiescence mọi process. Không dùng raw execution service độc lập đồng thời trên connection do manager quản lý.

AccountManager track streams/profiles và auth/status/recovery promises còn pending. shutdown ngừng work mới (kể cả bind còn await capabilities), cancel execution, return/drain iterator và đợi provider local idle bằng timeout bounded.

Report tách streamsClosed, providerCleanupConfirmed, pendingAccountOperations trong DB và pendingLocalOperations trong manager. canCloseJournal chỉ true khi stream đã đóng, cleanup có support/confirmation và cả hai pending counts bằng 0. Không method idle hoặc method treo thì false; caller không được đóng DB trên false. Callback auth/recovery còn pending vẫn chặn safe-close dù reservation đã được một recovery khác clear; không chỉ nhìn số row DB.

Local closure không phải remote cancellation acknowledgement/rollback. Constructor/low-level registry cùng process là trusted API; application vẫn phải quản lý manager ownership và không tự đóng journal hoặc mutate DB ngoài service khi còn work. Shutdown không tự close DB, không xóa credential hay logout remote.

## Kiểm thử và QA

Developer mới: 20 headless tests và 9 lifecycle tests, cộng regression 110. Thực thi process fixture thật → adapter → managed account manager/core → SQLite cho cả Claude/Gemini; malformed/oversized/nonzero/incomplete/tool/trailing output, policy gate/cancel/scope/subagent; recovery CAS/late auth/reopen/v2 migration và shutdown unknown/hanging cleanup/pending operations.

Lượt developer-first build PASS nhưng test typecheck FAIL vì override async capabilities trên concrete FakeProvider type. Đã sửa test cast sang SDK ProviderAdapter, không nới compiler; giữ log. Lượt developer-second 136 tests PASS trước hai test lifecycle bổ sung; lượt candidate 138 PASS trước QA cases mới. Không biến historical checks thành kết quả code cuối.

QA source review tìm thấy retry scope, text-delta discriminator, explicit Gemini session mismatch, process-group cleanup confirmation và pending local auth promises sau recovery có thể gây sai verdict shutdown. Developer sửa trước QA negative execution tương ứng; report QA phân biệt source findings với runtime FAIL đã ghi, không dựng lại failure history. Xem QA-REPORT.md và results/qa/ cho independent verdict/source/evidence hashes.

## Kết quả cuối

**Build PASS, typecheck PASS, 149 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở cả developer, QA độc lập và bản copy cài sạch. Tổng gồm 110 regression + 29 developer cases mới + 10 QA negative executions (một case chạy hai dialect), không phải số AC đạt.

| Check | Command / evidence | Kết quả |
|---|---|---|
| Developer cuối | `node scripts/check.mjs phase2/providers/results/developer-final` | Build/typecheck/149 tests PASS |
| Independent QA cuối | `node scripts/check.mjs phase2/providers/results/qa-ownership-final` | Build/typecheck/149 tests PASS |
| Clean copy, không dist/node_modules/tsbuildinfo | pinned npm ci --offline --ignore-scripts rồi check | Install/build/typecheck/149 tests PASS — results/repro/ |
| Regression demos Phase2 | complete/quota/cancel trong clean copy | completed/paused_quota/cancelled đúng — results/repro/demo-*.log |

Node v24.22.3 / macOS arm64. Source/evidence hashes của QA và checkpoint được đối chiếu sau lần sửa cuối. Single-manager ownership guard là finding Developer bổ sung sau QA148, đã có independent retest149; không coi nó là pre-fix runtime QA failure. Không có finding chưa xử lý trong scope fixture cuối.

## Blockers và bước tiếp

Real Claude/Gemini enablement vẫn BLOCKED vì chưa verified native host/CLI/account/auth/isolation/policy end-to-end; không tự lấy API key hoặc đổi billing. Gemini identity/status probe và quota discriminator chưa triển khai chính thức. Operator recovery là API headless; chưa UI hoặc supervisor OS implementation; false/unknown proof phải chặn, không tự tin vào prompt. Không tiếp Phase 3, merge/deploy/commit từ milestone này.

Checkpoint nguồn, evidence/test counts cuối và giới hạn tại results/checkpoint.json. Ngưỡng scoped của milestone là candidate/fixture integration và lifecycle/recovery API, không release toàn bộ provider/app.
