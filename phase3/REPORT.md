# Phase 3 — Mốc đầu memory/checkpoint/portable recovery headless

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner phê duyệt “bắt đầu Phase 3” (ADR-012), nhánh `codex/phase-3-memory-recovery`. Tiếp nối Phase2 scoped closure173tests, không thay evidence lịch sử. **Milestone headless candidate đã triển khai và qua QA; chưa đóng toàn Phase3 hoặc chuyển Phase4.**

## Triển khai và findings kỹ thuật

`@agent-studio/memory-engine` định nghĩa scoped context project/agent/task, immutable revision và SHA-256, requirements/approved decisions giữ verbatim cùng approval refs; knowledge/completed/pending là các trường riêng. SQLite schema4 thêm context versions, checkpoint indexes và one-shot recovery claims; schema3 registry/bindings/execution history vẫn được giữ. Core không import provider cụ thể hoặc memory implementation; journal admission gọi repository guard trong transaction.

Context builder cung cấp toàn authoritative snapshot với source scope/revision/hash. Budget hiện đo UTF-8 bytes, không giả là tokenizer/model token limit. Nếu snapshot vượt budget thì chặn; không truncate requirements/decisions hoặc tự biến knowledge thành quyết định đã duyệt. Content là dữ liệu trusted caller cung cấp rõ, không lấy hidden reasoning, không tự đọc workspace/auth store/token và không universal secret scanner.

`@agent-studio/checkpoint-engine` quản lý artifact root riêng ngoài worker: content-addressed blobs/manifests, file fsync → hardlink publish → unlink pending → directory fsync trước SQLite index commit. Same journal writer transaction bao toàn publication/reconcile; writers không dọn nhầm pending của writer còn hoạt động. Pending nlink=2 sau crash chỉ được unlink sau owner/mode/hash/inode/dev validation. Orphan chưa có committed index không được restore thành checkpoint valid.

Checkpoint lưu schema, context/requirements hash/decision IDs+content+approval/rule hashes/workflow version, execution ID, sequence, completed/pending, Git HEAD (null nếu unknown), worktree diff/artifact hashes, test evidence, model setting (null khi unknown). Save chỉ tại **stable terminal step**, đúng latest task epoch và exact persisted sequence. Running/interrupted không tự save snapshot mới; sau worker crash phục hồi checkpoint bước ổn định trước đó. Snapshot idempotent theo execution+sequence, khác bytes bị conflict; stale writer/context đổi bị chặn. Restore chỉ latest index, verify scope/context/Git/rules/workflow/artifact bytes; không silent fallback sang approved state cũ.

## Portable recovery

Sau actual execution-worker SIGKILL, expired lease được fence thành interrupted; supervisor/side effects reconciliation phải có trusted receipt. Readback phải khớp requirements hash, approved decision IDs, completed steps, pending actions và context hash. Không hứa giữ cùng model reasoning hoặc native cross-provider session.

Recovery record pin checkpoint, target execution và latest failed/cancelled/interrupted source execution, owner/supervisor/side-effect refs. Claim được commit **trước launch** và dùng một lần; crash/unconsumed stream/begin failure không auto retry hoặc reclaim. Sai readback/budget trước claim không đốt claim. Cùng checkpoint không được phục hồi lại bằng execution/account mới để lách one-shot. Đây là thiết kế fail-closed; chưa có flow operator resolution cho claim đã consume mà chưa launch.

Request mới giữ agent/task/project, binding/account lấy qua AccountManager; rebind synthetic test dùng Phase2 explicit approval/policy reference, không quota bypass. Journal.begin sau await capabilities kiểm lại latest context/checkpoint và source execution ID/state ngay trong admission transaction. Prepared recovery không thể launch old approved instructions sau context đổi hoặc có execution khác xen vào. Manager phải sở hữu chính journal object của claim; không ghi claim DB A rồi launch DB B.

Reconciliation/approval/readback refs là trusted application contracts, chưa signed authority hoặc OS supervisor/automatic Git reconciler. Git HEAD/diff do caller cấp và expected pin, không tự sửa/check working tree. Completed actions không được tự replay; việc đối soát external effects do supervisor thực hiện, không suy từ prompt rằng mọi side effect đã được exactly-once. Broker artifacts/DB phải ngoài worker permissions; không dùng hai journal DB độc lập cùng artifact root.

