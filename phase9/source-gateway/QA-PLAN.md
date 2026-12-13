# QA độc lập — Phase 9.9: gateway snapshot source

Ngày 2026-12-12, reviewer `/root/mobile_sources_qa`. Working-tree focused SG01–SG17 đã PASS 17/17; full independent qualification chờ source freeze. Parent 9.8 checkpoint `2b1c9dc83c6bb7223153fa0b8d0df1ed50d8f5ed873af0d7c13b7bdddb378c50` và proof cũ bất biến. Release BLOCKED, native OFF, merge OFF; schema 31 vẫn opt-in.

## Phạm vi

Main nhận project đã đăng ký và danh sách file được chọn rõ ràng; đọc bounded text bằng descriptor-anchored helper; snapshot refs/revision/hash bất biến và current grant được kiểm lại ở preview/publication/admission. Không scanner, clone, gọi SDK, đọc credential thật hoặc mở quyền ghi nhiều root. Test chỉ dùng temp projects và dữ liệu synthetic, không source người dùng khi chưa cấp scope.

| Nhóm | Điều kiện đạt |
|---|---|
| SG01 | Strict schema, ref/revision/project scope, bounded selected list; unsafe/auth/signing/dump paths bị chặn trước helper invocation. Renderer không cấp raw filesystem authority. |
| SG02 | File UTF-8 thật trong registered temp project cho đúng bytes/hash; chỉ những path được chọn, không walk/scan. |
| SG03 | Symlink leaf/intermediate/root, hardlink, FIFO/socket/nonregular, permission/owner drift, root/project dev+ino replacement bị từ chối; không xuất partial content. |
| SG04 | Invalid UTF-8, NUL/control, empty/oversize theo policy và synthetic sensitive text bị chặn trước persistence/context/UI; không log nội dung bị chặn. Không silent redaction/repin. |
| SG05 | Helper binary/manifest ngoài approved roots, hash/platform/arch, same-file freshness; tamper, stderr, partial output, timeout hoặc malformed arguments fail closed và bounded. |
| SG06 | Current grant/selected file metadata drift sau capture hoặc native confirmation chặn preview/publish/task admission; refs/hash/revision không tự cập nhật. |
| SG07 | Persistence/reopen và exact historical ACK không renew current read grant; source mất/thay đổi chặn task mới, không phá receipt cũ. |
| SG08 | Gateway → SourceService → Team source pin → TaskSkill/context/core provider giả; zero auto dispatch, one target và inactive sources readonly trong context. |
| SG09 | Goal/project/required sources/feature mapping scope và cross-project/hash/version/ref injection bị chặn. |
| SG10 | Full Node/default resource caps và GUI liên quan trên bản sao riêng; source/dependency metadata trước/sau khớp, checkpoint 9.8/proof cũ không đổi. |

Native helper checks không chứng minh sandbox readonly của provider hoặc nghĩa vụ semantic hiểu source. Race tests dùng deterministic mutation seam nếu API cung cấp; không chạy mutation load nondeterministic hoặc tăng cap để tạo PASS. Chờ API ổn định trước viết test; full qualification chỉ sau freeze, serial khi root idle. Dùng CLT pin và per-process caffeinate cho local qualification; không đổi license/global settings.

Focused 17 cases bổ sung actual helper-copy byte/mode/symlink/hardlink tamper và approved-root replacement/malformed native identities. Lần đầu 14/15 do assertion QA so raw unsorted input với normalized input, đã sửa trước freeze và giữ log; runtime không đổi để né kiểm thử.
