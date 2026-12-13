# QA độc lập — Phase 9.8: UI liên kết nhiều source

**PASS trong phạm vi local đã kiểm chứng.** Reviewer `/root/mobile_sources_qa`, ngày 2026-12-12 (Asia/Saigon). Release **BLOCKED**, native **OFF**, merge **OFF**.

## Kết quả

| Kiểm tra độc lập | Kết quả |
|---|---|
| Full Node, exact disjoint union 138 test files | 1.148/1.148 PASS, hai shard 582 + 566 |
| Resource policy giữ nguyên | 4 workers, 90 giây/shard, 180 giây tổng budget; không skip/cancel/todo |
| SU01–SU15 focused | 15/15 PASS, 4,708 giây; đã nằm trong full suite |
| TypeScript build, native Git reader build, typecheck, desktop build | PASS |
| Legacy Electron | 21 modes / 177 checks PASS |
| Sources / Team / Reports / Resolution Electron | 10 + 9 + 13 + 9 checks PASS |
| Tổng Electron | 25 modes / 218 checks PASS |
| Provenance sau toàn bộ kiểm thử | 506 qualified inputs và 30 dependency trees không đổi trên repository và bản sao độc lập |

Bằng chứng: [reproduction](results/qa-final/reproduction.json), [full check](results/qa-final/check/summary.json), [focused log](results/qa-final/focused.log), [Sources E2E](results/qa-final/sources-electron/summary.json), [Team](results/qa-final/team-electron/summary.json), [Reports](results/qa-final/reports-electron/summary.json), [Resolution](results/qa-final/resolution-electron/summary.json), [legacy GUI](results/qa-final/electron/summary.json).

## Hành vi đã kiểm

Renderer chỉ gửi approved IDs qua strict wire; main kiểm project/frame/document, draft/hash và selected paths. Preview không publish hoặc chạy worker. Source/grant/catalog drift, abort, duplicate, native cancel/deadline và mutation trong final guard đều chặn hoặc rollback publication/receipt. Historical ACK giữ nguyên khi mất catalog/source grant hoặc reopen, không tạo quyền admission mới; same-ID conflict bị từ chối.

Team preview/create giữ exact bundle id/version/hash và goal/project. Source drift sau prepare không tự dùng context mặc định; wrong hash/goal và authority injection bị từ chối. Bundle pin đi qua TaskSkill/context/admission và execution core thật với provider giả; create không tự dispatch. Electron chạy Analyst→Developer→QC, nhận handoff và giữ owner gate, có ba báo cáo. Native confirmation ở đây là dialog của ứng dụng, không bật native provider execution.

GUI kiểm source unavailable vẫn được chọn và khóa preview; chỉ sau thao tác chọn default rõ ràng mới trở lại context draft. Actual IPC ACK được giữ lại để kiểm retry cùng request ID, không xác nhận native lần thứ hai. Nội dung `<script>` hiển thị như text, không thực thi; stale preview khóa publish; compact English không tràn ngang. Đã xem ảnh preview và compact English: sử dụng nền sáng vàng nhẹ, shared warm controls. Không claim audit accessibility toàn diện.

## Những lần thất bại và điều kiện chạy lại

Trước freeze, lần focused mở rộng 13/15 do hai lỗi của QA (so choices chưa canonical, đọc nhầm return shape của `publish()`), đã sửa và giữ log. Lần đầu 9/10 do helper synchronous throw chưa bọc async cũng được giữ nguyên. Typecheck và focused cuối đều PASS; không sửa assertion/cap để né lỗi runtime.

Full độc lập lần đầu FAIL: Codex synthetic auth `REQUEST_TIMEOUT`, Claude synthetic expected `PROVIDER_ERROR` nhận `DEADLINE_EXCEEDED`, shard 1 timeout; shard 2 chưa chạy. Check ghi 978.272 ms trong khi outer monotonic 51,148 giây, cho thấy bất thường thời gian của host; chưa kết luận nguyên nhân. Giữ [failure reproduction](results/qa-first-full-failure/reproduction.json) và [failure log](results/qa-first-full-failure-run.log). Retry dùng **cùng source, dependency và caps**, đợi root idle, chạy dưới per-process `caffeinate -i`; toàn bộ PASS. Không đổi global power settings.

Bản sao cuối `/private/tmp/agent-studio-qa-source-ui-fh72n40v/source`, HOME riêng, kiểm SHA256/size/mode/symlink trước/sau. CLT được chọn qua `DEVELOPER_DIR=/Library/Developer/CommandLineTools`; không chấp nhận Xcode license hoặc sửa cấu hình toàn máy. Lần chờ đầu trong sandbox được dừng trước compiler, giữ metadata/log; QA cuối chạy ngoài sandbox vì compiler/Electron cần quyền local. Cold install và publisher signatures chưa được kiểm chứng.

## Giới hạn và kết luận

Review đã góp ý bind bundle id/version và selected fromPath, tách historical ACK khỏi current authority; giữ unavailable selection, cập nhật readiness theo goalHash/value.hash. Các điểm này được xử lý trước final freeze; không còn blocker trong phạm vi kiểm chứng.

Một target là project của cửa sổ; BE/DB implementation khác chỉ đọc trong run hiện tại. Target khác cần task/project context riêng. Main vẫn phải cấp sourceHost, registered roots và selected snapshot reader. Không có scanner/importer đường dẫn tùy ý, remote clone hoặc nhập project thật; schema 31 vẫn opt-in. Không chạy Flutter SDK/device/emulator/provider thật, production DB, ký phát hành hoặc kiểm chứng OS enforcement. Những phần này không được suy ra từ số test PASS.

Parent mobile-sources checkpoint `f9581660c6e0b85fd5b7a460b03772758f32304b6ab62f4123036c4b4e1e6fcb` và proof cũ giữ nguyên. Cho phép chốt **mốc UI liên kết source local**, không kết luận hoàn thành toàn bộ Phase 9. Sau checkpoint builder, chỉ ghi [audit độc lập](results/independent-checkpoint-audit.json), không sửa dữ liệu đã seal.
