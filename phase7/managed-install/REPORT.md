# Phase 7 — Kết quả managed install và vòng đời cập nhật

Đã hoàn thiện và kiểm thử local managed install/update/rollback cho app ASAR ký adhoc, kèm khóa theo vòng đời process và từ chối schema chưa hỗ trợ. Native/merge tiếp tục OFF. QA độc lập đạt **PASS AFTER RETEST**; release vẫn BLOCKED. Owner xác nhận chưa có hoặc chưa cấu hình Apple Developer/môi trường ký chính thức, nên Developer ID/notarization chưa thể thực hiện trong scope hiện tại.

## Triển khai và quyết định

Managed ASAR bootstrap protocol1 bắt buộc chạy tại versions/<digest>/Agent Studio.app, đọc current receipt trong control DB và kiểm digest/version/generation/state identity trước khi main mở journal. Không có envflag tắt khóa; state environment khác binding bị từ chối. Standalone ASAR ba file cũ không được promote vào managed install.

Control managed.sqlite riêng dùng DELETE; app giữ SHARED read transaction đến khi process kết thúc, updater giữ BEGIN EXCLUSIVE xuyên verify/copy/commit. Không giải phóng khóa chỉ vì cửa sổ đóng, không dựa PID/lease expiry để suy worker đã dừng, không tự kill process khi cập nhật. Khóa busy thì operation/startup bị chặn. Catalog giới hạn16MiB, tối đa1000receipts/8KiB mỗi body; sequence/request hash/action/maxVersion/rollback lineage gắn với SQL và package digest.

Immutable settings gắn state directory path/device/inode; state preflight chỉ đọc schema và số lượng execution chưa giải quyết, không đọc profile/token. Nonterminal hoặc active task pointer chặn promotion. Đây là conservative recorded-execution gate, không xác nhận external worker đã dừng ở mức OS. Không bật native hay thay production owner/supervisor còn thiếu.

Artifact-only historical verifier tách khỏi current-source qualifier: kiểm external trusted digest, toàn tree, ASAR/header/payload/helper, nine-fuse policy và adhoc signature; không dùng recorded source paths làm quyền đọc host. Historical artifact vẫn kiểm được khi workspace source thay đổi; current-source qualification phải từ chối drift. Hash/adhoc không thay publisher authentication.

Chỉ hỗ trợ journal schema22 hiện tại. Managed init/start/update từ chối schema21/23 hoặc schema không biết; không có migration/rollback tự động sang schema khác. Core journal constructor được sửa để kiểm future version trước PRAGMA WAL; legacy migration<=22 hiện có vẫn giữ. State nằm ngoài bundle và giữ run/context/rule pins qua cập nhật/rollback.

## Kiểm thử

- Developer final build/helper/typecheck và **801/801 Node tests PASS**, command70.861s, concurrency4/cap90s; **18mode/148Electron PASS**, cap50s không đổi.
- Developer actual managed lifecycle: **9scenarios PASS**, chứa **18runtime assertions** qua ba lần launch v1/updatev2/rollbackv1. Không cộng thành27test độc lập.
- Independent fresh copy **371source files/30installed dependency trees**, kiểm hash trước/sau. Original scripts/check đạt build/helper/typecheck nhưng Node **799/801 FAIL**; hai case syntheticCLI QA-H02/QA-N02 trả CLI_VERSION_UNVERIFIED trước assertion chính. Giữ original FAIL, không gọi scripts/check đã PASS.
- Đúng hai case chạy riêng **2/2 PASS**; một lần retest exact Node command trên cùng compiled workspace/source, concurrency4/cap90s, **801/801 PASS**, command69.546s/TAP69.507s. Không recompile, không nới cap, không retry thêm để che lỗi. Nguyên nhân ban đầu chưa chứng minh.
- Sau retest: independent **148Electron**, own **4Python receipt/path cases**, fresh managed **10scenarios/18runtime assertions PASS**. Thêm actual interrupted-record denial và rollback trong lúc isolated CSS source có synthetic drift; style được phục hồi trong finally, source/dependency hashes cuối khớp. Không sửa source business của repository để đạt test.
- Schema21 refusal riêng không tạo install root và giữ DBbytes; schema23 actual update refusal giữ exact bytes. SDK future-schema regression và managed guard nằm trong801suite. Chỉ fixture setup được đặt/restoreschema; sản phẩm không thực hiện migration23.

