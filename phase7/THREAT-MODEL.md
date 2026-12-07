# Phase 7 — Threat model và phạm vi bằng chứng ban đầu

Ngày2026-12-04. Baseline runtime: Phase6 E07 COMPLETE, independent784tests/148Electron checks. Đây là inventory để kiểm chứng tiếp, không chứng nhận native/OS isolation hoặc release.

| Boundary / đe dọa | Đã có | Việc còn mở |
| --- | --- | --- |
| Untrusted text → renderer/IPC | React plaintext, sandbox/context isolation, no Node integration, fixed typed IPC/sender checks; actual E07 tests | Duy trì security regression khi thay endpoint/asset. CSP/session network denial chỉ thuộc renderer, không chứng minh toàn main/worker OS deny |
| Project path/Git → filesystem | Current root identity/grant, bounded descriptor helper và finite symlink/pack/text tests | Native worker/process/credential boundary thực tế trước untrusted execution; không suy thư mục riêng là sandbox |
| Journal/replay → side effects | Immutable pins/receipts, leases/CAS, restart/replay and unknown-outcome fences | Actual supervisor xác minh worker/effect/cleanup trước enablement; không tạo proof từ renderer/model |
| Owner/approval → authority | Typed exact-hash contracts, production hooks absent nên writes bị khóa tương ứng | Trusted owner/supervisor integration và qualification; fake hook/reference không phải danh tính owner |
| Dependencies → application | Pinned installed trees/hash-copy reproduction | Current support/advisories/provenance review; chưa khẳng định bản đã cài là latest hoặc không có lỗ hổng |
| Build/package/update → user machine | Renderer/preload build và source/evidence hashes | Installer/helper/assets manifest, signing/notarization và install/update/rollback E2E; chưa có qualified release artifact |
| Review artifacts → Git history | Sửa ignore profile/empty-state cho mọi milestone Phase6/7, Git engine probes positive/negative | Ignore chỉ chống commit nhầm, không ngăn model/process đọc credential hoặc thay OS permission |
| Accounts/quota/recovery | Account/role/agent độc lập, pause không rotation, recovery unknown/unavailable trung thực | Policy/auth/identity/credential isolation thật theo từng provider trước native enablement; Claude test deferred |

Các kiểm soát renderer được đối chiếu với các mục sandbox, context isolation, IPC sender và CSP trong [Electron Security](https://www.electronjs.org/docs/latest/tutorial/security), đọc ngày2026-12-04. Tài liệu chính thức là hướng dẫn, không thay kết quả kiểm thử app.

Signing và notarization là các bước chuẩn bị bản macOS để phát hành được mô tả tại [Electron Code Signing](https://www.electronjs.org/docs/latest/tutorial/code-signing), đọc cùng ngày. Không truy cập signing credentials/private keys hoặc upload artifact trong milestone này.

## Chính sách release hiện tại

Preflight exit2 khi release chưa qualify. Audit static PASS chỉ cho evidence integrity, source declarations và ignore probes; không mở native, merge, owner authority hoặc distribution. Các gate được liệt kê đúng trạng thái OPEN/BLOCKED/NOT_REQUESTED; không gộp tất cả thành test PASS.
