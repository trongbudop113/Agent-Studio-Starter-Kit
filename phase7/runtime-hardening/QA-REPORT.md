# QA độc lập — Electron 45.6.1, ASAR và local adhoc hardening

**LOCAL RUNTIME/ASAR PASS — phạm vi runtime upgrade, ASAR và local adhoc hardening. Release BLOCKED; Phase 7 IN_PROGRESS.**

Owner đã cho phép cài Electron 45.6.1, @electron/fuses 2.1.3 và @electron/asar 4.3.4, sau đó cho phép áp dụng fuse và ký adhoc cục bộ để kiểm thử trên bản sao. QA không chạy thêm network install. Bản kiểm thử biệt lập copy 365 file source và 30 dependency trees đang cài; hash source và toàn dependency bytes/mode/link giữ nguyên khi runner kết thúc. Sau đó có delta docstring và hai fixed-source read guards được kiểm chứng riêng như bên dưới. Private HOME/temp được dùng, không tài khoản/token/production data. Native/merge tiếp tục OFF.

## Download và provenance

QA đã rehash archive Electron chính thức, 120954392 byte, SHA-256 `dc75a922132e76691ab5fbbbd35c57faf0f584752ceb047cdb1cd207b3711eec`, khớp `electron/checksums.json` của package đã pin. Ba phiên bản cài thực tế khớp package-lock. Bằng chứng ở `results/qa-download-verification.json`.

Cold npm-ci của developer có exit 0, cache ban đầu rỗng và lifecycle scripts bị bỏ qua. Official Electron installer có exit 1 do native extraction binding; `cold-install.json` giữ status FAIL. Luồng fallback tải ZIP chính thức và kiểm checksum là kết quả riêng, không đổi official installer thành PASS. QA không tự tải lại qua mạng; checksum/lock và fresh npm-ci không chứng minh publisher signature hoặc toàn supply chain an toàn.

## Kết quả thực tế trên isolated workspace

| Kiểm chứng | Kết quả |
| --- | --- |
| Fresh TS build, helper C compile, typecheck | PASS |
| Default Node suite | 789/789 PASS, 0 fail/cancel/skip; command 69.835 giây; concurrency 4/cap 90 giây giữ nguyên |
| Actual Electron hồi quy | 18 mode, 148/148 assertion PASS lần đầu trên Electron 45.6.1 |
| Independent focused negatives | Final 12/12 PASS; fixture source/ZIP tổng hợp, không network/binary execution/signing |
| Fresh legacy package E2E | 10 scenario PASS, gồm 18 packaged runtime assertion qua install/update/rollback |
| Fresh ASAR candidate boot | 6/6 packaged runtime assertion PASS từ binary của candidate mới |
| Actual candidate negative cases | 3/3 reject đúng: rehashed header pin sai, fallback Resources/app và app.asar hỏng |
| Own local adhoc hardened artifact | 9 scenario PASS, gồm 6 packaged runtime assertion; cộng một negative missing-ASAR riêng đạt, tổng 10 scenario |

Runner `results/qa-isolated/run.py` chạy tuần tự, không overlap heavy developer tests. `reproduction.json` ghi PASS lần đầu, source/dependency unchanged. Full Node/Electron không cần retest hoặc đổi cap; focused verifier regression có FAIL và retest như bên dưới. Package E2E 10 scenario đã bao gồm các scenario chứa 18 runtime assertion; không cộng thành 28 scenario độc lập.

Candidate mới được tạo sau source copy và build, ràng buộc 187 source snapshot refs từ host roots cố định và 92 SBOM source refs đã allowlist/đối chiếu. Full tree, ASAR/header bytes, payload digest và sourceSnapshot đều được verify lại. Candidate cũ trước khi thêm writer source được giữ dưới bằng chứng developer; không dùng snapshot cũ làm proof source hiện tại.

ASAR wrapper có đúng package.json/entry/verifier; entry xác minh real app-payload trước import main. Chạy app thật với app.isPackaged=true, renderer không có Node globals/generic invoke, fixed IPC từ chối authority injection, outbound fetch bị chặn và dữ liệu rule hiển thị literal. CDP chỉ loopback trong external test driver, không ship driver hoặc QA authority vào product. QA đã xem screenshot ASAR và package update: bảng/labels đọc được, native/merge Off.

## Source review và negative coverage

Audit trước implementation chỉ bind 5 source refs, chưa ràng buộc đầy đủ bundled-source provenance. Developer bổ sung host-owned sourceSnapshot, kiểm allowlisted SBOM refs/mandatory inputs và lock hiện tại. Đây là source-review gap sửa trước negative runtime repro; không có bằng chứng bypass thực thi trước sửa.

Focused QA xác minh source drift; SBOM path tuyệt đối/traversal/không allowlist bị reject trước bất kỳ read nào; thiếu required refs, hash sai và giới hạn; source symlink/hardlink; loại build/dependency/test dirs khỏi snapshot. ZIP fixture kiểm checksum trước activation, traversal/absolute/backslash/special file, symlink escape/cycle/alias-parent và valid format activation. URL được mock trong tiến trình test, không mạng; binary ZIP fixture không được chạy. Candidate rehashed envelope/sourceSnapshot drift và giả native capability bị reject.

Ba actual negative cases copy candidate vào tree riêng; cập nhật outer tree/hash để kiểm logical coherence bên trong. Inspector từ chối đúng `CANDIDATE_HEADER_PIN_CHANGED`, `CANDIDATE_FALLBACK_APP`, `CANDIDATE_ASAR_CHANGED`; candidate gốc verify lại PASS. Đây là artifact-integrity proof hữu hạn, không OS credential isolation hay publisher authenticity.

