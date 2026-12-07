# Phase 5 — Workflow graph/version foundation

Owner yêu cầu “nếu done thì tiếp tục phase5”. G05 và Phase4 headless đã chốt với developer/independent QA400testsPASS; checkpoint phase4/context/results/checkpoint.json. ADR015 ghi conditional activation, không đổi các gate native/OS/real approval. Nhánh codex/phase-5-workflow, không commit/merge/deploy.

## Implementation và kế hoạch tiếp

Package pure `@agent-studio/workflow-engine` thêm immutable canonical graph/version/hash, exact-schema validators và default graph. Selector chỉ role/agent ID từ trusted catalog; không provider/account/role-name dispatch. Node work có typed permission declarations, merge luôn deny; approval metadata phân biệt analysis artifact-hash và merge exact-commit. Declarations không cấp quyền hoặc xác thực owner.

Default backlog→analysis→analysis-review→development→QA→approval→done; QA failure quay development và requirement conflict quay analysis qua bounded retry metadata. Mọi work node cần completed/error/cancelled/quota/auth-required routes rõ ràng; errors/cancel/quota/auth tới đúng pause reason. Missing/dangling/unreachable node, ambiguous event routes, unknown selectors/permissions và unbounded cycle bị chặn. Negative QA/conflict/rejection không được tới done hoặc terminal khác để giả thành công: chỉ work hoặc owner pause.

Mọi cycle phải đi qua retry edge có bound và exhaustion owner-pause; QA-failed maxAttempts<=3. Metadata maxAttempts biểu diễn giới hạn retry traversals, không được reset khi quay node; interpreter tương lai cần persistent monotonic counters và test pause sau3fix attempts. Pure validation chưa là runtime enforcement AC07.

Graph normalize/sort nodes/edges và nested freeze để hash deterministic không phụ thuộc input order. Verify recompute graph/provenance/hash, chặn thay content dưới hash cũ. New version có thể chèn Designer ID mà không sửa core; old snapshot không bị đổi. Chưa durable repository/CAS/run pinning hoặc actual active workflow interpreter.

Mốc tiếp là SQLite workflow versions/run pinning và transactional transitions, sau đó XState orchestration theo ADR005, exact-artifact approval/handoff contracts và execution/journal/action integration. Chưa thêm XState dependency/interpreter ở pure foundation; không dùng custom executor thay baseline XState. Không UI/Phase6 hoặc real provider/Git merge.

## Tests và QA

Root8 cases kiểm default routes, deterministic hash/nested snapshots, Designer version, role/agent references, unreachable/ambiguous/missing routes, cycles/retry bounds, approval/permission/failure-route schema và hash forgery/limits.

Independent QA bắt được **3 actual FAIL**: qa-failed/requirements-conflict/approval rejected có thể đi tới done. Evidence giữ ở results/qa-negative-initial; đã thêm resolution-route guard và focused negative retest PASS. Root initial fullsuite407PASS/1FAIL vì cycle fixture làm QA/done unreachable trước cycle check; sửa fixture giữ mọi node reachable để cô lập unbounded-cycle assertion, không nới validator. Initial compiler map-inference issue sửa bằng explicit typed callbacks trước first fullcheck; không gọi đó là business runtime failure.

Independent candidate build/typecheck/fullsuite418/418 PASS đã có evidence; final independent isolated QA/sign-off chưa hoàn tất vì reviewer hết workspace credits. Root không gọi developer reproduction là independent QA. Counts/build/typecheck và trạng thái chính xác ở QA-REPORT.md, results/verification.json và checkpoint. Dependency change chỉ internal workspace/package-lock metadata; không external install/model/auth/network/command thật. Developer isolated build dùng hash-verified installed dependency trees, không cold npm ci/registry authenticity proof mới.

## Giới hạn và rủi ro

Đây là pure data foundation, không execution/runtime/state persistence/owner approval service hoặc actual QA-loop proof. Catalog do trusted caller cung cấp; chưa project/role authorization service hoặc DB-derived admission. Hash/approvalRef không signature. Permission declarations cần giao với authoritative rules/host floor sau này; không tự grant tools/network/write/merge. Default graph thể hiện flow, không bảo đảm provider thực hiện hoặc hiểu task.

Native/process isolation và release gates từ Phase4 giữ nguyên. Không đóng wholePhase5 từ pure validation PASS. Bước tiếp trước mắt là hoàn tất independent sign-off khi workspace credits được khôi phục; sau đó workflow persistence/run pinning và XState orchestration theo PLAN, trước bất kỳ automated task launch nào.
