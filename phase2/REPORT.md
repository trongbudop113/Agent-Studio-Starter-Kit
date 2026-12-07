# Phase 2 — Account, role, agent và binding registry

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Nhánh `codex/phase-2-registry`. Owner đã duyệt “tiếp phase 2”; ADR-010 ghi chuyển gate từ Phase 1 (91 tests và scoped QA PASS). Không thay kết quả lịch sử Phase 0/1.

## Implementation

SQLite schema v2 thêm role/agent/account metadata, binding history, approval references và execution identity snapshot. Registry/journal dùng cùng connection và BEGIN IMMEDIATE; bind/unbind và execution admission không dựa vào memory preflight. Managed mode bật bằng `{requireBindings:true}` được lưu bền; reopen với constructor cũ hoặc false không bỏ gate. Begin bắt buộc binding/account/provider/profile khớp và active, account ready + identity verified; một execution running mỗi agent/account.

Role/agent/account dùng UUID, optimistic revisions và archive giữ lịch sử. Thêm Designer bằng dữ liệu; đổi tên role tăng revision, execution trước đó giữ role ID/revision/name và agent name đã pin. Không có role name hardcoded trong core; workflow versioning/rules contents thuộc phase sau. Account profile reference opaque, không credential path/token payload. Account getter/list chỉ metadata allowlist; field lạ ở mutation input bị reject. Name/label là text người dùng nhập, không hứa tự nhận diện mọi secret trong arbitrary text.

Một binding active mỗi agent và mỗi account, phù hợp single-writer profile runtime. Rebind giữ agent UUID, kết thúc binding cũ và thêm binding mới trong cùng transaction; CAS expected binding tránh hai caller ghi đè nhau. Từ lần gán thứ hai (kể cả qua unbind) phải có owner approval ID + policy review reference được lưu. Đây là **tham chiếu do trusted application xác minh/cấp**, chưa có approval authority/UI hoặc chữ ký chống giả; không lấy dữ liệu model làm quyền.

`@agent-studio/account-manager` nhận injected ProviderRegistry và managed journal. connect/refresh chỉ gọi official authenticate/status của adapter khi được yêu cầu; không mở browser khi execute. Manager.bind kiểm provider policy/capability registry; manager.execute resolve binding từ DB, không nhận override account/provider/profile. Journal vẫn kiểm lại trong transaction để chống race ở bước resolve. Core chỉ được thêm tham số profile vào begin; không import provider implementation.

Account auth/status dùng operation reservation trong DB suốt async await: bind, mutation và execution bị chặn trong lúc chưa có kết quả. Metadata status chỉ ready/signed_out/unknown từ SDK; disabled là trạng thái archive local, không nhận từ provider. AccountManager bỏ raw extras/error; không lưu email/token. Auth/status failure không giả success và trả fixed code. Status là metadata cache, không bảo đảm session remote vẫn valid ở thời điểm execution sau đó.

## Quota, leases và cleanup

Execution running chặn rebind/unbind/archive/status/agent role change kể cả lease hết hạn nhưng chưa reconcile. Reconcile fence execution expired thành interrupted trước khi thay binding. Paused_quota chặn đổi binding/account, status reset và execution task mới trên cùng agent/account; task pause cũ vẫn được journal giữ qua restart. Không auto retry, rotation, fallback hoặc gỡ pause theo timer.

Operation reservation survive restart, không tự timeout/xóa stale lock: sau crash có thể cần operator reconciliation ở trusted boundary. `endAccountOperation` cần đúng operation reference; chưa có recovery UI. Không tự đoán remote login đã kết thúc. Managed adoption của DB legacy có running/paused_quota bị từ chối, không tự nhập hay đổi mapping account lịch sử.

Giới hạn Phase 1 giữ nguyên: terminal cancelled có thể commit trước adapter process đóng hoàn toàn; binding guards dùng durable execution state/lease, không chứng thực remote acknowledgement. Caller phải consume/return stream và đợi supervisor cleanup trước hành động phụ thuộc worker đã dừng. Profile admission của adapter vẫn fail-closed khi cleanup lỗi. Đây không phải remote rollback, enforcement OS cho untrusted hoặc shutdown supervisor đầy đủ.

