# QA độc lập — managed preview install lifecycle

**MANAGED LIFECYCLE PASS AFTER RETEST — release BLOCKED, Phase 7 IN_PROGRESS.**

QA dùng fresh isolated copy 371 source files và 30 installed dependency trees, private HOME/temp, không network/install/tài khoản thật. Source và dependency hashes khớp trước/sau. Ký adhoc trên bản sao tiếp tục dùng quyền owner đã cấp; không Developer ID, Keychain identity, notarization, upload, deploy hoặc merge. Native/merge giữ OFF.

## Kết quả thực tế và phương pháp

| Kiểm chứng | Bằng chứng/kết quả |
| --- | --- |
| Fresh build/helper C/typecheck | Ba stage đầu của default scripts/check PASS |
| Lần Node đầu | 799/801, 2 FAIL; command 69.405 giây, cap 90/concurrency 4; giữ original check summary FAIL |
| Focused exact retest | QA-H02 và QA-N02 đạt 2/2, 0 skip, command 1.410 giây |
| Một lượt default Node retest | 801/801 PASS, 0 fail/cancel/skip; command 69.546 giây, TAP 69.507 giây, cùng source/cap/concurrency và compiled workspace |
| Electron hồi quy | 18 mode, 148/148 assertion PASS |
| Focused managed Node | 8 lifecycle cases và 1 future-schema case nằm trong suite 801; log focused riêng 9/9 PASS |
| Python focused | 4/4 receipt/path cases PASS trên fixture tổng hợp |
| Fresh managed app E2E | 10 scenario PASS, gồm 18 packaged runtime assertions qua install/update/rollback |

Original runner `results/qa-isolated/reproduction.json` giữ FAIL. `reproduction-final.json` là PASS_AFTER_RETEST và liên kết initial stages, focused retest, exact Node retest và các bước tiếp theo. Không recompile sau lần đầu; không chạy lại full scripts/check và không gọi default scripts/check ban đầu PASS. Các cap production, Node 90 giây và Electron 50 giây không đổi. Chỉ có đúng một lượt Node retest sau focused; không try-until-green.

Hai FAIL đầu ở test CLI tổng hợp QA-H02 và QA-N02, cùng lỗi CLI_VERSION_UNVERIFIED trước assertion chính. Không dùng provider/account thật. Test source đó không đổi, nhưng chưa xác định nguyên nhân host/load/runtime hoặc quan hệ với thay đổi mới; focused PASS không chứng minh root cause. Availability failure và original logs được giữ, không suy thành cold-start/universal reliability PASS. Root developer final 801/148 là bằng chứng riêng; bản 793 trước đó đã supersede, không dùng thay final qualification.

## Findings đã tái hiện và sửa

**QA-MI01:** synthetic SQLite schema23/journal mode DELETE bị constructor từ chối nhưng mode đã chuyển WAL. `qa-schema-before-fix.log` ghi expected delete, actual wal. Developer chuyển guard user_version lên trước cấu hình gây mutation. Retest 1/1 và suite 801 xác minh schema/marker/mode và exact DB bytes giữ nguyên. Không có dữ liệu hoặc credential thật.

**QA-ML06:** receipt body được đổi generation999 rồi rehash trong khi SQL generation vẫn1; startup guard vẫn nhận và trả generation sai. `qa-lifecycle-initial.log` ghi 6/7 PASS và Missing expected exception. Developer ràng buộc bounded receipt history, SQL/body/generation/operation/request hash, canonical representation, action, previous digest và version/maxVersion. Fixture được cập nhật canonical JSON đúng format producer Python; negative generation vẫn canonical để kiểm logic linkage. Final focused 9/9 và full 801 đạt. Đây là receipt/audit coherence failure, không tuyên bố đã vượt owner authority hoặc thực thi native.

## Actual managed E2E

