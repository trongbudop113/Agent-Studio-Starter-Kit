# QA độc lập — Phase 9: resolution sau reject và mandatory report gates

Ngày: 2026-12-12 (Asia/Saigon). Reviewer `/root/phase95_qa`; chưa có kết quả PASS.
Parent: `../team-ui/results/checkpoint.json`, SHA256 `ae020c8a467fe0c7e5c889f07c9a57940ce6360dda537650581f23ed9c2f57e0`.

## Phạm vi và phương pháp

Kiểm API repository/core thực với provider giả, journal SQLite và dữ liệu synthetic. Tách tests của reviewer khỏi tests developer; không sửa implementation để tạo PASS. Sau implementation freeze mới chạy build/typecheck, focused tests và regression trong bản sao input đã đối chiếu. Không sửa checkpoint/evidence lịch sử. Release BLOCKED; native/merge OFF.

| Mã | Điều kiện cần kiểm |
|---|---|
| G01 | Báo cáo bắt buộc thiếu không thể đi tiếp bằng public/private workflow planning, admission hoặc review event. Không tạo reservation/cursor mới khi bị chặn. |
| G02 | Báo cáo phiên bản mới nhất phải đúng execution/offer/pins, evidence còn hợp lệ, cleanup và pending effects được kiểm lại. Không dùng report phiên bản cũ PASS để che phiên bản mới BLOCKED. |
| G03 | Resolution gắn chính xác rejection receipt/run/revision/source/target và được main authority duyệt. Sai scope/hash, stale, thiếu quyền hoặc callback async/reentry đều fail closed. |
| G04 | Accept thông thường hoặc replay receipt cũ không xóa rejection chưa xử lý; chỉ resolution hợp lệ mới mở đường correction/đọc lại. |
| G05 | Correction giữ requirements/decisions/workflow/members/skills và bộ đếm retry, không dựng run mới hoặc đổi Agent/account để reset giới hạn. |
| G06 | Kết quả correction có artifact/report/readback mới, exact next recipient; restart/mất ACK/retry cùng request không lặp correction, advance hoặc port. |
| G07 | Quota/auth/cancel/error vẫn dừng an toàn khi chưa có report; không deadlock terminal cleanup hoặc chuyển Agent khác. |
| G08 | Test toàn đội 3/4 role và failure→correction→retest, owner pause khi hết budget; ghi rõ report/narrative/hostfacts và owner authorization khác nhau. |

## Các nguy cơ thiết kế phải xác minh

- `offer` đang atomically finish source và chuyển cursor trước khi report có thể publish. Gate trong source finish cần tránh vòng phụ thuộc; ít nhất mọi next business admission/review đều bị chặn cho tới report hợp lệ.
- `WorkflowRepository` có public instance, handoff-private finish view và route-private composition. Không để guard chỉ tồn tại ở một lớp service.
- Rejection hiện là quyết định append-only nhưng accept mới có thể thay latest; resolution phải bảo vệ rejection chưa xử lý thay vì chỉ kiểm latest boolean.
- Báo cáo FAIL là bằng chứng cần giữ để đi tuyến sửa lỗi; không đòi mọi report lịch sử PASS, nhưng không cho FAIL nhảy thẳng owner/done.
- Callback verifier/authority có thể thay artifact/authority trong lúc kiểm; cần revalidate đúng trước commit/admission.
- Không gọi matching readback/session metadata là model comprehension, OS isolation hoặc signed owner proof.

Kết quả, commands, môi trường, expected/actual và giới hạn sẽ ghi vào `QA-REPORT.md` sau chạy thật.

## Mở rộng kiểm chứng sau review thiết kế

Bộ test riêng có 16 trường hợp: G01–G07; ba biến thể quota/auth/cancel của G08; G09 finalguard drift;
G10 atomic enrollment refusal; G11 actual four-role requirements-conflict correction +input reasons;
G12 report lịch sử phiên bản mới; G13 QA narrative FAIL; G14 cấm retrofit legacy backlog/analysis.
Focused trước freeze đạt16/16 và typecheck PASS; đây chưa thay kết quả regression/fresh-copy qualification.
Hai mismatch kỳ vọng tên lỗi authority ở lượt đầu được giữ trong `results/qa-focused-initial.log`;
implementation đã chặn đúng, assertion regex được sửa để nhận lỗi validation thực tế, không bỏ ca kiểm.

Freeze cuối có17 trường hợp: thêm G15 schema30 bỏ handoffPolicyHash phải rollback, không tạo route ungated.
17/17 focused và typecheck trước freeze PASS; root dự kiến full regression1104tests/132files. Fresh-copy QA sẽ tự đếm
và đối chiếu exact file union, không dùng con số dự kiến thay kết quả chạy thật.