## Kiểm chứng và evidence

Tests mới kiểm CRUD/revision/archive, reopen UUID/history, approval/CAS và account exclusivity, lease expired chưa reconcile, thêm Designer/rename role khi run còn hoạt động, quota sau restart không rebind/reset/override, managed gate raw journal/core, metadata extra fields, v1 migration/history và legacy adoption blocker, async auth/status locks. Hai process SQLite thật tranh rebind: một winner, một CAS conflict.

Ba integration cases chạy AccountManager → core → CodexAdapter → stdio App Server child fixture → SQLite cho complete/quota/cancel; kiểm stable IDs/snapshot, quota không launch lại, không lưu account email. Không chạy real CLI/model/network/account hoặc đọc auth/control/profile thật. Fake/demo identityVerified là metadata synthetic được ghi rõ, không thay real identity evidence.

Lượt developer đầu có một FAIL do assertion test sai: đòi operation mới bị reject sau status failure dù failure không đổi revision và đã release lock. Đã sửa assertion để kiểm revision giữ nguyên và operation mới được cấp/release; giữ log `results/developer-first/`, không sửa thành PASS. QA độc lập cũng phát hiện type Account.status thiếu disabled cho local archive và provider setter nhận disabled ngoài SDK; implementation đã tách union local/provider để sửa. Evidence/retest ở QA-REPORT.md.

**Kết quả cuối: build PASS, typecheck PASS, 110 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở cả developer, independent QA và clean-copy run. Tổng gồm 91 regression Phase 1 + 14 developer cases Phase 2 + 5 QA cases mới. Environment Node v24.22.3, macOS arm64; không đánh đồng số suite với số AC đạt.

| Check | Command / evidence | Kết quả |
|---|---|---|
| Developer cuối | `node scripts/check.mjs phase2/results/developer-final` | Build/typecheck/110 tests PASS |
| Independent QA | `node scripts/check.mjs phase2/results/qa` | Build/typecheck/110 tests PASS |
| Clean copy không node_modules/dist/tsbuildinfo | npm pinned ci --offline --ignore-scripts, rồi check | Install/build/typecheck/110 tests PASS — results/repro/ |
| Fixture demo complete/quota/cancel | `node scripts/phase2-demo.mjs [scenario]` | completed / paused_quota / cancelled đúng; stable agent + role snapshot — results/demo/ và results/repro/ |

QA thêm cases: approval snapshot trước async provider validation, tách local-disabled khỏi provider status, pending operation fail-closed qua reopen, stale binding bị reject sau capabilities await và unbind/rebind vẫn cần approval. Chi tiết và source/evidence hashes tại QA-REPORT.md, results/qa/. Không có finding implementation chưa xử lý trong suite cuối. Source/requirements/evidence checkpoint tại `results/checkpoint.json`.

**Blocker cho mốc fixture hiện tại: không có.** Các gate production/provider enablement, stale-operation resolution và remote cleanup vẫn là giới hạn nêu dưới, không được bỏ qua bởi test PASS.

## Giới hạn và phạm vi còn lại

- Chưa Electron UI/IPC ACL, provider enablement, logout remote API hoặc quản lý credential; archive/disable metadata không có nghĩa remote logout. Claude tiếp tục deferred/disabled.
- Chưa portable recovery/native-session persistence, memory hoặc workflow engine của Phase 3+. Stable agent/history là nền tảng; chưa tuyên bố AC03/AC04 toàn bộ flow recovery đã xong.
- API registry/database là trusted application boundary; code cùng process/cùng UID có quyền mở DB trực tiếp không bị authorization framework này ngăn. OS/renderer permission enforcement vẫn cần riêng. SQLite synchronous/busy timeout chưa đo responsiveness UI.
- Quota pause và stale operation fail-closed có thể cần reconciliation chưa có endpoint/product flow; không tự nới guard để chạy tiếp.
- Không merge, deployment, commit hay chuyển Phase 3/release từ mốc này.