## Kiểm thử và bằng chứng

Build, typecheck và **198 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở lượt developer cuối và independent QA. Tổng gồm 173 regression trước + 19 developer Phase3 cases + 6 QA negative cases; không phải số AC đạt hoặc 198 account/model tests. Node v24.22.3/macOS arm64.

| Check | Command/evidence |
|---|---|
| Developer cuối | `node scripts/check.mjs phase3/results/developer-final`; results/developer-final/ |
| Independent QA cuối | `node scripts/check.mjs phase3/results/qa-admission-final`; logs + source-hashes.json |
| Clean copy/pinned dependencies | npm ci --offline --ignore-scripts với config rỗng, build/typecheck/full tests; results/repro/ |
| Demo local | `node scripts/phase3-demo.mjs`; results/repro/phase3-demo.log, cancelled→completed, stable agent/task, canCloseJournal=true |

Tests bao phủ revision/scope/budget/schema, immutable SQL rows, reopen verified manifest/artifacts, sequence/idempotency/stale writer, corruption/Git/rules/context mismatch, paths/links/size/reserved artifact guards, migration3→4, approved synthetic rebind/readback và one-shot qua restart/connections. Tám publication crash stages gồm link-before-unlink và before/after actual COMMIT; sau precommit không valid, postcommit valid, retry reconcile thành công. Execution worker riêng bị SIGKILL để lại durable running và restore checkpoint completed trước sau fencing; không dựa vào exception trong cùng process để giả crash.

## Lịch sử lỗi và QA

QA tái hiện ba FAIL ban đầu: stale approved context sau recovery prepare, context đổi trong capability await và crash hardlink nlink2 làm retry kẹt. Đã thêm atomic recovery-admission check và same-writer pending reconcile; các ca cuối PASS. Refactor publication transaction còn tạo regression hook after-db-commit chạy trước actual COMMIT: log FAIL giữ nguyên, hook đã chuyển ra ngoài transaction và crash test cuối PASS.

Developer thêm guard same-journal và source-execution pin trước QA final198; QA đã đọc/run lại, không dựng pre-fix runtime QA failures cho hai điểm đó. Chi tiết evidence, expected/actual, phạm vi sign-off tại QA-REPORT.md. Source cuối được hash đối chiếu independent QA trước checkpoint; source/docs/test/evidence diff tại results/checkpoint.json và source.diff. Không commit/merge/deploy.

## Giới hạn và công việc Phase 3 còn lại

- Milestone này là context/checkpoint/recovery primitive headless. Chưa retention/delete/export/backup product flow, backup credential-exclusion E2E, migration với mọi DB hỏng hoặc native session persistence. Không gọi milestone này là toàn bộ Phase3/release hoàn tất.
- Stable-step checkpoint không lưu in-flight message/tool output tự động. Consumer/worker crash có thể mất work chưa checkpoint; orphan artifacts không tự GC nếu không phải pending hợp lệ. Readback hiện do caller cung cấp; chưa có automated model-readback orchestration/UI và token-budget adapter integration.
- Claim fail-closed có thể cần trusted operator resolution; không auto replay completed effects, retry scheduler, account rotation hoặc quota reset. Account/provider policy/sandbox gates Phase2 tiếp tục áp dụng.
- SIGKILL và fsync không phải chứng minh physical power loss/hardware/storage controller behavior. Sync SQLite/fsync trong writer transaction có thể block event loop; cần worker boundary/latency measurement khi tích hợp desktop.
- Immutable triggers/path checks không chống trusted same-UID actor sửa DB/trigger/files hoặc mọi TOCTOU. Authority/supervisor/permissions phải enforce ngoài model; no prompt flag thay OS security.
- Real providers default disabled và untrusted blocked; Claude/Gemini thật chưa verified enablement. Không CLI/model/account/network tests mới, API billing hoặc Phase4/rule engine/workflow/UI từ mốc này.

Bước tiếp trong Phase3: retention/export/backup có allowlist và integrity verification, rồi orchestration readback/context-budget qua trusted integration và kiểm crash/replay bổ sung. Mọi mở rộng requirements/enablement/phase gate phải theo owner; không tự chuyển Phase4.
