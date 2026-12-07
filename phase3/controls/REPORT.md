# Phase 3 — Model/output/tool execution-controls contract

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner “tiếp theo” tiếp ADR012 trên nhánh codex/phase-3-memory-recovery. Baseline readback milestone242 tests/checkpoint giữ nguyên; không sửa approved requirements, không đóng toàn Phase3 hay Phase4.

## Implementation và quyết định kỹ thuật

Provider SDK thêm ExecutionControls {modelId,configurationRef,maxOutputTokens,tools:none|allowed} và optional capabilities.executionControls support list. Mỗi entry pin exact model/configuration version, output ceiling và các tool modes được host hỗ trợ. Strict allowlist/type/bounds, duplicate model/config và malformed support bị từ chối; omission/null/empty là unsupported. Không suy streaming/structuredOutput=true thành có kiểm soát model/output/tools. ConfigurationRef hiện nối với counterRef của recovery budget; đó là version contract được trusted composition cung cấp, không auto-discovery hay chữ ký binary/tokenizer.

ExecutionService snapshot controls trước capability await, normalize/freeze support, kiểm exact config/model/tool mode và output<=support ceiling trước journal lease; chuyển frozen controls tới adapter. AccountManager selection cũng snapshot controls trước await. Journal.begin lặp lại support validation, sau đó cùng transaction kiểm recovery proof và lưu execution_controls (SQLite schema7). controls(executionId) trả allowlisted frozen metadata; capabilities đọc lại cũng normalize/deep-freeze. Migration6→7 giữ executions/claims cũ, không gán controls giả cho legacy runs.

RecoveryCoordinator kiểm continuation controls support trước count/readback/claim. ReadbackDriver nhận controls.tools=none đã freeze; continuation tools=allowed vì tiếp công việc đã phê duyệt, vẫn chịu trust/sandbox/approval gates hiện có. Recovery admission phải match proof modelId/counterRef/maxOutputTokens và continuation mode allowed sau capability await; thiếu controls hay thay output/tool mode bị chặn trong journal transaction. Capabilities bị downgrade sau prepare tạo lỗi trước lease/launch nhưng claim đã consume vẫn giữ fail-closed; không auto reclaim/retry/account rotation.

Core chuyển forbidden tool_request/tool_result (tools=none) hoặc usage.outputTokens vượt cap thành INVALID_EVENT, không yield/persist payload vi phạm, dừng stream và yêu cầu cancel đúng run đã launch. Đây là phát hiện vi phạm protocol sau event, không ngăn side effect đã xảy ra hoặc đo token từ message; usage unknown/null vẫn unknown, không biến thành số0. ProviderStarted guard ngăn setup/prelease failure gọi cancel tới adapter khi core chưa launch, bảo vệ run cùng ID do service khác sở hữu.

FakeProvider chỉ support controls khi trusted fixture cấu hình opt-in; nó normalize controls ở direct boundary, pin config/model khai báo, cắt deterministic ASCII FAKE_OUTPUT theo fixture byte budget. Không coi ASCII fixture units là tokenizer/model thật. Native Codex execute/resume và shared HeadlessAdapter của Claude/Gemini chưa có verified mapping nên reject mọi explicit controls (kể cả null) trước host.open. Core cũng chặn vì capabilities không advertise support; không silently drop controls hoặc giả model/default fallback.

## Tests và provenance

Baseline242 tests PASS tại milestone trước; 8 developer cases mới kiểm strict controls/support, unsupported zero launch/lease, snapshot mutation qua capability await, persistent metadata/reopen, tool events/usage overflow, proof controls và deterministic fake cap. QA độc lập bổ sung direct malformed fake input, selection mutation, genuine schema6 thiếu controls table, capability downgrade sau proof, readback none vs continuation allowed, no-cancel-before-launch và direct native execute/resume zero host-open.

Lượt developer-first build PASS/typecheck FAIL do test TypeScript không narrow union khi gọi events.at(-1) hai lần; đã giữ log và sửa test dùng biến local. Lượt developer-candidate runtime FAIL do coordinator sanitize lỗi unsupported từ internal selection thành RECOVERY_HOST_FAILED; đã preserve đúng fixed UNSUPPORTED_EXECUTION_CONTROLS duy nhất ở selection check, counter/driver errors vẫn sanitize. Candidate2 chạy trước diagnostic fix có log riêng; không viết lại log FAIL. QA static findings direct fake null fallback và caller-owned selection controls mutation được sửa trước captured runtime negatives, không gọi đó là pre-fix FAIL đã thực thi. Chi tiết QA final/hashes ở QA-REPORT.md/results/checkpoint.json.

## Giới hạn, blockers và bước tiếp

Đây là trusted adapter contract và fail-closed routing/persistence, chưa sandbox/no-tools security boundary. Adapter hoặc JavaScript callback có thể nói sai capability; host phải enforce native model/output/tool permissions bên ngoài prompt, process isolation và provider policy gates. Chặn tool event không undo external write. Fake character slice không chứng minh billing/tokenizer của provider, raw native CLI mapping chưa được implement hoặc verified.

TokenCounter vẫn injected; chưa model-specific tokenizer/backend thật, chưa enforce hidden prompt overhead hoặc actual provider token window qua native integration. Không real account/model/network/auth/CLI install/token access, API billing hoặc enable native providers; default disabled/untrusted blocked. Legacy calls không có controls và byte-only recover giữ tương thích, vì vậy không tuyên bố mọi execution đã mandatory token-enforced. Approval refs/local cleanup không là signed authority, OS supervisor, remote cancellation ack hay exactly-once side effects.

Bước tiếp trong Phase3 cần xác minh tokenizer và native model/output/no-tools mapping theo exact CLI/protocol version với fixture/process-host evidence trước real enablement; provider policy/authorized account evidence vẫn là gate riêng. Claude real-account test tiếp tục deferred theo owner. Backup live adoption/physical retention còn ngoài milestone này. Không commit/merge/deploy hoặc tự sang Phase4.

## Kết quả cuối milestone

**Build PASS, typecheck PASS, 257 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final2, QA độc lập qa-final2 và bản cài sạch offline repro-final/check. Tổng257 =242 baseline +8 developer +7 QA mới. Cài offline npm ci --ignore-scripts PASS; demo readback trên bản sạch completed, proof durable, agent/task giữ nguyên và safe-close=true. Source của bản cài sạch và QA/evidence SHA-256 đã đối chiếu tại results/verification.json; checkpoint ghi changed files và predecessor hash. Không còn finding mở trong scope contract fixture, các native/backend blockers nêu trên vẫn giữ.
