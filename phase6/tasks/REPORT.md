# Phase 6 — Task detail và hồ sơ review trong journal

Đã nối task detail chỉ đọc từ journal qua main/preload/IPC lên React, trên codex/phase-6-development-studio. Native/merge tắt. Không gọi provider thật, đăng nhập, đọc credential/token, dùng production data, Git command/file/config, deploy hoặc Phase7.

## Triển khai và phát hiện kỹ thuật

WorkflowRepository.inspectTask kiểm project+run trước materialize; foreign run kể cả state corrupt không được đọc. Toàn bộ cursor/counts/timeline/steps/review trong một journal transaction snapshot. Không thêm schema hoặc mutation statement: vẫn schema18. Transaction helper hiện dùng BEGIN IMMEDIATE, giữ consistency với writer và rollback/release khi lỗi; đây không phải OS-level read-only DB handle.

DTO chứa workflow summary, root taskId/agentId, tổng số, flags truncated và50events/steps cuối theo revision. Event chỉ revision/type/nodeId; không eventId/raw payload/approvalRef. Type ngoài allowlist thành unknown cố định; recovery enter/resume và operator reconciliation có nhãn riêng. Step chỉ executionId/node/revision, nullable actual execution state và admitted/cleanupConfirmed/finished/reconciled riêng. Terminal hoặc cleanup không được suy thành test/handoff thành công. Recovery entry có thể chốt source step interrupted, không phải execution completed.

Latest review proposal được tra riêng khỏi timeline50event. Snapshot proposal, purpose/node/revision, artifact/commit/proposal hashes và event quyết định ngay sau proposal phải khớp cùng exact proposal/hash/commit. Review có pending/approved/rejected/unknown; analysis commit=null. Không lấy approval cũ của visit khác, không false-pending vì proposal nằm ngoài cửa sổ. Không có proposal thì review=null, không bịa approval hoặc commit hiện tại.

Kind task chỉ nhận requestId/runId qua fixed studio:read; renderer không chọn project/path/command hoặc action. Existing sender/mainFrame/document checks và current project root fence áp dụng trước inspection. DTO validator kiểm primitive/exact keys, dense arrays, totals/truncation/order, không future revision, execution/coherence và pending review đúng current approval node. Clone/freeze dữ liệu hai chiều. Không raw actor/context/requirements/account/binding/permissions hoặc receipt references trong response. Preload vẫn chỉ require electron; renderer không Node/database runtime.

TaskView thể hiện identity, workflow node/version/revision, timeline, execution facts và hồ sơ review. Agent được ghi rõ là agent của workflow, không giả định đó là child worker đang chạy. Running là trạng thái lưu chưa xác minh liveness. UI giữ task selection khi refresh, đồng thời refresh list và thay selected summary bằng cùng snapshot task; bỏ stale detail/rows khi lỗi hoặc path fence. Không có nút approve/run/merge. Review luôn báo chưa đối chiếu repo/Git diff và chưa xác minh owner identity; repositoryVerification cố định not-checked.

## Phạm vi Git và giới hạn review

Mốc này cho xem commit/artifact/proposal hashes và quyết định đã ghi, chưa gọi là Git read/diff tooling hoàn chỉnh. Root directory registration không tự chứng minh repository đáng tin hoặc process sandbox. Tài liệu [Git configuration](https://git-scm.com/docs/git-config) mô tả includes và hook-based fsmonitor/external diff configuration; các khả năng đó cần được xét trong host boundary trước khi chạy Git trên repo chưa kiểm chứng. Đây là lý do giữ actual Git execution ở gate sau, không đổi yêu cầu Git tooling thành PASS.

Không đọc .git/config, HEAD, repo file contents hoặc chạy Git trong milestone. Commit hash là giá trị ghi trong proposal, chưa xác minh object tồn tại, diff/artifact tương ứng hay branch hiện tại. ApprovalRef backend vẫn trusted application contract, chưa signed/authenticated owner authority. Native/merge không được bật theo quyết định hiển thị.

## Kiểm thử và QA

Developer build/typecheck và534/534tests PASS,0fail/cancel/skip:520baseline+6root+8QA. Root kiểm persist/reopen/no mutation, exact merge approval metadata, interrupted recovery facts, unknown event redaction, transaction lock/release cả success/error và request snapshot/authority deny. QA kiểm foreign corrupt scope, real core reservation→completed/cleanup→finished tách biệt, exact rejected/latest proposal, malformed/sparse/totals/raw payload/fake verification, root gate,55operator withdrawals và55work-node history với proposal nằm ngoài50events.

Captured QA-T01 FAIL: transport DTO có pending review ở node work được chấp nhận. Đã thêm pending current approval status/node và visible proposal/decision event coherence. Initial source/dist/test/log hashes giữ ở results/qa-negative-initial; independent focused retest8PASS. Compile candidate sau fix gặp nullable reference narrowing, đã sửa local immutable revision alias; không gọi compile error là business runtime finding. Không hạ gate để đổi FAIL thành PASS.

Actual Electron developer21checks PASS:10desktop security/baseline,5project persistence/path gate và6task checks. Task fixture đi qua real fake-provider core/handoff3steps tới pending merge proposal, actual IPC/React, exact main-fixture approval cập nhật sau refresh và selection giữ nguyên, mutation/scope denial, permission fence bỏ stale review, grant restore và compact viewport không page overflow. Main fixture ghi synthetic approval phục vụ test, không cung cấp privileged production IPC hoặc claim user approval thật.

Ảnh task timeline/executions/pending/approved/fenced/compact được capturePage sau frame sync; đã kiểm trực quan. QA độc lập đạt build/typecheck534/534PASS, fresh desktop buildPASS và actual Electron21/21PASS; reviewer mở xem13ảnh cuối, không blocker trong scope. Sourcecopy195files và20installed dependency trees được kiểm trước/sau. Final verdict và provenance tại QA-REPORT.md; checkpoint tại results/checkpoint.json. Không cài dependency mới; chỉ đọc official Git docs trên mạng, không account/model/API/network execution.

## Cách chạy, rủi ro và bước tiếp

Build: node node_modules/typescript/lib/tsc.js -b; node scripts/build-desktop.mjs. Regression: node scripts/check.mjs phase6/tasks/results/developer. Electron: python3 scripts/test-desktop.py <output-directory> với mode trống, projects hoặc tasks. Mỗi lần dùng journal/HOME/profile synthetic riêng và Electron sandbox bật. Commands/evidence riêng ở results/developer*, results/qa-isolated và QA manifest.

Read snapshot hiện giữ reserved writer lock trong thời gian projection;50returned rows không là chứng minh latency trên DB lớn hoặc filesystem chậm. Số lượng query được giới hạn theo50rows, nhưng count/latestproposal còn phụ thuộc lịch sử của run. Chưa production performance/realtime subscription hoặc đa nền tảng; actual runtime chỉ macOS arm64/Node24. Dependency reuse không coldnpmci/publisher-signature proof; XState skipLibCheck limitation từ milestone cũ giữ nguyên.

Task detail hiện là read view của workflow-backed tasks. Chưa task create/edit, acceptance criteria/evidence body viewer, scheduler, project management UI hoặc authenticated approval/operator actions. Chưa arbitrary execution event viewer, Git diff/repo verification hoặc merge authority. Tiếp theo cần safe Git host/read-review và controlled operator UI theo milestone/QA riêng. Chưa wholePhase6/Phase7/release; native/merge vẫn tắt.
