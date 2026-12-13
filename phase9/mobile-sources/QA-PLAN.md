# QA độc lập — Mobile skills và nhiều source

Ngày2026-12-12 (Asia/Saigon). Reviewer `/root/mobile_sources_qa`. Chưa có kết quả PASS implementation; chờ API ổn định và freeze trước qualification.

## Phạm vi được kiểm

Owner yêu cầu ưu tiên QC mobile, trang bị skill mobile cho QC/Tester và Developer; task có thể gồm BE/DB và tái sử dụng chức năng từ nhiều source. Local instruction packs/manifest không tự là emulator, sandbox, quyền sửa repository, khả năng chạy test thật hoặc giấy phép sao chép.

| Nhóm | Bất biến cần kiểm |
|---|---|
| MS01 | Flutter QC/Dev có pack version/hash và role riêng; tag mobile/platform/stack phù hợp; skills chỉ là instruction data, không tự cấp network/write/merge hoặc tăng level. |
| MS02 | Flutter coverage có Android/iOS device/OS matrix, permissions, lifecycle/background, offline/interruption, install/upgrade, accessibility/performance; BE/API và DB contract/migration/data fixtures có evidence rõ. Chưa chạy emulator/device phải NOT_RUN/BLOCKED. |
| MS03 | Manifest nhiều source canonical, bounded, stable alias/source IDs; target/reference phân biệt; không trộn path tương đối giống nhau hoặc dùng thứ tự input làm authority. |
| MS04 | Mọi source được đăng ký/grant độc lập; unknown/revoked project, symlink/physical identity drift, ngoài grant hoặc source trùng/overlap gây nhập nhằng phải chặn. |
| MS05 | Source tham chiếu chỉ đọc, không suy ra write scope; feature reuse có exact origin revision/hash và mapping criteria→source→target. Không copy credential/config/production data hoặc tự chạy import/install script. |
| MS06 | Hash/version provenance được pin trong context; source đổi sau preview/await/callback phải chặn trước commit/admission. Reopen/retry không đổi pin hoặc tự dispatch. |
| MS07 | Budget source/content/input fail-closed, không truncate mandatory source; reject invalid descriptors/proxy/getter/duplicate/overlong payload hoặc capability không có. |
| MS08 | Integration với selector/catalog/profile/context hiện có, giữ provider/account/role/Agent độc lập; không bypass 4context-kind ceiling bằng arbitrary paths. |

## Qualification

- Tests độc lập hướng yêu cầu và negative/integration; không sửa runtime để tạo PASS.
- Chạy focused sau API ổn định; full Node/default limits khi root freeze và giải phóng tài nguyên.
- Ghi exact source/dependency hashes, commands, expected/actual, failures và các gate chưa chạy. Nếu không đổi UI thì không giả QA GUI mới từ số Node; chọn regression liên quan.
- Không real clone/import/device/emulator/DB hoặc tài khoản/network/install khi chưa có nguồn/quyền tương ứng. Release BLOCKED; native/merge OFF.

## Chốt scope theo owner/thiết kế hiện tại

Owner chọn Flutter, có thể kèm BE/DB. Source bundle có nhiều implementation/reference repos nhưng mỗi task chỉ chọn một activeTargetProjectId được cấp quyền; các repo khác chỉ đọc trong task đó. Mobile/BE/DB có thể làm target qua task khác, không union quyền ghi. QA phải kiểm inactive implementation cũng readonly, alias/ancestor overlap, exact profile/pin và stale grant/content sau reopen/admission. Schema31 chỉ opt-in; không real import/clone/device/emulator trong milestone khi thiếu paths/quyền.
