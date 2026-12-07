# QA độc lập — Phase 3 execution controls

## Phạm vi và kết luận

**PASS có giới hạn** cho contract execution-controls trên fixture, không phải chứng nhận backend thật hoặc đóng toàn Phase 3. Cùng reviewer `/root/phase0_qa` tiếp tục độc lập với implementation; không đổi reviewer/account, không mở auth/profile/control thật, không CLI nhà cung cấp, network hoặc model thật. QA chỉ thêm `tests/qa-execution-controls.test.ts`, báo cáo và evidence.

Đọc SDK, core, database schema7/recovery admission, account-manager selection, coordinator readback và guards Codex/headless/Fake; đối chiếu PLAN. Source/evidence pin tại `results/qa-final2/source-hashes.json`.

## Kiểm thử độc lập

Lệnh tái lập: `node scripts/check.mjs phase3/controls/results/qa-final2`.

| Kiểm tra | Kỳ vọng và actual |
|---|---|
| Build và typecheck | Exit 0, PASS |
| Toàn bộ regression | 257 PASS, 0 FAIL, 0 skipped; gồm 242 baseline, 8 developer và 7 QA mới |
| QA-EC01 direct Fake malformed controls | null/false/0/empty string/object bị reject, không rơi về legacy |
| QA-EC02 mutation qua capability await | Pin model ban đầu không được sửa thành model được phép trong lúc await; reject unsupported |
| QA-EC03 migration/reopen | Xóa bảng controls ở fixture schema6 thật, migrate7 giữ legacy execution không controls; controls mới frozen và còn sau reopen |
| QA-EC04 downgrade sau proof | Capability output thấp hơn proof chặn trước lease/execute; không có execution record hoặc launch; claim đã cấp không tự tái sử dụng |
| QA-EC05 readback/continuation | Driver nhận frozen controls tools=none; continuation lưu đúng model/config/output và tools=allowed |
| QA-EC06 setup rejection | Unsupported controls không gọi execute hoặc cancel execution do bên khác sở hữu |
| QA-EC07 native direct bypass | Codex execute/native resume, Claude và Gemini reject cả explicit controls hợp lệ/null trước host.open; số open=0 |

Developer regression còn xác minh strict capability schema/allowlist, input snapshot, journal support check, tool-request/result và output usage overflow thành INVALID_EVENT, proof admission controls match, Fake ASCII output cap. Đây là các assertion có evidence, không quy đổi số tests thành số acceptance criteria.

## Findings và provenance

QA phát hiện qua đọc source hai gap: Fake dùng truthiness khiến explicit null bỏ qua strict controls; `verifyPreparationSelection` chưa snapshot controls caller trước await. Developer sửa trước khi QA negative chạy: không có pre-fix runtime FAIL được ghi cho hai gap này. QA-EC01/02 PASS trên source đã sửa. Developer bổ sung `providerStarted` để setup rejection không cancel provider trước launch; QA-EC06 xác nhận. Fake nay snapshot controls và giới hạn ASCII fixture output bằng maxOutputTokens; không suy ra native tokenizer.

Đã review coordinator chỉ preserve chính xác UNSUPPORTED_EXECUTION_CONTROLS ở selection boundary; raw exceptions của count/run vẫn sanitize. Không còn finding cần sửa trong phạm vi đã kiểm tra. Evidence cuối dùng source freeze sau các fixes; các báo cáo/evidence milestone trước được giữ nguyên. `qa-final` là lượt regression trước lượt xác nhận cuối `qa-final2`; không dùng tên thư mục thay cho count thực tế trong TAP.

## Giới hạn và gate còn lại

Contract support là khai báo của trusted adapter. Chặn tool event hoặc usage overflow chỉ phát hiện protocol violation sau event, không ngăn/undo side effect đã xảy ra. Usage null không cung cấp bằng chứng giới hạn output; core không tự tokenize message hoặc cộng dồn delta-token giả định. Trusted readback host phải thực thi model/config/output/no-tools ngoài prompt và trả cleanup đáng tin cậy; fixture không chứng minh OS boundary hoặc remote acknowledgment.

Codex/Claude/Gemini chưa có native controls verified và direct requests vẫn fail closed; không enable real providers. Byte-only legacy recovery vẫn tương thích nhưng không có bảo đảm token/model của path proof mới. Quyền approval/supervisor vẫn thuộc trusted caller, không có production authority system mới. Không Phase4, deployment hay merge. Scoped signoff chỉ cho contract candidate đã pin; native tokenizer/config/model/output enforcement và real backend qualification vẫn còn gate riêng.
