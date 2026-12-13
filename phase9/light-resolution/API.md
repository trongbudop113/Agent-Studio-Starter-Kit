# Hợp đồng UI owner resolution

Mở trên host schema30 có teamGates/TeamUiHost rõ ràng. Schema29 vẫn đọc/nhận/từ chối theo contract cũ; không có resolve capability. Default/managed không tự bật schema30.

Dùng `readTeam`/`writeTeam` và fixed channels đã có; không thêm generic invoke.

Request resolve: `requestId`, `kind: resolve`, `runId`, `revision`, `deliveryHash`, `rejectionHash`, `action: rework | requirements-conflict`, `reason`. Strict key/byte limits và canonicalization; renderer không gửi approvalRef, role quyền hoặc target node.

Handoff DTO thêm optional `resolution`: `required`, `canResolve`, `reportsReady`, exact `rejectionHash`, `rejectionReason`, `attempts`, allowed `actions`. Missing report hoặc outstanding rejection khóa accept; resolution hash phải khớp latest reject, action chỉ có khi current work recipient hợp lệ. Main projection không tự cấp quyền: commit luôn kiểm lại project/document/gates.

Native confirmation nêu run/receipt/action/reason và outcome return source/Analyst hoặc pause khi hết budget. Cancel không đổi revision. Commit dùng owner authority + transaction guards của9.5; per-offer3rejects HOẶC run-wide3resolutions đều dừng owner. Không reset counter hoặc tự dispatch.

ACK retry dùng cùng requestID và immutable receipt lookup; không hỏi dialog, advance, nhận readback hoặc gọi worker lần nữa. Receipt lịch sử không renew current admission authority. Unknown outcome khóa thao tác mới và giữ yêu cầu cũ. Render text bằng React, không renderHTML từ artifact/rejection reason.

Giới hạn read5s/stale15s/write120s và lifecycle fences giữ nguyên. UI timeout ACK thử qua existing deterministic test clock; không claim120s wall-clock proof. Native/readOnly/approvalRef là trusted-host contract, chưa signed owner/model/OS enforcement proof. Release BLOCKED; native/merge OFF.
