# Phase5 — Recovery và controlled workflow E2E

Owner yêu cầu hoàn tất hai phần thiếu rồi QA độc lập, đạt mới Phase6. Tiếp checkpoint phase5/review/results/checkpoint.json trên codex/phase-5-workflow; native và merge giữ tắt. Không thay approved requirements hoặc gọi fixture qualification là product/native PASS.

## Implementation và scope

XState runtime có privileged recovery control states trên work node, snapshot thêm optional recovery:true và actor value riêng. Graph/version/hash đã pin giữ nguyên; schema1 non-recovery snapshots cũ còn verify. Không thể masquerade recovery bằng outer flag sai actor state hoặc raw graph event. While recovering, advance và planStep bị chặn. Entry/resume không increment/reset retry/QA counters, không chạy provider/effect.

Schema17 thêm immutable workflow_recovery_entries/resumes. Plan đọc exact source execution interrupted, admitted step/input/context/rules, last sequence/epoch và task fence; tất cả root/child active/quota/auth task và pending unknown effect phải được xử lý trước. Parent approved context không tự thay đổi; current approved versions trong historical source scope phải khớp source rule pin. Cleanup phải có receipt sau supervisor actual-stop. Cancelled/failed/completed/auth/quota hoặc source đã consumed không trở thành interrupted recovery source.

Plan hash bind current run/version/node/revision/state, source proof/context/rules/effects digest/cleanup và current nullable worker/owner role/binding/account/operations. Structured readback requirementsHash/approvedDecisionIds/completedSteps/pendingActions/sourceContextHash/root-effectsHash phải match authoritative state. Approval/supervisor/side-effects refs là trusted operator contract, không signed owner hoặc physical process-stop proof.

Apply enter atomically lưu recovery revision/event/entry và consume source step bằng finish metadata kind workflow-recovery. Source execution vẫn interrupted, không biến thành completed. Apply resume cần plan/readback/receipt mới, atomic resume receipt và quay cùng work node/counters ở revision mới. Exact request retry trả historical result; conflicting receipt không rewrite. Stored receipt body hashes được verify khi đọc/restore/retry.

Run vẫn cần explicit planStep/execution mới sau resume; old source không replay. Continuation pin mang recoverySourceId và source guards được kiểm ở planning/admission. Source untrusted không được upgrade thành trusted-fixture; new sandbox assertion/current capability vẫn bắt buộc, không copy old externalSandboxVerified thành quyền mới. Root action namespace/digests giữ nguyên qua tất cả child visits. Previous recovery metadata đi vào request-as-data; full mandatory parent memory vẫn được frame theo core admission.

Đây là **workflow continuation sau interrupted-source reconciliation**, không gọi là portable checkpoint artifact restore, native-session resume hoặc identical reasoning. Portable checkpoint/readback/artifact protocol Phase3 vẫn riêng; milestone này kiểm immutable source context/input/rules và explicit structured operator readback, không giả đã verified artifact store từ metadata hash.

## E2E và findings

Root6 tests gồm: full controlled default flow với3 actual fake core executions và handoff→exact-commit proposal→done; ba development/QA failure loops với7 actual executions tổng, reopen từng boundary/no4thfixlaunch; actual child SIGKILL→epoch fence→cleanup→explicit recovery→readback→resume→new execution; source trust floor/fresh sandbox assertion; entry SQL rollback và parent-change fence; genuine16→17 không backfill recovery vào old snapshots.

Candidate478/480 có2fixture FAIL vì raw admitted fixture lease10ms hết hạn trước append dưới full-suite load. Đổi fixtureTTL5000ms và vẫn explicit futureclock+40000ms fencing; không nới production lease checks. Logs giữ nguyên.

Independent QA bắt actual WC01 FAIL: worker role revision đổi sau preview không invalidate recovery plan. Đã thêm nullable worker/owner/binding/account/role revisions/status và account-operation metadata vào fingerprint; retest PASS. Không sửa source pins hoặc silently accept old approval. **Final developer và independent isolated QA: build/typecheck PASS,489/489 tests PASS,0fail/cancel/skip** (474baseline+6root+9QA). Counts/provenance/negative evidence ở QA-REPORT.md, results/verification.json và checkpoint.

## Closure và gate

Phần headless E06 chỉ chốt sau developer + independent isolated final QA. Default graph, pins, counters, core/handoff, explicit interrupted recovery và operator unlaunched handling phải có evidence; không bắt autonomous scheduler như requirement mới. Native/OS/credentials/real owner identity/Git merge/artifact materialization/UI/product release vẫn gate riêng và không được gọi PASS từ các tests này.

Nếu scoped closure đạt, conditional Phase6 của owner cho bắt đầu E07 Development Studio trên isolated branch; không tự bật native/merge hoặc Phase7/release/deploy. Mốc đầu Phase6 read-only main/renderer contract và studio read service, chưa claim Electron/React UI đã xây hoặc cấp privileged mutations cho renderer.
