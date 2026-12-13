# Phase9.8 — UI nhiều source và pin vào task

Ngày2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE — UI snapshots đã duyệt và source pin cho task mới, kiểm chứng local.** Parent9.7 checkpoint f9581660c6e0b85fd5b7a460b03772758f32304b6ab62f4123036c4b4e1e6fcb giữ bất biến. Release BLOCKED, native/merge OFF.

## Phần đã triển khai

Projects/Task có panel chọn các source snapshots main đã duyệt. UI giữ theme sáng ấm dùng chung, chọn source bắt buộc/tùy chọn, xem text/version/hash, implementation/reference và quyền chỉ đọc, mục tiêu/feature mapping. Repo đang làm việc cố định theo project của window. Các repo BE/DB khác chỉ tham chiếu trong run mobile; sửa chúng cần task ở project tương ứng.

Fixed source read/write IPC và conditional preload chỉ mở khi main cấu hình sourceHost +projectHost +schema31. Renderer gửi approved IDs, không tự chỉ định root/file body/grant/goal. Publish có native confirmation, document/frame/project/draft/grant/content fences và final transaction guard. Không sao chép source hoặc tự chạy Agent.

Optional UI request marker nằm trong body schema31, không schema32: exact same-ID retry trả durable historical receipt khi ACK mất, kể cả snapshot/catalog không còn. Receipt cũ không renew quyền cho task mới. SourceBundle selection `{id,version,hash}` được main kiểm owner/goal và pin vào project-structure facts của cả đội khi tạo run mới; admission kiểm lại grants/content, không sửa run cũ.

UI giữ bundle mất hiệu lực và khóa preview/create; user phải chủ động chọn source khác hoặc context draft. Goal/hash catalog thay đổi cũng làm readiness vô hiệu, không silent fallback.

## Kế hoạch và kiểm chứng

Triển khai theo [PLAN](PLAN.md), [API](API.md); source/config/test freeze, full Node/default caps, actual Electron và QA bản sao độc lập trước checkpoint. Probe10nhóm Electron đã đạt; các lần lỗi driver/environment giữ nguyên. Developer final: build/helper/typecheck và **1.148 Node/138tệp (582+566)** PASS, không fail/skip/cancel/TODO. Full run concurrency4,90s/shard/180s tổng giữ nguyên;499source/config/test/driver inputs không đổi. 2ca developer và15ca QA mới nằm trong tổng, không cộng lặp focused/design/Git probes.

Developer Electron final đạt **25mode/218checks**:21legacy177 +Source10 +Team9 +Reports13 +Resolution9. Source mode kiểm actual preload/main/journal, snapshots/plain script literal, nativecancel/duplicate, source drift rollback,16s stale lock, heldACK/same-ID receipt, giữ unavailable selection và explicit default, bundle pins/newrun zero launch, actual fake Analyst→Dev→QC/handoff/report/owner gate, compactEnglish/warm shared panels.

Developer và QA độc lập lượt cuối đạt 1.148 Node/138 tệp (582+566), gồm 2 ca developer và 15 ca QA mới trong tổng; GUI mỗi bên đạt 25 mode/218 checks (177 legacy +10 Source +9 Team +13 Reports +9 Resolution). 506 qualified input và 30 dependency trees độc lập đối chiếu hash/size/mode/link, không đổi sau freeze cuối. Giữ log các lần lỗi và exact-input retry dưới cùng caps, không kết luận nguyên nhân timeout/clock discrepancy. Release BLOCKED; native/merge OFF.

[QA độc lập](QA-REPORT.md), [reproduction](results/qa-final/reproduction.json), [checkpoint](results/checkpoint.json); [danh sách code thay đổi](results/changed-code-files.txt).

## Rủi ro và giới hạn

Catalog/snapshots cần trusted main composition; manifest/readonly/session metadata không thay OS enforcement hoặc chứng minh model hiểu. UI này liên kết snapshots đã cấp quyền, chưa là arbitrary folder importer/remote clone hoặc chuyển toàn source. Default/managed chưa mở31.

Không chạy Flutter SDK, emulator/device hoặc API/DB thật; chưa đánh giá proficiency từ instruction skills. Cần project/source và môi trường được phép để kiểm chứng thực tế. [Findings](FINDINGS.md), [remaining gates](REMAINING-GATES.md). WholePhase9 IN_PROGRESS, release bị chặn, native/merge tắt.
