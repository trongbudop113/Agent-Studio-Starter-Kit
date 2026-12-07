# Phase5 — Controlled workflow/core và handoff

Owner yêu cầu nối workflow với core, handoff có kiểm soát và independent QA, giữ native/merge tắt. Tiếp checkpoint436 tại phase5/persistence/results/checkpoint.json, branch codex/phase-5-workflow. Không cài dependency mới, model/account/network/command thật hoặc Phase6/UI/release/merge/deploy.

## Implementation

Schema15 thêm sticky controlled-run mode, immutable step plans/admissions/cleanup/finish receipts. Metadata runs cũ không tự đổi mode khi migrate. enableControlled là trusted explicit action; controlled work node không thể raw advance bằng completed/error/QA event để bypass step/handoff. Parent task không được chạy trực tiếp; mỗi visit có một deterministic child task, một execution reservation, không tạo execution mới cùng visit để reset state hoặc bỏ quota.

planStep chọn worker agent do trusted caller cung cấp, đối chiếu current node role-ID/agent selector và live role/binding/account-ready trong transaction. Child identity khác scope nhưng requirements/approved decisions/knowledge/completed/pending giữ nguyên từ full parent context. Chỉ child role effective rule hashes và workflow reference đổi theo authoritative preview. Step hash bind parent memory revision/hash, workflow version/run visit, worker role/binding/account revision, request/input/context/rules hashes, controls/trust và permission ceiling. Bảng step chỉ metadata, không raw request hoặc prompt mới; child memory dùng existing authoritative memory store, không copy claims/actions/policy/account credentials.

WorkflowCoordinator.execute gọi AccountManager→ExecutionService→journal đúng một step, không scheduler/loop hoặc fallback account. Core gửi fresh framed input; begin transaction recheck exact reservation/run revision/node/execution/task/agent/input hash, parent context, child context/rules, worker role/binding/account, controls/trust và workflowEnforcement=true. Unsupported hoặc raced authority chặn trước lease/provider launch. Execution snapshot giữ admitted workflow ceiling rules AND node. SDK/fake hỗ trợ opt-in fixture; native Codex/headless reject workflow, không enable provider mới.

RuleHostGateway intersect ceiling với host floor và rule permissions. ActionRepository còn kiểm admitted ceiling khi raw reserve, nên không chỉ dựa optional request field. Child actions dùng chung **root task namespace** cho permanent effect hash; child task mới không reset dedupe. Pending root actions chặn reserve/admission/handoff; reconciliation yêu cầu source fenced và mọi child active task đã dừng. Exact payload/project/root-task dedupe vẫn không chứng minh semantic equivalence của payload khác nhau.

Provider terminal event chưa tự chuyển workflow. Sau stream được consume hết, coordinator bounded waitForIdle theo profile thực tế; chỉ confirmed local cleanup mới ghi receipt. AccountManager.confirmExecutionIdle không là remote effect rollback acknowledgement. Trusted supervisor có low-level cleanup receipt cho actual SIGKILL/reopen sau explicit source fencing, không giả local proof từ token string.

finishStep cần explicit typed handoff gồm terminal sequence, decision và bounded metadata: requirements hash, changes/tests refs+SHA256, blockers/nextActions IDs. Step provenance giữ requirements context revision/hash. Approval/merge không đến từ handoff; completed execution mới được chọn completed/qa-failed/requirements-conflict theo graph. Execution quota/auth/cancel/error/interrupted route derive từ journal, không tin caller “completed”. Handoff đối chiếu admitted input/rules, current parent requirements/context, unresolved actions và cleanup receipt. XState cursor/event + finish receipt cùng transaction, rollback atomic; exact handoff retry trả original result, thay receipt bị chặn.

Step kế tiếp nhận previous handoff metadata dưới dạng request-as-data cùng full authoritative context cho role mới. Không tự đổi requirements/approved decisions/parent memory theo provider output. Refs/hashes là trusted application evidence contract, chưa artifact-content verifier, signed owner authority hoặc proof model hiểu/tuân thủ context.

## Tests và QA

Root11 cases kiểm full core/pin/ceiling/typed handoff/reopen; different-role step nhận handoff trước; bypass guards/one-shot visit; parent mutation qua capability await; gateway/raw-ledger ceiling; journal quota/cancel/error; receipt mismatch/SQL rollback; actual child SIGKILL/source fence/supervisor cleanup; genuine schema14→15 giữ metadata history và explicit activation.

Baseline436 PASS sau source integration. Developer candidate444/445 có một fixture assertion đọc lastSequence khi execution chưa tồn tại trước intentional NOT_TERMINAL; sửa gọi explicit sequence, không nới business guard. Independent candidate có expectation regex chưa nhận đúng HANDOFF_REQUIRED; log giữ riêng. Không tuyên bố fixture failures là captured business vulnerability.

QA có nine cases riêng kiểm reservation/cursor/child bypass, unknown capability, request/role races, cleanup false, finish rollback/idempotency, quota/error/cancel derivation và dedupe across actual distinct child visits. **Final developer và independent isolated QA: build/typecheck PASS,456/456 tests PASS,0fail/cancel/skip** (436baseline+11root+9QA). Source copy152files và4 dependency trees384files giữ nguyên SHA/size/mode. Counts/logs ở QA-REPORT.md và results/verification.json/checkpoint; không cold npmci proof mới. Initial isolated run có455 tests PASS nhưng provenance FAIL vì root bổ sung migration test trong lúc copy; không gọi run đó final QA PASS. Final frozen source copy được chạy lại riêng, không overwrite evidence cũ.

## Giới hạn và next step

- Qualified path chỉ fixture adapter opt-in, không native/OS sandbox proof. Workflow ceiling là trusted capability/host/ledger contract; untrusted JS adapter có thể bypass host API nếu chưa external sandbox. Native và merge vẫn tắt.
- Chưa auto schedule toàn graph, positive Git merge/owner authentication, artifact materialization/verification service hoặc real provider QA. Metadata approval node vẫn trusted proposal/refs, không quyền merge.
- Step reservation bền vững và không reset. Nếu chưa admission mà capability/parent authority đổi, step giữ fail closed; chưa operator API hủy/reset/retry plan. Không báo done hoặc tự reconcile. Cần milestone liveness/reconciliation riêng trước unattended operation.
- Cleanup không xác nhận thì handoff/cursor đứng lại. SIGKILL cần supervisor thực sự dừng worker, fence journal rồi explicit receipt; receipt không tự chứng minh OS termination. Không reset quota/auth/action outcomes.
- Whole operational AC07/AC13/product Phase5 chưa đóng: có counter/typed transition và bounded actual step fixtures, chưa full multi-worker product execution hoặc mandatory artifact verification.

Bước tiếp là review end-to-end acceptance và operator reconciliation cho reserved/unconfirmed steps, trước khi cân nhắc scheduler/E2E hoặc chuyển phase. Không tự bật native/merge/Phase6.
