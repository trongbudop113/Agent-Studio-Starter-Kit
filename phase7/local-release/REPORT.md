# Kết quả hoàn thiện local Phase 7

Ngày 2026-12-05. Local packaging/security engineering COMPLETE trong phạm vi preview; developer PASS và QA độc lập **LOCAL ENGINEERING PASS AFTER RETEST**, chi tiết tại QA-REPORT.md. Release BLOCKED, native/merge OFF, không triển khai Phase 8. Không tự đổi yêu cầu hoặc gọi toàn Phase 7 COMPLETE vô điều kiện.

## Implementation

Đã thêm build payload từ main/preload/renderer thật bằng esbuild đang cài, bundle runtime dependencies, đặt helper Mach-O và manifest portable, SBOM/source hashes và license. `.app` rebrand executable AgentStudio, package.json/Info.plist đồng nhất. Actual product entry chạy với app.isPackaged=true từ cwd trống, không chạy workspace entry. Artifact binaries được ignore; không ship test harness hoặc QA authority switch.

Manifest toàn cây kiểm exact bytes/mode/link, package metadata, architecture và helper; bootstrap pin digest và kiểm payload trước import main. Descriptor traversal O_NOFOLLOW/mkdirat ngăn alias parent trước mutation; reject hardlink/special/path escape và DB sidecar alias. Hash yêu cầu trust root bên ngoài; không phải chữ ký publisher hoặc OS sandbox.

Installer preview dùng immutable version directories và SQLite WAL/FULL/fullfsync, append-only receipt, generation CAS và request hash. History gắn phiên bản/schema vào actual digest-verified bundle; replay receipt cũ không đổi active pointer. Cấm downgrade tự động; rollback chỉ previous version có operation rõ ràng. Synthetic journal/context/rule pins nằm ngoài bundle và giữ nguyên qua cả ba lần launch.

## Developer evidence

- Default scripts/check.mjs: build/helper/typecheck PASS, **789/789 Node tests**, command70.954s, concurrency4/cap90s không đổi.
- 18 chế độ Electron cũ: **148/148 checks PASS** trên source hiện tại, không suy thành native/account test thật.
- `results/developer-qualified-e2e/summary.json`: **10 package scenarios PASS**, trong đó có **18 packaged runtime assertions** qua fresh install/update/rollback; không cộng thành28 test độc lập.
- Double build cùng nguồn/toolchain v0.1.0 cho cùng full-tree digest `8317a79c9cab20d085f4f57e66a5ab49db767a5f89896b450c243b21b6aecfef`. v0.1.1 update digest `fd3aeab2bc28d097597c449a996a31c5925dbf461ce5ed412eddd747efbde683`. Không suy reproducibility đa máy.
- Actual packaged boot kiểm sandboxed renderer/no Node globals, fixed IPC/default authority unavailable, persisted state, network denial và literal rules. Driver CDP chỉ loopback/temporary; không cấp capability product.
- Actual modified main bundle boot bị chặn trước sentinel side effect, exit1/PACKAGED_INTEGRITY_FAILED; malformed helper argv bị từ chối không stdout.

## QA độc lập

Fresh isolated copy **360source files /20installed dependency trees** giữ nguyên hashes trước/sau, private HOME/temp; không cold npm ci hoặc network/install. Default **789/789Node PASS**, command67.189s/cap90s. Consolidated **148/148Electron**, own **12/12negative**, qualified fresh packaging **10scenarios/18runtime assertions PASS**. Ba screenshot install/update/rollback được QA xem trực tiếp. Final `results/qa-isolated/reproduction-final.json` là **PASS_AFTER_RETEST**; originalFAIL và failed-continuation snapshot giữ nguyên, không gọi first-attempt suite PASS. Không có source/cap changes để đạt retest.

## Findings đã xử lý

1. Launch đầu trả app.isPackaged=false do executable còn tên Electron: giữ FAIL, sửa rebrand binary/Info.plist rồi actual launch PASS. Không sửa assertion để nhận false.
2. QA độc lập chứng minh receipt version/maxVersion sửa lại cùng checksum có thể không khớp bundle thật: bind history vào verified bundle version/schema, giữ initial failing logs rồi retest.
3. QA độc lập chứng minh mkdir(parents) ghi qua symlink trước reject: thay bằng descriptor walk/mkdirat trước mọi creation. Probe ngoài root không còn ghi.
4. Independent isolated first runner đạt789Node và32Electron checks rồi mode git-packed timeout50s, không có final assertions; original reproduction.json FAIL được giữ. Không xác định rootcause hoặc tăng cap; exact-source/same-cap retest và continuation được ghi riêng trong QA-REPORT.md, không đổi originalrunner thànhPASS.
5. Isolated QA copy thiếu empty artifacts parent nên package harness lỗi setup trước build. Giữ log/empty output; tạo đúng empty parent rồi chạy output mới, không sửa source sản phẩm hoặc gọi lỗi setup là production bypass.
6. WAL sidecar probe SQLite từ chối và sentinel không đổi; không gọi thành exploit thành công. Thêm explicit alias rejection. QA fixture rebrand errors được giữ riêng với production findings.

## Rủi ro và blockers

Xem DEPENDENCY-REVIEW.md và RELEASE-CHECKLIST.md. Electron45.5.0 chưa nâng stable45.6.1; review4advisories hữu hạn, copied lock/dependency trees không là cold install hoặc publisher proof. Chưa flip/qualify fuses, ký Developer ID/notarize/staple/Gatekeeper, production updater/supervisor hoặc migration khácschema22. Test update chạy app dừng; không claim crash/power-loss/activeworker safety đầy đủ. Native credential/process isolation, tokenizer/enforcement, provider real-account/Claude, trusted owner authority còn gate trước enablement. Manifest không ngăn same-user attacker thay trusted verifier/digest. Không release/deploy/merge hoặc truy cập credential thật.

## Changed files

Production: apps/desktop/package-integrity.mjs; scripts/build-package-payload.mjs và local_package.py. Test/tooling: scripts/test-packaged-app.mjs, packaged-desktop-seed.mjs, test-local-release.py; tests/package-integrity.test.ts. Hygiene: .gitignore thêm ignored build artifacts. Báo cáo/evidence mới dưới phase7/local-release; cập nhật status/report/README/CHANGELOG. Exact source/changed/artifact hashes nằm ở checkpoint riêng, không sửa checkpoint/evidence lịch sử; 30 requirements giữ nguyên so readiness.
