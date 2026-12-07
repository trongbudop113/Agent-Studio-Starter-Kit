# Phase 4 — Acceptance và gate review

Owner yêu cầu tiếp tục sau durable actions checkpoint. Phạm vi lần này: đối chiếu E05/docs11, các acceptance liên quan và ADR013–014 với implementation, tests, evidence; sửa lỗi headless cụ thể nếu phát hiện. Không tự đổi requirement, đóng toàn bộ Phase4, chuyển Phase5, bật native/merge hoặc thử tài khoản thật.

1. Xác minh chuỗi năm milestone Phase4, checkpoint predecessor và immutable evidence; đối chiếu current source/requirements với actions checkpoint.
2. Lập bảng từng yêu cầu: kết quả headless, bằng chứng, hạn chế và gate chưa đạt. Phân biệt yêu cầu Phase4 với workflow/UI/Git/release ở phase sau.
3. Independent QA audit source/evidence, không business edits; chỉ thêm/run tests khi có thiếu sót cần kiểm chứng hoặc code thay đổi. Không tái chạy suite không đổi chỉ để cập nhật ngày.
4. Lưu STATUS, report, QA và checkpoint mới; giữ nguyên lịch sử. Gate cần owner quyết định phải có kết quả cụ thể để review trước, không tự suy thành approval.
