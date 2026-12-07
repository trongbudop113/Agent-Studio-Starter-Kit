# QA độc lập — chốt Phase 7 local theo owner

**PASS — COMPLETE_LOCAL_VERIFIED theo ADR019. Release BLOCKED; native/merge OFF.**

Owner đã phê duyệt chốt phạm vi local được kiểm chứng, hoãn ký/notarization và bắt đầu Phase 8. Đây là quyết định scope của owner, không phải agent tự bỏ gate hoặc chứng nhận production release. Các gate Developer ID/notarization/Gatekeeper, publisher provenance, real provider/Claude, native/OS/credential và trusted production authority/supervisor chưa đạt vẫn được giữ trước release/enablement.

Đã kiểm chỉ đọc checkpoint managed `642044f0a05da79484b535b069a739805d431435a9f8ae9bc505df3da05968e1` và toàn bộ 350 artifact cha. 364 file source trong apps/packages/scripts/tests không đổi, không có source mới/mất trong các roots này. Không có implementation Phase 8 trước closing; chưa đổi branch. Không chạy lại runtime suite.

Trong 30 requirements, chỉ DECISIONS.md và docs/15-DEVELOPMENT-ROADMAP.md thay đổi được phép. Cả hai giữ nguyên byte toàn bộ nội dung cũ rồi append ADR019/activation note; ADR001–018 và yêu cầu an toàn không đổi. Backlog thêm status note nhưng nguyên nội dung cũ giữ nguyên; Phase8 PLAN chỉ đổi đoạn trạng thái, toàn scope/acceptance body giữ nguyên. Công thức XP/level, evaluation benchmark và style vẫn chưa chọn, không được biến thành giá trị mặc định hoặc kết quả PASS.

Bằng chứng inherited: developer 801 Node/148 Electron/managed9 scenarios gồm18 runtime; independent 801 Node sau focused2 và một exact retest/148 Electron/Python4/managed10 scenarios gồm18 runtime. Original799/801 FAIL và root cause chưa xác định được giữ nguyên; không gọi original check PASS hoặc giả chạy lại các con số này khi closing.

Cho phép bắt đầu foundation 8.1 instruction-only skill/profile/version pin, không là nghiệm thu EXT01/02/03 hoặc quyền mở native/merge/provider/tool. Catalog approval metadata không là owner identity; permission tiếp tục do trusted host/core enforce. Persistence, execution admission, evaluation/level, solo workflow và office UI phải có design/evidence/QA riêng. Không cấp quyền cài binary/skill, fine-tune, tài khoản thật, API billing, distribution hoặc deployment.

Hash refs và exact authorization delta được ghi trong results/qa-verification.json. Closing checkpoint phải nối managed checkpoint, giữ historical artifact maps; Phase8 branch chỉ mở sau closing checkpoint được verify.
