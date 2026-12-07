# Phase5 — Workflow persistence/run pinning và XState

Owner yêu cầu chốt independent QA foundation rồi triển khai milestone này. Same reviewer đã hoàn tất isolated418PASS; checkpoint `phase5/foundation-completion/results/checkpoint.json` nối với pending checkpoint cũ, không sửa lịch sử thành PASS. Branch codex/phase-5-workflow, chưa commit/merge/deploy.

## Implementation

Schema14 thêm workflow_versions, workflow_runs, workflow_run_revisions và workflow_run_events, có append-only triggers. Publish dùng version CAS + authoritative live registry catalog; get/version recompute immutable graph/hash và giữ historical selectors không tự đổi theo latest catalog. Create run pin exact workflow ID/version/hash/project/task/agent, một run cho task; không restart/reset run bằng ID khác. Version mới/Designer không thay graph/counters của run cũ.

Task guards ở create và mọi transition/proposal kiểm project/agent/live role, active execution kể cả hết hạn chưa fence, quota/auth pause, unresolved action ledger, memory workflow và first-admitted task workflow. Metadata transitions không reset execution/policy/account/quota/claims hoặc chạy core. Rule workflow ID và run workflow version/hash là hai lớp riêng; future core integration phải dùng cả hai, không suy pin hiện tại là full workflow admission cho execution.

XState5.33.4 compile graph sang stable state aliases, chỉ assign counters/typed transitions, không invokes/spawns/timers/provider/command/network/Git. Actor restore từ persisted snapshot, send event và lấy persisted snapshot trong synchronous SQLite writer transaction; snapshot/run revision/event receipt cùng commit. DB authoritative, không giữ actor sống qua request. Không replay invocation khi reopen. Cách persist/restore dựa [official XState v5 persistence](https://stately.ai/docs/xstate/v5/persistence); không dùng beta v6 hoặc custom interpreter thay XState.

Expected revision CAS chặn stale writer; event ID unique trên run và hash bind original expectedRevision+exact event payload. Exact retry với original expectedRevision trả original receipt ngay cả cursor đã tiến; cùng ID khác payload hoặc revision bị chặn. Retry không increment counters hoặc chạy thêm transition. Pending proposal/approval được lưu trong immutable run revision, event metadata-only.

Global QA-failure count không reset qua nodes/loops/restore; lần thứ3 chuyển owner pause trước thêm development retry. Retry counters mỗi edge cũng monotonic; đạt bound chuyển exhausted owner pause. Node done/pause terminal, chưa có resume/quota reset endpoint. Đây là runtime **metadata** counter enforcement, chưa end-to-end QA/fix execution của AC07.

Approval node cần propose-approval trước, bind run/version/hash/node visit/revision và artifact hash; merge declaration bắt buộc exact40hex commit. Approved/rejected yêu cầu matching proposal/artifact/commit + bounded approval reference. Revisit node không dùng lại proposal cũ. Metadata done không thực hiện Git merge; approval reference chưa owner authentication/signature.

## Dependency và compiler

XState5.33.4 được tải public official npm tarball, kiểm sha512 registry integrity và bounded regular-file extraction, không npm config/cache cá nhân/install scripts. Bằng chứng `results/xstate-install.json`. Package/lock khai báo exact version, database internal dependency/reference tới workflow-engine. Không external package khác.

XState declaration setup.d.ts không tương thích exactOptionalPropertyTypes của TypeScript5.9.3; log lỗi ở xstate-declaration-compatibility.log. Bật skipLibCheck để bỏ kiểm declaration libraries; source dự án vẫn strict/noUncheckedIndexedAccess/exactOptionalPropertyTypes và test typecheck. Không patch node_modules hoặc nới business types. Đây là hạn chế compiler/dependency đã ghi nhận, không gọi declaration suite PASS khi flag cũ lỗi.

## QA và tests

Root10 tests gồm publish/CAS/new Designer old pin, actor restore và third QA failure, exact idempotency, proposal mismatch/old visit, terminal quota/cancel/error/auth, SQL event receipt rollback, real SIGKILL sau transition commit và genuine13→14 migration/immutability. Baseline418 và root10 đạt428PASS trước negative snapshot QA.

Independent QA bắt2 actual FAIL ở pure snapshot API: actor payload chưa deep-freeze và counter âm có thể đi qua nếu outer/actor counters khớp. Đã deep-freeze toàn snapshot, strict normalize schema/known retry keys/bounded safe integers/QA totals/state-status-value-context/empty children-history, third failure phải owner pause. DB get cũng verify snapshot trước trả; không coi checksum là đủ cho pure API. Giữ FAIL và retest logs. **Final developer và independent isolated QA: build/typecheck PASS,436/436 tests PASS,0fail/cancel/skip** (418baseline+10root+8QA). Evidence/sign-off tại QA-REPORT.md, verification.json và checkpoint. Isolated source147files/fourdependencytrees384files đã đối chiếu hash, không cold npmci proof.

## Giới hạn và bước tiếp

Milestone là durable metadata orchestration, không tự launch core/provider hoặc nhận tool/model event chưa trusted. Role/permission declarations chưa được intersect với execution admission trong workflow runner; việc này phải hoàn tất ở milestone integration trước auto execution. Typed handoff artifact schema/evidence và real approval authority còn tiếp theo. Run pin/proposals/snapshots không signed attestation, không chống DB owner forge file/drop triggers; user-supplied XState machine hoặc arbitrary snapshot không là input của repository.

Run pauses terminal và task chỉ có một run trong scope này; không restart/copy/migrate/resume policy mới. Globalqa counter/budgets giữ conservative; chưa scheduler hoặc approval cho reset. Whole Phase5/AC07/product E2E chưa đóng. Native/OS/credential gates giữ riêng, merge vẫn tắt; không Phase6/UI/release. Bước tiếp: controlled workflow→core admission/typed handoff, tiếp tục bảo toàn rules/context/actions/quota fences và independent QA trước enablement.
