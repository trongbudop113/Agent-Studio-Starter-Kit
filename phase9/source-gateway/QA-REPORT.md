# QA độc lập — Phase 9.9: gateway snapshot source

**PASS trong phạm vi local đã kiểm chứng.** Reviewer `/root/mobile_sources_qa`, ngày 2026-12-12 (Asia/Saigon). Release **BLOCKED**, native provider execution **OFF**, merge **OFF**; schema 31 vẫn opt-in.

## Kết quả

| Kiểm tra độc lập | Kết quả |
|---|---|
| Full Node, exact disjoint union 140 test files | 1.167/1.167 PASS, hai shard 587 + 580 |
| Resource policy giữ nguyên | 4 workers, 90 giây/shard, 180 giây tổng budget; không skip/cancel/todo |
| SG01–SG17 focused | 17/17 PASS; đã nằm trong full suite |
| TypeScript build, Git helper build, source helper build, typecheck | Cả 5 bước full check PASS, gồm tests |
| Desktop build | PASS |
| Legacy Electron | 21 modes / 177 checks PASS |
| Sources / Source-files / Team / Reports / Resolution | 10 + 11 + 9 + 13 + 9 checks PASS |
| Tổng Electron | 26 modes / 229 checks PASS |
| Provenance sau toàn bộ kiểm thử | 514 qualified inputs, 30 dependency trees và 2 derived helpers không đổi |

Bằng chứng: [reproduction](results/qa-final/reproduction.json), [full check](results/qa-final/check/summary.json), [focused log](results/qa-final/focused.log), [real-disk Sources E2E](results/qa-final/source-files-electron/summary.json), [Sources](results/qa-final/sources-electron/summary.json), [Team](results/qa-final/team-electron/summary.json), [Reports](results/qa-final/reports-electron/summary.json), [Resolution](results/qa-final/resolution-electron/summary.json), [legacy GUI](results/qa-final/electron/summary.json).

## Phạm vi và hành vi đã kiểm

Gateway main đọc các file được chọn rõ ràng trong project đã đăng ký, qua native descriptor helper thật trên macOS arm64. Không scan thư mục, clone hoặc chạy source. Toàn bộ project/file/test data là synthetic, sinh trong thư mục tạm; không nhập source riêng của người dùng.

SG01–SG17 kiểm strict path và consent scope trước helper, bytes/hash text thật, metadata-only draft validation, leaf/intermediate symlink, hardlink/FIFO, directory/file permissions, project/root inode replacement, invalid UTF-8/NUL/sensitive text và giới hạn 8 KiB. Kiểm helper-copy tamper byte/mode/symlink/hardlink, malformed descriptor IDs, partial/stderr/timeout/oversize transport không retry, consent revision/drift/revocation và mutation trong callback cuối. Không log nội dung bị chặn; denial trả mã lỗi cố định. Không silent redact hoặc tự pin lại hash.

Integration kiểm SourceService rollback khi source đổi sau preview; thu hồi file consent trong native confirmation không publish row/receipt. Team giữ exact bundle pin và goal/project; create không tự dispatch. TaskSkill/context và core fake execution dùng nội dung thật từ generated files. Historical ACK sống qua revoke/reopen mà không renew current admission authority.

Source-files Electron đi qua renderer/preload/main → gateway C → journal → Analyst/Developer/QC và handoff; giữ owner gate cùng ba báo cáo. File consent mất làm read error nhưng selection được giữ, preview khóa; chỉ thao tác default rõ ràng mới trở lại context draft. Kiểm literal script không thực thi, native cancel/duplicate/drift, stale preview, held IPC ACK với same-ID retry và compact warm controls không tràn ngang. Đã xem ảnh compact English; không claim audit accessibility toàn diện.

## Findings và kiểm chứng sửa lỗi

Review phát hiện consent cần bind exact project/ref/path/revision; implementation tách file revision và consentRevision, kiểm hash/scope trước helper. Fixed-install manifest/helper ancestors được kiểm trước đọc; helper phải ngoài mọi approved root.

**SG12 phát hiện lỗi runtime:** thu hồi file consent trong native confirmation làm `assertInput` ném lỗi schema thô, main trả FAILED và UI có thể rơi vào unknown retry. Đã sửa `assertInput` chuẩn hóa denial thành SOURCE_GATEWAY_DENIED, main trả STALE trước publication. Cùng 17 assertions sau sửa PASS 17/17; final isolated suite và E2E đều PASS. Không sửa assertion/cap để né lỗi. Giữ [failure log](results/qa-focused-main-fence.log) và [verified fix](results/qa-focused-fixed-denial.log).

Lần focused đầu 14/15 do assertion QA so raw unsorted input với normalized input; đã sửa trước freeze, giữ [log](results/qa-focused-initial.log). Không có full qualification retry hoặc tăng budget trong milestone này. Không còn blocker trong phạm vi kiểm chứng.

## Provenance và giới hạn

Bản sao riêng `/private/tmp/agent-studio-qa-source-gateway-halkm6vf/source`, HOME riêng; kiểm SHA256/size/mode/symlink trước/sau. Chỉ copy pinned dependencies hiện có, không tải/cài; cold install và publisher signatures chưa được kiểm chứng. Chạy tuần tự khi root idle, per-process CLT pin và `caffeinate -i`; không đổi license hoặc cấu hình global. Full check gồm 5 bước và hai helpers được build từ C source đã seal. [Execution envelope](results/qa-execution-envelope.json) ghi helper hash/source hash binding; manifests [source helper](results/qa-final/derived-source-file-reader.manifest.json), [Git helper](results/qa-final/derived-git-object-reader.manifest.json) được giữ cùng binary metadata sau GUI.

Generated real-disk fixtures có native descriptor reader thật; provider/role output vẫn giả. Không chứng minh model hiểu source, sandbox readonly của provider, tính đúng semantic của feature reuse, universal secret detection, portability ngoài macOS arm64, Flutter/device/API/DB thật hoặc proficiency của Agent. Consent và registered roots vẫn do main cấu hình; chưa cấp scope source riêng của người dùng, không arbitrary importer hoặc default schema 31. Một target mỗi run, các implementation khác readonly trong context; không tạo OS write authority mới.

Parent 9.8 checkpoint `2b1c9dc83c6bb7223153fa0b8d0df1ed50d8f5ed873af0d7c13b7bdddb378c50` và proof cũ giữ nguyên. Có thể chốt **mốc gateway local**, không kết luận hoàn tất toàn bộ Phase 9. Sau checkpoint builder chỉ ghi [audit độc lập](results/independent-checkpoint-audit.json), không sửa dữ liệu đã seal.
