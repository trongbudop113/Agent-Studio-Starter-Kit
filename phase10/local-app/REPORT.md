# Phase10 — đóng gói và cài app local

Owner yêu cầu: “Đóng gói bản .app local chứa Phase 10 để tôi mở trong Applications. tạo icon, và tên ứng dụng”. Ngày2026-12-13 (Asia/Saigon). Không merge, commit/push hoặc phát hành trong lượt này. Release BLOCKED; native/merge OFF.

## Kết quả

**Agent Studio0.10.0**, macOS arm64. Icon gốc vector chữ A và bốn nút đội Agent, warm ivory/gold; đủ10PNGiconset/retina và ICNS hợp lệ, không icon Electron mặc định. Assets được giữ trong workspace. Không dùng dịch vụ ảnh/API bên ngoài.

Allowlisted esbuild bundle có main/preload/renderer và backend Phase10; không copy checkout, tests, dependencies tree, state/auth hoặc QA authority vào app. Runtime dependencies được bundle, Electron/native reader đã có được pin. Local wrapper tách profile/data `Agent Studio Local Phase 10`; original product main/gates giữ nguyên. Standard packaging variant vẫn là mặc định, variant local explicit.

Final candidateD SHA256 `0552b15e1910efe07923390e0bfabf98130b2b169fc0463684d4749c7c001d34`; payload `f19684ec9577b351b1c0e2bb17da05f0ee7b56d4ac72a1677dcaf87b86b3ca33`. Standalone ASAR/content/SBOM/source snapshot,9fuses và adhoc signature đã verify; đây không phải DeveloperID/notarization hoặc trusted publisher proof.

Đã cài `/Applications/Agent Studio.app`: 617entries khớp candidate, codesign deep/strict trước và sau copy, không overwrite. Installer dùng staging trên cùng volume và Darwin `renameatx_np(RENAME_EXCL)` để từ chối target xuất hiện đồng thời. Candidate private-root verifier giữ nguyên; installer chỉ chấp nhận riêng OS-root-owned `/Applications` không world-writable, không nới general ancestor guard. [Install receipt](results/developer/install-receipt.json).

## Kiểm thử và findings

Developer:11affected Node tests về package integrity và design consumers PASS. Candidate verify/fuse/signature PASS trong builder. QA độc lập kiểm icon/plist/version/architecture/SBOM/gates, hai lượt cold/reopen với7checks/lượt và6legacy packaged checks. Sau cài, QA kiểm độc lập617entries và signature, chạy lại7checks trên installed binary hai lượt nữa; tổng34runtime assertions/5runs,13unique cases, không cộng lặp thành34ca khác nhau. Reinstall bị chặn không ghi đè, outputnegative2PASS. LaunchServices đăng ký riêng app thành công, không global reset hoặc launch user profile mặc định. Kết quả và hash audit cuối được ghi trong [QA report](QA-REPORT.md); không cộng các lượt lặp thành unique cases hoặc suy thành full suite mới1197.

QA tìm và chốt sửa lexical-prefix output escape trước mkdir, receipt dangling symlink/concurrent overwrite; installer receipt dùng checked parent +lexists +O_EXCL/O_NOFOLLOW/0600/fsync. Hai negative output probes PASS. Actual fixed destination không từng escape hoặc overwrite.

Lỗi tooling ban đầu được ghi nhận: renderer icon main ESM top-level await chờ app.whenReady gây kẹt, sửa scheduling callback và deadline15s; iconutil trong sandbox báo InvalidIconset dù10PNG đúng kích thước, chạy cùng iconutil local ngoài sandbox thành công. CandidateA thiếu ICNS được giữ scratch/incomplete; B/C là intermediate trước entry/inventory/output guard fixes, không cài. Chỉ candidateD được bàn giao. Không cài thêm dependency, đọc token, login, truy cập Keychain hoặc bỏ Gatekeeper/quarantine.

## Giới hạn

Chứng nhận local bundle/opening trên macOSarm64 hiện tại, không release/managed migration/real-provider/OSsandbox hoặc Flutter/device/API/DB certification. Finder launch mới chưa có approved project roots/TeamUiHost/account/policy; không tự setup giả để app trông hoạt động. User có thể mở UI; vận hành đội thật vẫn cần bước cấu hình trusted host/account tiếp theo. Profile/SQLite sidecar ở ngoài bundle, không chạm dữ liệu cũ.

## Changed files

Assets `apps/desktop/assets/agent-studio.svg`, PNG1024 và AgentStudio.icns; local entry `apps/desktop/local-main.mjs`; scripts render-app-icon.mjs, package-local-app.py và optional variant trong local_package.py/build-package-payload.mjs. External installer/probes/reports/checkpoint tại phase10/local-app/. .gitignore bỏ binary deliverables/profiles. UI/backend Phase10 gốc không đổi; sealed checkpoint/QA lịch sử giữ nguyên filebytes. README/DECISIONS cập nhật authorization và local delivery, không sửa lịch sử QA thành productionPASS.
