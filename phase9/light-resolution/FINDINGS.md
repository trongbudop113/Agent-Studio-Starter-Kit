# Findings — UI sáng ấm và owner resolution

- Owner yêu cầu tông sáng ám vàng nhẹ thay baseline dark. Dùng semantic tokens tại style.css cho canvas/surface/sidebar/text/muted/border/focus/status; không phủ filter lên app hoặc detach palette từng màn hình. Nhân vật pixel giữ màu minh họa; floor/card theo nền chung.
- Sửa BrowserWindow background sang cùng nền ngà để tránh flash tối trước CSS. Masters AgentProgress/Reports/Team tăng version2; current consumer targets đổi sang light. Giữ nguyên toàn bộ evidence/runner lịch sử dark.
- Team wire có nhánh resolve riêng, strict keys và canonical payload; không nhận approvalRef/target node từ renderer. Main xác thực project/document/rejection/delivery/revision, hỏi native confirmation và gọi transaction resolution có guard.
- Read DTO phản ánh reportReady/outstanding rejection: canAccept=false, reason/attempts/actions và canResolve. Validator ràng rejectionHash với latest reject và recipient/status hợp lệ.
- Canonical ACK lookup dùng đúng thứ tự backend request; same-ID trả immutable receipt, không hỏi native hoặc advance lần nữa. Không tái xác minh lịch sử thành quyền admission hiện tại.
- Root actual schema30 Electron9checks PASS trong developer-resolution-second: cancel owner giữ revision, resolution về source không tạo worker, correction readback mới,7reports xuyên Analyst rerun→Designer→Developer→QA fail→fix→QA pass.
- Fixture failures giữ nguyên: consumer negative theme từng dùng light làm giá trị invalid trước đổi baseline, sửa thành dark để giữ negative assertion; schema30 correction offer mới chưa có receipt nên old latest.decision assertion được sửa thành null. Không sửa runtime hoặc giảm cap để vượt lỗi fixture.
- Warm navigation probe40states PASS, sampled enabled text contrast tối thiểu4.959:1, không horizontal overflow. Probe default22 không có projectHost nên chỉ chứng nhận shell/navigation/safe-error states; populated business panels phải dựa full GUI/matrix. Không gọi đây là mọi app-state hoặc full WCAG certification.

Final qualification/counts/independent QA được ghi riêng sau freeze. Release BLOCKED; native/merge OFF; không default/managed30 rollout, auth thật, network, install, sign/deploy/merge.

## QA phát hiện trước chốt

Sau lần freeze đầu, independent probe tái hiện cùng offer bị reject3lần rồi resolve rework đưa về source nhưng không thể fresh readback vì per-offer cap đã hết. Sửa target paused-owner khi per-offer rejections>=3 HOẶC run-wide resolution attempt>=3, giữ cả hai budget. Native confirmation nêu outcome pause khi hết budget; thêm ca QA riêng. Qualification trước fix giữ riêng; chỉ qualification fresh cuối được dùng chốt.

## ICC trong pipeline ảnh

Independent exact pixel audit phát hiện682pixel ở40tile lệch tối đa1channel, alpha255/DPR1/geometry khớp. Tile PNG có iCCP276bytes, composite không có ICC. Không phải CSS/runtime drift. Probe giải mã PNG retained trước compose khớp tuyệt đối40/40, PNG cũ giữ nguyên. Sửa duy nhất tests/consumer-matrix-desktop-smoke.mjs để compose từ decoded retained PNG thay raw platform bitmap; giữ auditor Buffer.compare===0, không tolerance. Before/after/diff và hash/size/mode ở results/matrix-png-normalization. Original allsource unchanged=false; runtime/Node unchanged=true. QA chạy lại cả4matrixtargets/pixel và40nav trên finalqualified mapping492inputs; không chạy lại Node hoặc GUI không liên quan.
