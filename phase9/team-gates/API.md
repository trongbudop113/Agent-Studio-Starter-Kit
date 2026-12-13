# Main/operator API — team gates

Opt-in journal: `teamGates: {authorize(plan)}` cần reports/handoffs/routing/taskSkills đầy đủ. Schema30 không tự bật ở default22/dev25/managed29. Authority trả `{approvalRef}` đồng bộ hoặc null; host kiểm owner/project/lifetime ngoài model, reference không tự là chữ ký.

Run mới qua `journal.teamRoutes.create` được enroll gate atomically. Run đã chạy trước khi nâng không được tự retrofit; thiếu declaration chặn admission.

`journal.teamGates.resolve({requestId,runId,revision,rejectionHash,action,reason}, beforeCommit?)`:

- Action `rework` trả source node/Agent đã pin; `requirements-conflict` dùng tuyến graph nguồn về analysis.
- Exact latest rejection/delivery và current revision; chưa có worker reservation chưa giải quyết hoặc pending side effects; report hiện tại hợp lệ.
- Run-wide attempt3→paused-owner; không reset counters, sửa graph, đổi requirement hoặc tự launch.
- Receipt append-only, exact same-ID retry sau restart trả kết quả cũ, conflicting retry bị chặn; trước trả receipt lịch sử vẫn kiểm quyền hiện tại. Guard cuối phải đồng bộ, có thể throw để hủy.
- Sau resolution phải preview/readback mới theo revision, báo cáo/history pins và packet correction; old acceptance không thể đi tiếp. Worker nhận rejection reason + resolution provenance, nội dung được đánh dấu untrusted.

`journal.reports.progression(executionId)` là main-only verification: latest report/version, exact source/offer, current evidence/verified tests/role evidence/cleanup; missing hoặc report không hợp lệ chặn progression. Report FAIL/BLOCKED chỉ hợp lệ khi source offer khai báo correction, không đưa trực tiếp sang owner approval.

Offer+finish lưu cursor nguồn trước report; đây là archival state, không phải admission/review authorization. Gate kiểm toàn history completed source (giới hạn100, quá giới hạn block) và pin hashes vào delivery. Quota/auth/cancel/error vẫn được lưu terminal pause khi thiếu report; không gọi worker tiếp theo.

Không thêm IPC/renderer authority. Release BLOCKED; native/merge OFF.
