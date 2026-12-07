# Phase6 — Development Studio read-only foundation

Owner cho Phase6 sau hoàn tất hai gap Phase5 và independent QA. Phase5 headless chốt489PASS tại phase5/completion/results/checkpoint.json; ADR016 ghi activation trên codex/phase-6-development-studio. Native và merge vẫn tắt, không Phase7/release/deploy/production data.

## Implementation và kế hoạch

Package @agent-studio/studio cung cấp request/response DTO, fixed studio:read channel, StudioReadService và createStudioBridge. Main/service nhận project scope từ trusted constructor, renderer không chọn/override project. Request chỉ read workflow hoặc bounded list1..100, IDs bounded/exact schema; JSON decoder giới hạn2048 UTF8 bytes. Không generic invoke/channel tùy ý hoặc command/execute/approve/merge endpoint.

WorkflowRepository.getProjectRun lọc project/run bằng SQL trước materialize state; foreign run bị NOT_FOUND kể cả state của nó corrupt. listRuns lọc project/boundedlimit. Service projection chỉ run/workflow/version/revision/node, cursor kind/recovery/pause reason/QA-failure count, native/merge disabled flags. Không raw actor/context/requirements/approval/profile/binding/account/step authority hoặc diagnostics. Cursor status không phải execution liveness/progress/quota estimate; không bịa dữ liệu còn unknown.

Bridge snapshot/normalize request trước await, validate correlation/kind/project/run IDs, exact primitive DTO/enums/list bounds/coherence và clone/freeze output. Unexpected transport data hoặc errors thành fixed READ_FAILED, không echo raw exception/message/stack. Response mảng giữ bounded count được snapshot trước projection. Service/bridge không mutate journal hoặc workflow; read-only feature flags không bật provider/Git.

Đây là contract/service foundation cho Electron main/preload và React UI theo ADR001. **Chưa có desktop window/Electron preload integration/React screens**, chưa runtime verify contextIsolation/nodeIntegration hoặc OS sandbox. Không gọi pure bridge tests là Electron IPC security proof. Tiếp theo sẽ là desktop shell, project/worktree registration và actual state views với permission boundary kiểm chứng; write/approval/operator IPC cần milestone/QA riêng.

## Tests và findings

Root6 cases kiểm minimal actual-status projection/fixedchannel/immutability, malformed+oversize/unauthorized requests zero transport calls, constructor project scope/list, request snapshot/response forgery, recovering state projection không lộ source receipt, fixed error khi DB/transport lỗi.

Independent QA bắt2 actual FAIL: coercible status/error-code object được pass bởi String(...) enum check và trả nguyên object. Đã yêu cầu primitive string trước enum, snapshot getter values trước validate/projection và fixed safe result. Negative FAIL logs giữ ở results/qa-negative-initial; retest PASS. Project-scoped lookup trước materialization là hardening theo source review; không gọi nó là captured runtime failure nếu chỉ có post-fix PASS.

**Final developer và independent isolated QA: build/typecheck PASS,502/502 tests PASS,0fail/cancel/skip** (489baseline+6root+7QA). Source copy163files và4 installed dependency trees384files đã kiểm SHA/size/mode. Dependency provenance và hashes ở QA-REPORT.md, results/verification.json và checkpoint. QA isolated candidate typecheckFAIL do negative accessor fixture thiếu malformed-input cast; sửa typing fixture và giữ log, không gọi là business finding. Chỉ internal workspace/lock/reference changes, không external dependency/install/network/provider/account/token access mới. Isolated source build dùng4 installed trees đã kiểm hash, không cold npmci/publisher proof; skipLibCheck limitation của XState từ Phase5 giữ nguyên.

## Rủi ro và gate còn lại

Trusted constructor project ID là host authority, chưa authenticated project selection/UI/IPC sender check. Injected transport không là actual Electron IPC; future binding phải contextIsolation=true/nodeIntegration=false, validate sender, channel/payload và không expose Node/generic invoke cho renderer. Read service trả summaries của known workflow records, chưa project registry/permissions/product dashboard hoàn chỉnh.

No write/native/merge route từ contract không chứng minh toàn ứng dụng sandbox hoặc true owner authentication. Native/OS/credential/real approval/Git qualification vẫn gate riêng. Scoped PASS chỉ cho phép tiếp Development Studio milestone tiếp, không đóng toàn Phase6 hoặc Phase7/release.
