# Phase 6 — Báo cáo đóng E07

Ngày 2026-12-04. Phase6/E07 đã hoàn thành theo yêu cầu gốc trong cấu hình native/merge tắt đã được duyệt. Independent fresh-final784/784tests và148/148actual Electron PASS; acceptance matrix/QA/checkpoint ràng buộc riêng trước khi kích hoạt Phase7 theo yêu cầu owner. Native và merge giữ OFF.

## Phần hoàn thiện trong một đợt

- Đủ sidebar Dashboard, Projects, Agents, Accounts, Roles, Rules, Tasks, Workflows, Logs, Settings. Projects/Tasks reuse panel đã có, không nhân đôi authority hoặc state.
- Dashboard đếm trạng thái journal thật trong tối đa100 run; hiển thị thời điểm đọc và giới hạn. Không suy ra worker liveness, quota hay tiến độ.
- Workflow editor node/edge có form trực quan, role/Agent selector, permissions, retry/exhaustion, load version/hash và validate trước publish. Core kiểm missing routes, role availability, unreachable nodes, bounded cycles và QA tối đa3. Controlled publish tạo version mới; run cũ giữ nguyên pin.
- Schema22 append-only workflow UI receipts, atomic lifecycle+receipt, historical replay/reopen, active catalog/old version CAS, main authorization tách riêng và native confirmation exact plan. Mặc định thiếu authorizer thì publish disabled; validation vẫn dùng được.
- Logs chọn run, tối đa50 transition metadata với truncation/total; không raw output, private approval/profile refs hoặc nội dung context.
- Settings báo cấu hình main thực tế, theme dark, schema, capability và gate disabled. Nhãn/trạng thái hệ thống có resources VI/EN; nội dung người dùng/rule/criteria giữ literal.
- Recovery dialog modal có keyboard/focus, binding nguồn/hiện tại, checkpoint refs, unknown age/missing data và current plan validation. Journal không lưu timestamp checkpoint nên tuổi hiển thị unknown. Thiếu supervisor thì confirmation disabled; không giả lập native restore.

## Kết quả đang có

Developer focused4 và independent focused9 đạt13/13; build/typecheck đạt. Developer full default concurrency4/test90s/build60s đạt784/784 trong73.630s. Closing actual Electron15/15 đạt: đủ màn hình; EN loading/error và old Accounts/Rules labels; Designer insertion thiếu routes bị chặn, thêm edges rồi validate/publish; cancel không ghi; run cũ giữ pin; task mới giữ criteria; reopen replay; compact keyboard/no overflow. 17mode hồi quy cũ133/133 cùng closing15/15 thành148/148 PASS. Independent lượt đầu784/784 đạt69.084s và148/148Electron PASS, nhưng visual review còn vài nhãn gate/scope/archive của English Rules chưa dịch. Giữ kết quả đó là superseded-label-review, không closing proof. Đã sửa nhóm resource nhãn/status cố định, bổ sung assertions English Off/shared/Not archived; final new15 và17mode133 đều PASS (148). Post-label focused13 PASS; TS/core business không đổi. Independent fresh current-label source cuối784/784tests PASS67.687s và18mode148/148Electron PASS. 351source files/20copied pinned dependency trees giữ nguyên hashes sau run (1099regular files+14symlinks); không cold npm ci/publisher verification. Developer Nodefull784 trước patch nhãn; sau patch resource/UI-only, focused13 và actual148 đạt. Independent cuối chạy full784 trên đúng source cuối, không suy ra PASS từ lượt superseded.

## Corrections được giữ riêng

Source inspection phát hiện helper TypeScript chuyển nhãn dùng sai arity updateJsxExpression, làm mất expression trong một số component. Đã giữ snapshot/correction record, khôi phục15 file từ historical source snapshots đúng SHA baseline và chuyển lại với signature đúng trước desktop acceptance. Đây không phải source đã được chốt PASS.

Developer initial focused4/4 đạt nhưng typecheck test thiếu narrowing union; sửa annotation trước full suite. Independent focused initial8/9 có fixture nhầm graph_json/body_json, corrected final9/9; không gọi là lỗi nghiệp vụ. Closing desktop initial7 checks đạt rồi helper loading tự chờ response đang giữ; sửa helper, candidate15/15 đạt cùng cap. Evidence gốc không xóa/ghi đè. QA source findings recovery SQL/strict ISO đã sửa trước runtime repro, không gọi là captured FAIL.

## Phạm vi đóng và gate chuyển tiếp

ACCEPTANCE.md phân biệt E07 bắt buộc với gate tự thêm và native/security/release carryovers. Không yêu cầu chỉnh task criteria/version, generic artifact verifier hoặc chứng minh universal cold-start chỉ để đóng UI phase. Không bỏ yêu cầu gốc.

Native/live auth, credential/process isolation, actual owner/supervisor, artifact content verification, finite Git qualification và signing/notarization/release tiếp tục có gate riêng. Không provider/account thật, token, network/install, merge/deploy hoặc Phase8 activation trong đợt này. Copied pinned dependencies không phải cold npm ci hoặc publisher provenance.

Closing QA đã đạt; sau checkpoint verification, thực hiện yêu cầu owner tiếp Phase7 security/E2E/packaging. Phase7 activation sẽ có ADR/baseline riêng, không sửa checkpoint Phase6 hoặc tuyên bố release đã đạt.