Actual process probes chứng minh: app giữ khóa chặn updater; SIGKILL chỉ fixture process group thì kernel nhả khóa; updater exclusive chặn direct app startup trước main; crash trước commit giữ pointer cũ; crash sau commit giữ generation2 và replay không nhân đôi. Explicit rollback về version trước giữ pin/history; implicit downgrade bị từ chối. Ba screenshot install/update/rollback được QA xem trực tiếp.

## Findings và evidence giữ lại

1. **Schema mutation trước refusal:** QA-MI01 tái hiện schema23 bị từ chối nhưng journal mode đổi DELETE→WAL. Đã chuyển guard trước config; retest kiểm exact DBdigest/mode/version/marker. InitialFAIL giữ tại qa-schema-before-fix.log.
2. **Receipt generation không khớp SQL:** QA-ML06 rehash JSON generation999 trong SQL row1 vẫn được startup nhận. Đã kiểm bounded canonical receipt chain, authoritative SQL columns/request hash và action/version/maxVersion/previousDigest. Initial6PASS/1FAIL và final retests được giữ; đây là audit/binding defect, không gọi thành owner privilege escape.
3. **Python readonly WAL preflight:** PythonSQLite3.51.0 không mở được NodeSQLite3.54.1 journal WAL vừa đóng trong fixture. Chưa chứng minh nguyên nhân; dùng Node readOnly metadata helper, không đổi journal mode để đạt test. Catalog DELETE được actual cross-process tests kiểm riêng.
4. Initial developer test fixture dùng temp ngoài scratch allowlist, rồi clean PATH thiếu Node; giữ các log fail/setup correction. Qualified fixtures dùng private/tmp và explicit Node PATH. py_compile ban đầu muốn ghi OS cache ngoài sandbox; chuyển cache sang private/tmp, không cấp quyền đọc credential hoặc đổi app logic.
5. Initial developer full793PASS là candidate trước8QA cases và receipt guard cuối; final801PASS được chạy riêng trên source freeze. Không ghép kết quả candidate thành full final.
6. Independent initial799/801 và exact retest được tách rõ như trên. Không kết luận lỗi OS, CLI hoặc scheduler chỉ vì retest PASS. Các sample hữu hạn không chứng minh universal/cold reliability.

## Rủi ro, phạm vi và blocker

Qualification là managed UI +recorded execution trên local macOS arm64, trusted installation host. Không chống same-user compromised host, unmanaged process/worker bỏ contract, power loss vật lý, toàn supported-OS matrix hoặc publisher giả mạo. Không tự kill external worker, reconcile unknown effects hoặc migrate schema khác22. Native/provider/credential isolation và trusted production owner/supervisor vẫn là gate trước enablement tương ứng, các capability đó giữ OFF/unavailable.

Developer ID/notarize/staple/Gatekeeper/signed publisher provenance còn chờ môi trường ký chính thức của owner; chưa đọc Keychain/private key/token, chưa upload/deploy/merge. Owner chưa cấu hình ký đã được ghi nhận, không xin lại quyền local adhoc đã được cấp. Không tự chốt toàn Phase7 COMPLETE hoặc mở Phase8.

Xem PLAN.md, QA-DESIGN.md, QA-REPORT.md, REMAINING-GATES.md và results/checkpoint.json. Checkpoint mới nối00864d6b9ec486dcbda51ff1d4596d471ab97d439c5ffd87cb5f01ae6e73e4bc;30requirements và401artifacts trước được giữ nguyên. Exact changed files và source/evidence hashes ghi trong manifest.
