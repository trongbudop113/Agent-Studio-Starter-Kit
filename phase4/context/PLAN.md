# G05 — Fresh execution context binding

Owner cho tiếp Phase5 nếu done. G05 còn mở nên hoàn tất và independent QA trước khi quyết định transition. Giữ native/merge tắt, không account/network/command thật hoặc thay approved requirements.

Schema13 lưu immutable preparation metadata và execution input proof; không raw prompt/approved text/output trong bảng mới. Core gọi trusted journal.prepareInput trước capabilities await, snapshot framed input/fresh pin. Full authoritative context + request-as-data + execution ID trong canonical JSON; whole UTF8 frame tối đa262144 bytes, không truncate.

Begin TX kiểm scope/execution/latest revision/hash/registered input digest, kể cả memory xuất hiện hoặc thay đổi sau preparation. Input proof cùng commit với lease/identity/policy/rules. Direct raw begin không thể self-authorize bằng pin/hash tự tạo. No-memory legacy giữ nguyên, full durable recovery proof giữ counted input không doublewrap; proof-less recovery cũng qua fresh frame.

Tests: verbatim mandatory memory/approved decisions, exact delivered digest/reopen, late memory/rule mutations, first-context race, corrupt/forged/crossscope input pins, actual byte budget, missingproof direct admission, full recovery compatibility, immutable receipt/schema12→13 và late SQL insert rollback toàn lease/identity/policy/rules/workflow/proof. Historical383 suite failures do fixture rawbegin/migration setup phải ghi rõ và sửa fixtures, không nới admission.
