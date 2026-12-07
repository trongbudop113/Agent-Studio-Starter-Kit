# Phase 6 — Màn hình Accounts chỉ đọc

Ngày2026-12-03, nhánh codex/phase-6-development-studio. Owner cho tiếp tục Phase6; native và merge vẫn tắt. Phase8 chỉ planned theo ADR017, không kích hoạt phase/provider/auth/network/deploy mới.

## Implementation và kết quả kỹ thuật

Đã thêm sidebar Accounts với keyset catalog100/page, account UUID/name/provider/revision/archive, trạng thái auth đã ghi và Agent hiện được gắn theo registry. Account, Agent và Role độc lập. Detail hiển thị tối đa10binding IDs/agent names/timestamps, có truncation. Global account/assignment/history được ghi rõ; project root grant là context fence, không tự cấp quyền auth/binding.

Dữ liệu từ journal được đặt tên recordedStatus/recordedAuthenticated/recordedIdentityVerified và recordedRunning/QuotaPause/AuthPause. OperationPending chỉ là row chưa đối soát, không worker proof. StatusCheckedAt=null, liveStatusVerified=false; UI nói rõ thời điểm kiểm tra/quota còn lại/liveness chưa biết. Không vẽ quota hoặc progress giả, không suy ready thành quyền dùng provider.

Database account reader dùng explicitSELECT columns, không đọc profile_id hoặc auth store, không gọi getAccount/listAccounts spread. Account/binding/pending/execution state cùng transaction snapshot, catalog query101rows để xác định next cursor rồi xuất100, history11→10. Current assignment và history LEFTJOIN agent kèm validation; raw booleans phải0/1, enum/time/UUID/name/assignment invariants strict. Read-only schema20 không thêm migration hoặc thay đổi registry/account-manager behavior.

Fixed readonly studio:accounts-read và frozen readAccounts bridge; exact bounded request2048bytes, valid requestID/UUID/cursor, dense arrays, field/flag/correlation checks, fixed redacted errors. Main kiểm sender/main-frame/document URL, current project authority trước/sau. Renderer generation bỏ response cũ khi refresh/page/unmount, root revoke loại catalog/detail. Không trả profile/path/token/operationId/approval hoặc provider diagnostics.

Reconnect/disconnect/auth-refresh/bind buttons disabled, có lý do native integration chưa khả dụng. Làm mới chỉ đọc lại metadata. Không endpoint mutation, provider adapter hoặc AccountManager composition; không account rotation hoặc process/auth side effects. Đây là metadata screen scoped, chưa phải account auth integration đầy đủ theo docs06/08.

## Findings và kiểm thử

Independent QA-AC01 bắt actual business projection failure trước fix: INNERJOIN bỏ orphan binding nên tài khoản có thể trông như unassigned. Giữ qa-orphan-before-fix.log/json và source hashes. Fix LEFTJOIN +validate agent presence/raw flags cho active assignment và history; corrupt metadata fail closed. Independent snapshot test dùng WAL writer kiểm đồng nhất account/binding/pending states; không materialize profile.

Developer7 focused/typecheck PASS; independent8 focused/typecheck PASS. Actual Accounts8/8Electron PASS sau fixture locator correction. Initial actual4/8FAIL vì test chọn .account-flags ở dòng đầu UUID-sort thay vì account UUID cần kiểm; sửa locator, không sửa nghiệp vụ để che lỗi, giữ original logs. Bao gồm readonly metadata/assigned/history, unavailable controls/no mutation API, foreign preload/extras/actions rejection, unknown/archive/quota labels/plaintext, revoke/late response fencing, reopen không auth refresh, compact focus.

Đã xem catalog1100×760 và compact760×540 actual screenshots: text/status warnings/column layout/focus rõ ràng, table wrap giữ viewport; không full accessibility hoặc native human auth qualification. Developer default scripts/check.mjs giữ concurrency4/testcap90s/build60s: build/Ccompile/typecheck và737/737tests PASS,0fail/cancel/skip, Node command76.009s. Regression14modes cũ106 và mode mới8 đều PASS, tổng114/114actualElectron. Independent fresh copy316sourcefiles và20copied pinned dependency trees không đổi trước/sau chạy. First default90 build/C/typecheck và737/737tests PASS,0fail/cancel/skip; Node command63.073s. Freshbundle và15actualElectron modes114/114PASS; reviewer xem catalog/detail/compact3ảnh. Không retry/fallback/cap change. Dependencies gồm1099regular files+14symlinks được đối chiếu version/hash/size/mode/link, không cold npm ci/tải độc lập/publisher signature proof.

## Rủi ro, blocker và phần còn lại

Stored metadata có thể stale; không timestamp auth đáng tin, không freshidentity/quota/liveness/worker cleanup proof. Names/UUID/provider/assigned history là global metadata; không tenant-isolation attestation. Read-only authentication controls giữ unavailable; mở các thao tác đó cần official auth/terms/host/credential isolation/current permission/cancel/recovery gates riêng và owner scope phù hợp.

Current filesystem checks không là atomic OS sandbox trước compromised same-UID host; SQL projection/invariants không thay publisher/signature/security qualification. Keyset pagination không snapshot xuyên nhiều requests. Truncated history refs không phải rebind approval, không tự sửa orphan data hoặc xóa registry rows.

Phase6 vẫn còn Rules/Workflow editor/Logs/Settings, requirements version/edit, recovery mutation/trusted supervisor, content/Git verification và closing acceptance; Accounts live auth chưa đóng. Native/merge OFF; phase8 extensions không triển khai trong mốc này.
