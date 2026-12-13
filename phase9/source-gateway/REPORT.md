# Phase9.9 — Gateway đọc source đã duyệt

Ngày2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE — gateway selected file và UI/core integration local.** Parent9.8 checkpoint `2b1c9dc83c6bb7223153fa0b8d0df1ed50d8f5ed873af0d7c13b7bdddb378c50` giữ bất biến; release BLOCKED, native/merge OFF.

## Triển khai

Theo [PLAN](PLAN.md), bổ sung main-only RegisteredSourceGateway và native source-file-reader riêng. Chỉ explicit file tuple/project/ref/path/revision/SHA256 và file consent được đọc; không scan/clone/chạy source hoặc tự cập nhật hash. Một active implementation target, các nguồn khác readonly trong context hiện hữu.

Descriptor openat/no-follow kiểm directory/root/project identity và named bindings, file owner/mode/type/nlink/size/time trước+sau; fixed trusted helper/manifest nằm ngoài mọi source authority. Main kiểm current consent/binary/project, strict UTF8/text/expected hash, đọc lại sau callback cuối. Không trả/log partial/raw output khi lỗi. [API và giới hạn](API.md).

Factory nối real-file reader vào SourceService catalog/preview/native-confirmed publish và Team source pins/current admission. Existing schema31/body/receipt/run pins giữ nguyên; không migration/default/managed rollout. Historical ACK tách current source authority. Source/Team known gateway denial trả STALE; UI giữ bundle invalid, cho user chủ động chọn context draft khi reference read lỗi. Source-controls master v2 giữ theme sáng ấm.

## Kiểm chứng

Developer focused2PASS và QAfocused17PASS trước freeze; actual Electron real-disk probe11checks đạt. Native cancellation/ACK/dialog trong fixtures là controlled test seams; không phê duyệt owner thật hoặc native provider enablement. Developer và QA độc lập đạt 1.167 Node/140 tệp (587+580), gồm 2 ca developer và 17 ca QA mới trong tổng; mỗi bên đạt 26 mode Electron/229 checks (177 legacy +10 Source +11 real-file Source +9 Team +13 Reports +9 Resolution). 514 qualified inputs/30 dependency trees không đổi; hai derived helper được ghi manifest/hash/size/mode và kiểm lại sau GUI. Release BLOCKED; native/merge OFF. Full Node chạy4workers/90s mỗi shard/180s tổng; GUI50s mỗi mode, không skip/cancel/TODO hoặc nới caps.

File tổng hợp thật trên disk gồm Flutter, API, SQL và donor; actual fake Analyst→Dev→QC/handoff/report/owner gate qua gateway/UI/core/journal, không auto launch. QA kiểm path/ref/hash/grant, symlink/hardlink/FIFO/mode/inode, UTF8/content/budgets, final callback, transport/binary tamper, persistence/reopen và historical receipt.

## Rủi ro và blockers

Không blocker cho local configured-host scope sau QA; real user source/Flutter/device/API/DB, file-picker/main deployment composition và managed migration vẫn chưa kiểm chứng. Reader/manifest không thay OS sandbox hoặc secret detector đầy đủ. [Findings/failures](FINDINGS.md), [gate còn lại](REMAINING-GATES.md), [QA](QA-REPORT.md). WholePhase9 IN_PROGRESS; release bị chặn, native/merge tắt.


[Bằng chứng độc lập](results/qa-final/reproduction.json), [checkpoint](results/checkpoint.json), [danh sách code thay đổi](results/changed-code-files.txt).
