# Phase 9.5 — Xử lý handoff bị từ chối và báo cáo bắt buộc

Ngày 2026-12-12 (Asia/Saigon). Owner yêu cầu triển khai và QA độc lập; giữ release BLOCKED, native/merge OFF.
Parent bất biến: [9.4 checkpoint](../team-ui/results/checkpoint.json).

1. Schema 30 opt-in trên reports29; khai báo gate trên run mới trong transaction tạo route. Không nâng default/managed hoặc nhận active legacy run.
2. Lệnh main/operator xử lý exact rejection receipt, revision và nội dung đã kiểm. Rework quay lại Agent nguồn; requirements-conflict về Analyst theo graph đã pin. Không tạo run mới, đổi Agent/account/requirements/skills hoặc tự dispatch. Lần xử lý thứ ba của cả run dừng owner, giữ QA/retry counters.
3. Giữ từ chối chưa xử lý ở trạng thái blocked; chỉ resolution hợp lệ mới cho readback mới. Packet correction mang lý do từ chối và audit cho Agent nguồn, như dữ liệu không tin cậy.
4. Offer/finish vẫn lưu kết quả nguồn để báo cáo có thể lấy proof. Review, acceptance, planning/admission tiếp theo phải kiểm phiên bản báo cáo mới nhất, nội dung/evidence hiện tại, cleanup và pending effects. Chỉ tuyến correction đã khai báo mới đi với báo cáo FAIL/BLOCKED. Toàn history giữ report FAIL và các version.
5. Hash toàn chuỗi report mới nhất vào delivery để đổi report làm readback/input cũ mất hiệu lực; kiểm lại sau callbacks và trước commit. Không coi narrative, receipt hoặc boolean readOnly là bằng chứng OS/model/signed owner.
6. Kiểm thử core/journal 3/4 role, report thiếu/sai/đổi, reject→rework/correction→fresh report/readback, bounded retries/restart/ACK, quota/auth/cancel; QA độc lập trên bản sao, hồi quy Node và GUI liên quan; checkpoint nối parent.

Không thêm channel IPC mới cho operator resolution trong mốc này. API nằm trong main và yêu cầu injected authorization + beforeCommit guard. Không install/network/auth thật/ký/phát hành/merge.
