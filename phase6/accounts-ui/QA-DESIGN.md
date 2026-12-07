# Thiết kế QA độc lập — Accounts UI chỉ đọc

Reviewer `/root/phase5_gate_review`, ngày 2026-12-03. Chỉ review thiết kế trước implementation, không business edits hoặc runtime PASS mới.

Baseline mới nhất là planning checkpoint Phase 8 SHA256 `f526f68e5832177b057acacbcdeb884047e46356fb87090c7998ebde879ffb87`: 30 requirements, 540 source hashes, 5 planning artifacts khớp. Predecessor Agent/Role và cả 319 historical artifacts của nó giữ nguyên, kể cả liên kết về checkpoint trước đó. Baseline 5 tài liệu đổi đã được owner cho phép ở ADR-017; không quay về baseline requirement hashes cũ hoặc sửa evidence lịch sử.

## Đối chiếu phạm vi

Docs/06 yêu cầu Accounts hiển thị provider/auth status/assigned Agent và reconnect/disconnect. Candidate hoàn thiện phần **read-only recorded metadata**, giữ reconnect/disconnect/bind/auth-refresh visibly unavailable; không coi disabled controls là qualification luồng native. Docs/08 vẫn yêu cầu official authentication/identity verification, account independence, no rotation khi quota và credential isolation. Không mở AccountManager/provider/account mutation ở mốc này.

Global registry label phải rõ: account, assigned Agent và binding history là toàn ứng dụng; current registered project/root grant là read admission context, không tạo project membership hoặc quyền điều khiển account. Production native/merge OFF giữ nguyên. Không hiển thị số quota, live identity hoặc progress chưa có bằng chứng.

## Data và IPC boundary

Fixed readonly `studio:accounts-read` và preload `readAccounts`; exact bounded kind/cursor/account ID, không generic invoke/commands/profile/path/action/auth receipt. Main constructor giữ project scope; exact sender/mainFrame/document URL và lifecycle/generation fences. Node/DB/profile access không vào renderer/preload.

Repository cần explicit columns, không SELECT* hoặc spread `getAccount()` có profileId. Catalog keyset 100/page, detail tối đa 10 binding history rows với explicit truncation; lấy account/assigned Agent/pending flag/execution-state flags trong cùng transaction để tránh mixed snapshot. Không trả token, profile ID/path, account operation ID/auth refs, approval/supervisor/policy refs hoặc raw error. Binding history chỉ tối thiểu IDs/Agent display/time/state cần thiết, không link thực thi hoặc account controls.

Auth status/authenticated/identityVerified phải là **recorded flags**, không biến thành fresh identity proof hoặc owner verification. Running/quota/auth flags dựa journal states, không khẳng định worker còn sống, lease hợp lệ hay quota còn lại. Không có timestamp xác minh trong schema thì không bịa verification age; thời điểm UI đọc không phải thời điểm xác minh provider.

Strict DTO validation gồm enum primitives, booleans/coherence, finite safe integers, representable dates, dense bounded arrays, stable keyset order/cursor, exact schema/correlation/project/account scope, canonical snapshot một lần và deep freeze. Corrupt/unknown metadata phải fail closed hoặc hiện unknown rõ ràng, không coercion thành ready/verified.

## Negative QA matrix

- Default global read với registered current grant; revoked/deleted/replaced project/root chặn read và UI bỏ dữ liệu cũ; unregistered project không mở fallback vô tình.
- Catalog 100/page/cursor boundaries/order/duplicate/truncation; detail 10+ history, missing account, wrong UUID và foreign ID/response correlation.
- Archived/signed_out/unknown/disabled/ready metadata và boolean contradictions; pending auth operation/running/quota/auth states được ghi đúng nhưng không claim live/owner/native verification.
- Snapshot account/binding/operation/state race; explicit field projection không đọc/transport profile auth metadata, no schema mutation hoặc provider calls.
- Sparse arrays, getter mutation, object enum coercion, oversized names/provider IDs, invalid timestamps, extra account/profile/path/operation/auth/command fields, forged native/merge/verified flags, redacted errors.
- Foreign actual renderer/window/subframe, reload cùng URL, closed document, stale async read/generation; fixed channel only, no mutation endpoint hoặc AccountManager composition.
- Actual Electron list/detail/empty/loading/error/disabled actions/keyboard/focus/compact layout; synthetic recorded auth/identity flags không được báo thành real provider qualification.

Giữ runtime failures và source/dependency provenance; independent full suite/actual Electron chỉ sau rootDONE/source freeze. QA không tăng timeout hoặc sửa production. Mốc chỉ đóng khi independent report/checkpoint đủ evidence; không đóng toàn bộ Phase 6 hoặc kích hoạt Phase 7/8.
