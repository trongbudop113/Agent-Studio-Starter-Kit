# Phase 8.1A — Skill foundation

Phase8 đã bắt đầu theo owner/ADR019. Đã triển khai module @agent-studio/agent-core/skills cho immutable instruction-only skill versions, catalog, role profiles và historical pins. Phase7 được chốt COMPLETE_LOCAL_VERIFIED tại e5a32c793246140326386189c64b05b21dd79beb04f18f483002c5f09f734ede; releaseBLOCKED/native+mergeOFF giữ nguyên.

## Hành vi và phạm vi

Skill có id/version/name/sourceRef/role applicability/text/hash. Catalog chứa exact versions; role profile khai báo purpose và exact skill id/version/hash, tối đa một version cho mỗi skill trong profile. Chỉ chọn explicit requested IDs được profile cho phép; từ chối unknown/duplicate/wrong role/hash, không auto-latest hoặc tự cài gì.

Pin mang snapshot catalog/profile/selectedrefs và context project/run/task/taskHash/stableAgent/role. Verify đòi expected hash và expected context từ host; JSON reopen và catalog/profile mới không làm đổi pin cũ. Provider/account không nằm trong pin identity, role IDs động, Designer dùng cùng API không sửa core.

Skill text là dữ liệu literal, kể cả khi chứa HTML hoặc câu yêu cầu permission; module không đọc file/sourceRef URL, gọi tool/provider, cấp quyền, fine-tune hay thực hiện task. Catalog/profile/hashes không tự chứng minh owner approval hoặc live Agent→Role authorization. Host/persistence/admission tương lai phải enforce điều đó và current mandatory rules ngoài model.

Giới hạn: skill text16KiB UTF8, roleIds64, catalog128versions/192KiB, profile32refs, selected text64KiB, whole pin256KiB. Đây là byte limits, không phải tokenizer/quota enforcement. Canonical ordering/hash, immutable snapshots, strict own plain data, dense arrays; accessors/symbols/extrafields/Proxy bị từ chối trước đọc payload.

## Kiểm thử và finding

Developer initial6focused PASS. Independent initial8cases có7PASS/1FAIL: Proxy trả id hợp lệ lúc validate rồi đổi thành ../invalid lúc dựng artifact. Đã thêm util.types.isProxy tại record/list trước traps; retest zero getter/trap reads, không chỉ phát hiện hash sau khi đọc. InitialFAIL tại results/qa-initial.log được giữ. Đây là data-integrity defect, không phải execution hoặc privilege escape.

Developer saufix combined14focused PASS, full build/helper/typecheck và **815/815Node PASS**, command67.120s/concurrency4/cap90s. 14case skill gồm6developer+8independent nằm trong815, không cộng hai lần. Independent fresh372source/30installed dependency trees giữ nguyên hash trước/sau; default build/helper/typecheck và **815/815Node PASS lần đầu**, command67.952s, ownfocused8/8PASS. Chi tiết tại QA-REPORT.md và checkpoint. Không rerun148Electron vì module/subpath mới không được existing index/desktop import; các runtime source cũ được kiểm hash, Electron evidence cũ chỉ inherited.

Không claim durable storage, actual execution/run admission hoặc recovery E2E. Profile/catalog không phải append-only database store; uniqueness/version lịch sử cần persistence ở8.1B. Không có level/XP/training outcome formula hoặc office UI/solo launch trong milestone này; các phần đó vẫn nằm trong Phase8 đã duyệt.

## Thay đổi và bước tiếp

Source mới packages/agent-core/src/skills.ts; package.json chỉ thêm ./skills export, không dependency mới hoặc đổi default export. Tests mới skill-foundation và qa-skill-foundation. Journal schema22, provider/runtime/defaultindex/desktop/permission code không thay đổi.

Tiếp theo thiết kế persistence/approval, durable run pins và schema compatibility trước integration. Sau đó chốt benchmark/evidence/level policy và dựng solo workflow/office dashboard theo roadmap. Không nâng schema bằng cách bỏ guard managed schema22 hoặc tự cấp quyền.

Branch codex/phase-8-agent-capabilities, chưa commit/merge/deploy. Checkpoint milestone nối closing Phase7, giữ requirement baseline30 sauADR019. Pure foundation không được gọi hoàn tất toàn Phase8. Release/signing/native/merge gates giữ nguyên.
