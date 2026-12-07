# QA độc lập — skill persistence và execution admission

Schema23 chỉ opt-in headless, không tự nâng managed protocol1/schema22. Execution và skill pin phải commit trong cùng SQLite transaction trước provider execute. Enrollment chỉ run controlled revision0 chưa có reservation; catalog/profile do synchronous trusted-host hook phê duyệt, default deny. Không lấy approval string từ renderer/model làm owner identity proof.

QA-SP01 đã tái hiện getter trong authorize options được đọc nhiều lần và chuyển undefined thành callback approve; old dist publish thành công ngoài dự kiến. Fix dùng plain data descriptors và capture một lần trước filesystem work. Giữ before-fix FAIL và retest.

Matrix thực hiện: rejected async authority được drain, equivocation/CAS, SQL reservation fault rollback, legacy unenrolled input không thêm skill, missing-role enrollment deny, omitted envelope và live-role changes denied trước provider mở, schema23 no-op trigger denied trước mode/bytes mutation, actual managed22 preflight từ chối23, direct pin writes yêu cầu transaction và global skill version hash corruption bị phát hiện. Full isolated suite và actual Electron regressions chạy sau rootDONE; không cài dependency/network.

Chưa tuyên bố toàn EXT01: persistence có thể ghi pin và compile instruction, không XP/evaluation/UI/solo/office hoặc mở native/provider/merge. Role/catalog permission vẫn do host/core live identity/rules enforce; skill text không tăng quyền.