Hai phiên bản managed ASAR được build/prepare/adhoc-sign và verify độc lập từ source copy. Managed installer bắt buộc protocol1; standalone legacy không đủ điều kiện promotion. App bootstrap derive install path/current digest từ versions/<digest>/App.app, giữ real SQLite DELETE SHARED transaction suốt process lifetime; updater BEGIN EXCLUSIVE trước mutation. State path/dev/inode/schema22 được bind, optional env không cấp quyền và wrong state env bị từ chối.

E2E thực hiện:

- Fresh install generation1 và 6 packaged UI/IPC/network/persistence assertions từ app đã cài.
- Recorded interrupted execution tổng hợp làm promotion bị từ chối, pointer giữ generation1; restore chỉ thuộc fixture. Không giả đây là bằng chứng worker OS đã dừng.
- App thật đang giữ lock làm updater BUSY; SIGKILL chỉ process group của fixture giải phóng OS-held lock. Installer không auto-kill app/worker.
- Updater đang giữ exclusive làm direct managed startup bị chặn trước verified bootstrap/journal main.
- External test connection subclass cắt process trước commit giữ old pointer; cắt sau commit giữ generation2 và replay cùng request trả receipt cũ, không duplicate promotion. Không ship crash hook trong product.
- Update v2 và explicit rollback v1 đều đạt 6 packaged assertions, giữ run/context/rule pins ngoài bundle. Implicit downgrade bị từ chối.
- Trong isolated copy, QA thêm comment CSS tổng hợp tạm thời: current-source verifier từ chối historical candidate; artifact-only rollback vẫn thành công. Comment được restore trong finally, hash cuối khớp ban đầu. Không chỉnh source repo chính hoặc đọc host path từ recorded SBOM/sourceSnapshot.
- Future schema23 bị từ chối với hash state DB không đổi. Restore về22 chỉ là fixture setup, không phải migration hỗ trợ23.

10 scenario đã bao gồm scenario chứa 18 runtime assertions, không cộng thành28 scenario độc lập. Ba screenshot install/update/rollback được QA xem: bảng/labels đọc được và native/merge Off. Binary chạy từ managed installed bundle thật, không workspace main. CDP là external loopback QA driver, không ship quyền QA trong product.

Artifact-only historical verification là trust theo external digest, exact bundle/payload/ASAR/helper/fuse/signature và recorded metadata, không current-workspace provenance hoặc publisher attestation. Focused actual history proof cũng xác nhận artifact checkpoint trước vẫn verify_artifact được khi verify current-source từ chối; legacy artifact chỉ để kiểm/read, không managed promotion.

## Giới hạn và gate còn mở

Đạt phạm vi managed UI process lock + recorded nonterminal snapshot gate, không phải supervisor xác minh mọi external worker hoặc OS/credential sandbox. No recorded running state không chứng minh side effects/process bên ngoài đã reconcile; native vẫn tắt. Schema22-only: không có migration/rollback format khác22. Process-cut SQLite tests không chứng minh toàn bộ power-loss/filesystem corruption/platform matrix.

Owner cho biết Apple Developer và môi trường ký chưa có/chưa cấu hình. Đây là status owner cung cấp, không phải kết quả QA scan Keychain/certificate hoặc thử Developer ID/notarization. Developer có thêm bằng chứng từ chối schema21 trước tạo install root/đổi state bytes; đó là developer proof riêng, không cộng thành independent schema21 test chưa chạy.

Không chứng minh chống same-user compromised host thay app/SQLite/tooling. Adhoc signature/fuses/digest không là Developer ID/notarization/Gatekeeper/signed distribution. Provider policy/real accounts/Claude, native isolation/enforcement, trusted production owner/supervisor và release approval vẫn có gate tương ứng. Không thay 30 approved requirements, không tự chốt Phase 7 COMPLETE hoặc mở Phase 8.

Checkpoint `00864d6b9ec486dcbda51ff1d4596d471ab97d439c5ffd87cb5f01ae6e73e4bc` và 401 artifact cha giữ nguyên. Báo cáo và toàn bộ before-fix FAIL, final retest, isolated provenance/E2E evidence được ràng buộc trong manifest SHA-256 sau khi docs cuối đã chốt.
