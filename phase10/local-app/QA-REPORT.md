# QA độc lập — Agent Studio 0.10.0 local .app

Ngày2026-12-13 (Asia/Saigon), reviewer `/root/phase10_app_qa`. **PASS_LOCAL_INSTALLED** cho `/Applications/Agent Studio.app` trên macOS arm64. Đây là bản local adhoc, không chứng nhận Developer ID/notarization, Gatekeeper hoặc quyền phát hành. Release **BLOCKED**; native execution **OFF**; merge **OFF**.

## Bundle, tên và icon

CandidateD hiện hành: `/private/tmp/agent-studio-phase10-app-build-20261213-d/hardened`, digest `0552b15e1910efe07923390e0bfabf98130b2b169fc0463684d4749c7c001d34`; payload `f19684ec9577b351b1c0e2bb17da05f0ee7b56d4ac72a1677dcaf87b86b3ca33`.

Đã chạy current-source candidate verifier và `codesign --verify --deep --strict`, đều PASS. Info.plist có tên/display name **Agent Studio**, version **0.10.0**, executable `AgentStudio`, icon `AgentStudio.icns`, binary arm64. ASAR/header/payload và chín fuse khớp policy, signing `LOCAL_ADHOC_ONLY`. Standalone bootstrap không yêu cầu managed installation path. SBOM chứa local-main, original main, Phase10 configuration view và compiled service/UI contract; không đưa QA driver, test fixtures, database/profile hoặc auth store vào bundle. [Bundle audit](results/independent/bundle-audit.json), [verifier](results/independent/candidate-verify.log).

Đã mở ảnh PNG1024×1024 thực tế: nền ivory/gold, chữ A rõ, bốn nút Agent, alpha ngoài tile; ICNS có header/length hợp lệ và các kích thước retina gồm1024. Icon trong installed bundle khớp source ICNS SHA256 `0ed36daad1dbd5fffc31e712a1369dd1418ed3bad701094e4030239d77dc7154`. [Icon audit](results/independent/icon-audit.json).

## Runtime và bản đã cài

Probe độc lập bên ngoài app chạy đúng binary từ empty cwd với HOME/temp/registered project/state synthetic riêng. Không launch default user profile hoặc tài khoản thật.

| Lượt | Kết quả | Phạm vi |
|---|---|---|
| Candidate cold launch1 |7/7PASS|ASAR boot/version/digest/isPackaged, Phase10 preload/sandbox, config project/empty approved setup, IPC authority denial, compactEN/master16px/focus, outbound denial, private sidecar|
| Candidate reopen2 |7/7PASS|Cùng fixture/state, xác nhận mở lại được và catalog revision0 không tự seed data|
| Existing packaged regression |6/6PASS|Recorded journal/run, bootstrap, no generic invoke/Node, strict IPC, CSP, literal rules và i18n|
| `/Applications` launch1 |7/7PASS|Đúng installed binary, Phase10 screen/gates và sidecar ngoài bundle|
| `/Applications` reopen2 |7/7PASS|Mở lại installed binary cùng private fixture thành công|

Tổng **34 runtime assertions được thực thi qua5lượt**; bốn lượt7case là lặp cùng bộ probe, không gọi là34ca khác nhau. [Summary/counts](results/independent/qualification.json), [probe source](tests/qa-packaged-app.mjs), [installed launch1](results/independent/installed-launch-1/summary.json), [installed reopen2](results/independent/installed-launch-2/summary.json), [legacy6](results/independent/legacy/summary.json).

Đã đối chiếu độc lập toàn **617 entries** (bytes/hash/mode/link) của installed app với candidateD; app root owner đúng user/mode755; signature deep/strict PASS. Receipt mode600. Không thay app cũ. [Installed audit](results/independent/installed-audit.json). `ui-profile` synthetic được tạo mode700, sidecar metadata mode600 nằm ngoài bundle. [Preinstall qualification](results/independent/preinstall-qualification.json).

Đã xem screenshot thực của installed Phase10 compactEnglish: shared warm panel, focus rõ, gate và missing approved setup đọc được, không overflow. [Ảnh app đã cài](results/independent/installed-launch-2/packaged-team-config-en.png). Không chứng nhận toàn WCAG hoặc mọi màn hình/state của sản phẩm.

## Review installer và negative cases

- Output build ban đầu kiểm lexical prefix trước khi normalize có thể tạo directory sai scope trước khi bị reject. Developer đã chuyển sang `p.write_scope` và `p.safe_root` trước write. Negative2PASS: `../` escape bị chặn trước effect và output hiện hữu không bị ghi đè. [Evidence](results/independent/output-scope.json).
- Receipt ban đầu dùng `exists`/`write_text`; QA đề nghị `lexists`, parent nofollow và exclusive nofollow write. Bản được dùng để install đã có parent `p.open_root`, `O_CREAT|O_EXCL|O_NOFOLLOW`, mode600 và fsync. Đây là sửa external install tooling; không sửa app candidateD.
- Installer chỉ chấp nhận đích `/Applications/Agent Studio.app`, parent root-owned/not-world-writable; kiểm full inventory và signature trước/sau rename. Kernel `renameatx_np(...,RENAME_EXCL=0x4)` chặn replacement race; general candidate root guard không bị nới lỏng cho các đường dẫn khác.
- Chạy lại installer sau khi app đã có trả `INSTALL_TARGET_EXISTS_NO_OVERWRITE`, không tạo receipt mới hoặc ghi đè app. [Negative repeat](results/independent/repeat-install-denial.json). Không khẳng định đã mô phỏng mọi race hoặc mất điện.

## Giới hạn giữ nguyên

App đã mở được từ installed path bằng process trực tiếp; chưa chứng nhận Gatekeeper/LaunchServices trên máy sạch. Không xóa quarantine, thay Gatekeeper policy, ký Developer ID, notarize, upload hoặc phát hành. Không dùng certificate/private key/Keychain.

Fixture truyền project/root đã được duyệt bằng test environment. Finder launch mặc định dùng profile riêng `Agent Studio Local Phase 10`; nếu chưa cấu hình approved roots/host/accounts/policies thì không có đội thực thi khả dụng. Không tự cấp HOME grant, tạo account/policy mẫu hoặc giả trạng thái provider. Product Phase10 vẫn metadata/configured-host scope; real-provider/login/binding automation, Flutter/device/API/DB và managed31/sidecar migration/backup chưa qualify. Không merge hoặc tự chuyển phase.

QA không sửa production source hoặc bundle; chỉ tạo probe/report/evidence bên ngoài payload. Các thử build trước candidateD thuộc developer history, không được ghép thành PASS của candidateD.