## Fuse và local adhoc đã được cấp phép, kiểm chứng riêng

Sau phần pre-sign, owner cấp quyền áp dụng fuse và ký adhoc trên bản sao. QA gọi luồng official @electron/fuses resetAdHocDarwinSignature, thực tế dùng `codesign --sign - --force --preserve-metadata=entitlements,requirements,flags,runtime --deep`. Không sử dụng Developer ID, Keychain identity, credentials, notarization, staple hoặc upload. `codesign --verify --deep --strict` đạt; official readback cả 9 fuse khớp desired policy và fusePolicySatisfied=true.

Own hardened app đạt 6 runtime assertion. RunAsNode và NODE_OPTIONS injection tổng hợp không chạy sentinel trong khi verified product bootstrap vẫn đạt. Node inspector connection bị từ chối khi app còn chạy, không chỉ kiểm sau khi kill; Node inspect khác Chromium CDP dùng bởi driver QA. Actual ASAR header tamper bị runtime từ chối trước bootstrap; external payload tamper bị verifier từ chối trước modified main. Valid ASAR có loose app vẫn boot đúng là positive precedence check, không riêng nó chứng minh fuse. Một negative riêng bỏ archive và đặt loose fallback yêu cầu exit khác 0/42, không bootstrap, không sentinel; kết quả ghi riêng trong qa-missing-asar.json. Không suy negative này thành chứng minh mọi OS/process boundary.

Developer giữ probe inspector ban đầu kiểm port sau khi app dừng, rồi thay bằng qualified probe khi app còn sống. QA không dùng probe yếu ban đầu làm bằng chứng enforcement. Own check ghi checkedWhileAlive=true và connectionRefused=true. Original hardened tree giữ nguyên bytes/mode/link sau mọi launch.

Một docstring cũ nói không bao giờ signing đã được sửa sau full suite. QA giữ old script, kiểm exact phần còn lại và AST bỏ module docstring giống nhau; copy đúng file duy nhất vào isolated workspace rồi prepare/harden lại. Final app toàn bộ bytes/modes/links giống app hardened đã được QA chạy; fresh current-source manifest được liên kết trong `qa-documentation-rebase.json`. Vì executable AST và full app không đổi, không chạy lại 789/148. Không tuyên bố original 365 source hashes vẫn khớp sau delta; cả before/after và bản bind cuối được giữ. Final hardened manifest digest: `2cfc7fe0333d3dc8a48feda54055f5fd19116afe30e52fe47ee31c6f16104939`.

## Verifier source-read guard: FAIL trước sửa, retest và bind cuối

Audit phát hiện 5 fixed host source refs được đọc bằng read_bytes trước khi source_snapshot thực hiện no-follow. QA bổ sung case12: source symlink chỉ trỏ dữ liệu tổng hợp cùng bytes, mock snapshot yêu cầu không được tới bước đó. Actual trước sửa đạt 11/12 và FAIL với MUST_NOT_REACH_SNAPSHOT, giữ `qa-hardening-fixed-source-initial.log`. Đây là đọc synthetic source qua symlink trước deny, không có credential thật bị đọc.

Developer đổi đúng hai comprehension call sites từ read_bytes sang bounded read_regular/no-follow trong verify và prepare. QA chạy lại final 12/12 PASS, chứng minh deny trước snapshot; log `qa-hardening-focused-final.log`. Đây là executable Python verifier delta, khác với docstring-only delta trước đó. Nó không thay Node/Electron runtime hoặc package payload; không dùng AST-equivalence của docstring để che thay đổi guard.

QA giữ script trước guard và exact two-call diff, tạo fresh pre-sign/adhoc candidate, verify policy/signature và so toàn signed app bytes/mode/link với app đã probe: giống nhau. Final digest trong `qa-fixed-source-rebase.json` khớp ở trên; actual runtime proof vì thế gắn được vào cùng app bytes với source provenance đã cập nhật. Một QA rebase setup ban đầu reverse replacement quá rộng bị count assertion chặn trước candidate/signing action; sửa bằng preserved exact source body, giữ `qa-fixed-source-setup-correction.json`, không coi thành business failure.

`qa-final-source-verification.json` xác minh 365 source refs hiện tại khớp isolated copy. Chỉ Python verifier và QA thêm case12 khác original suite source; module docstring và exact guard delta có chain riêng. Cả 30 dependency trees vẫn giống trước/sau adhoc signing. Không sửa historical reproduction PASS hoặc tuyên bố source ban đầu không có delta.

## Gate còn mở

Pre-sign candidate vẫn giữ đúng facts fusesModified=false/signingPerformed=false/policySatisfied=false tại thời điểm kiểm thử. Artifact harden sau đó có fuse đã áp dụng và LOCAL_ADHOC_ONLY; hai mốc không được trộn. Local adhoc không là Developer ID/notarization/Gatekeeper hoặc quyền phân phối.

ASAR nằm trước real payload ngoài archive; trust dựa digest pin/verified wrapper và nguồn tin cậy, không chống main/same-user host bị compromise. Current workspace binding không là independent reproducible publisher build. Official installer extraction failure chưa được sửa ở native binding; fallback checksum-qualified chỉ giải quyết artifact acquisition trong phạm vi này.

Release vẫn cần signature Developer ID/notarization/Gatekeeper, policy phát hành và qualification đúng platform/version, production installer/updater lifecycle, trusted owner/supervisor, native isolation/provider/account policy và owner release approval. Không thay mandatory requirement, không chốt toàn Phase 7 COMPLETE, không bật Phase 8. Checkpoint trước được giữ nguyên; manifest cuối ràng buộc tài liệu/source và mọi bằng chứng của scope này.
