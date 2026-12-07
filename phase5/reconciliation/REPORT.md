# Phase5 — Operator API cho reservation chưa launch

Owner yêu cầu xử lý stale unlaunched reservation và independent QA; native/merge giữ tắt. Predecessor handoff456 tại phase5/handoff/results/checkpoint.json, branch codex/phase-5-workflow. Không provider/account/model/network/command thật, dependency mới, scheduler hoặc Phase6/UI/release.

## Implementation và contract

Schema16 thêm workflow_step_reconciliations với immutable update/delete triggers và FK tới exact run revision. PlanUnlaunchedReconciliation tạo reviewable plan gồm execution/run/revision/node/stepHash/planHash. Fingerprint bind source step, current full run state/counters, parent/child context revisions/hashes, nullable worker/binding/account/role state, rule catalog/archive metadata, input preparations, barriers, account operations và related task state. Worker đã unbind/archive vẫn có thể withdraw; không buộc khôi phục authority cũ trước khi xử lý reservation stale.

ReconcileUnlaunched trong BEGIN IMMEDIATE đòi chưa từng có execution trên reserved ID/child task, admission, cleanup, finish, recovery claim hoặc action intent; không chỉ “hiện không running”. Active tasks kể cả expired chưa fence, quota/auth và unresolved root actions chặn. Parent/scope authority không được reset. Operator preview không tự suy capability external hiện tại; API cho explicit withdrawal của unlaunched plan, không phải bộ tự phát hiện mọi nguyên nhân stale.

Commit tạo revision mới giữ nguyên XState node/counters/approval/permissions, event audit và permanent tombstone trong một transaction. Không delete reservation, child memory/input preparations hoặc old history. Tombstone fence old execute/admission/finish/cleanup; child vẫn được nhận là managed để không rơi vào legacy bypass. Open-step blockers loại receipt đã reconcile, nhưng plan mới chỉ qua explicit planStep ở revision mới. Root task action namespace/digests không đổi, không tự clear/retry/reset quota hoặc QA counts.

Admission và operator cùng cạnh tranh writer transaction: core commit trước thì operator không thể gọi running/terminal execution là unlaunched; operator commit trước thì old core sau capability await không được lease/provider launch. Không suy supervisor string là proof process termination; DB fence bổ sung bảo đảm cho exact unlaunched path vốn commit-before-provider-dispatch.

Runtime WorkflowCoordinator.reconcileUnlaunched nhận exact plan/approval và trusted confirmStopped callback. Nó snapshot inputs/callback trước await, yêu cầu strict stopped=true + bounded evidenceRef, có deadline/caller cancel/shutdown abort và manager preparation tracking. Callback false/throw/malformed không ghi audit. Callback chưa settle giữ shutdown canCloseJournal=false; sau timeout/abort, callback late chỉ release local bookkeeping, không quay lại DB. Exact receipt retry có thể xác nhận supervisor lại rồi trả original reconciliation revision; changed refs/plan reject. Low-level read reconciliation API cho phép đọc audit không cần chạy callback.

Các API này là trusted application service, chưa authenticated owner UI/IPC/signature. Callback do host kiểm soát, không model instructions. Phải thực sự supervise worker trước xác nhận; no physical OS-stop proof/remote rollback claim. Không mutate approved parent decisions/requirements, action outcomes, account status, claims hoặc policies.

## Tests và independent QA

Root10 cases: stale parent replan explicit, plan CAS qua callback, completed admission thắng, held-capability operator thắng/no launch, exact retry sau cursor tiến và receipt conflict, false/throw/getter supervisor redaction, timeout/pending shutdown/late settlement, SQL receipt insert rollback, archived worker withdrawal và genuine schema15→16 không backfill/tự bật mode.

QA bổ sung8 cases độc lập, gồm actual two-process SQLite admission-vs-reconciliation race với đúng một winner, stale parent/role CAS, late callback không DB sau shutdown/close, strict unlaunched eligibility và root-step tombstone. Không có business failure mới được xác nhận trong scoped tests cuối. QA fixture initial typecheck lỗi do helper ghi đè tên plan; đã sửa tên, log giữ nguyên. Không gọi lỗi fixture là business finding.

**Final developer và independent isolated QA đều build/typecheck PASS,474/474 tests PASS,0fail/cancel/skip** (456baseline+10root+8QA). Source copy155files và4 dependency trees384files giữ nguyên SHA/size/mode. Runtime evidence/sign-off ở QA-REPORT.md, results/verification.json và checkpoint. Sau interruption, root materialize hash manifest từ final reviewer report/reproduction đã có và đối chiếu source/copy/dependencies; không tự gán thêm independent review mới. Isolated build dùng source copy và4 installed dependency trees đã kiểm SHA/size/mode, không cold npmci/registry authenticity proof mới; skipLibCheck limitation của XState giữ nguyên.

## Giới hạn và bước tiếp

API chỉ unlaunched reservation, không nhận execution đã admitted/completed/cancelled/interrupted/quota/auth. Các trường hợp đó vẫn dùng terminal handoff/action reconciliation/cleanup tương ứng, không chuyển ngược thành unlaunched. Receipt tạo một visit mới cùng work node, không tự launch hoặc chọn account/worker. New planning vẫn phải qua current role/context/rules/controls/trust guards và toàn core admission.

Đây là operator metadata/typed supervisor contract, chưa scheduler hoặc authenticated production operator console. Native/OS/credential/real approval/Git/artifact verification gates vẫn riêng; native và merge tắt. Không đóng toàn Phase5/AC07/AC13 từ scoped PASS. Bước tiếp: tổng hợp acceptance end-to-end của Phase5 và các gate còn lại trước scheduler/E2E hoặc phase transition.
