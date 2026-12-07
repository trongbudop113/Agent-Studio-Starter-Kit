Owner đã chốt Phase7 COMPLETE_LOCAL_VERIFIED ngày2026-12-05/ADR019; xem [closing](closing/REPORT.md) và [checkpoint](closing/results/checkpoint.json). ReleaseBLOCKED/native+mergeOFF; Phase8 được kích hoạt. Các kết quả trước bên dưới là lịch sử.

Cập nhật2026-12-05: [managed lifecycle/schema guard đã có bằng chứng mới](managed-install/REPORT.md), [QA độc lập](managed-install/QA-REPORT.md) và [checkpoint](managed-install/results/checkpoint.json). Giữ native/merge OFF; owner chưa cấu hình ký nên releaseBLOCKED. Các milestone trước bên dưới được giữ riêng.

Cập nhật2026-12-05: runtime45.6.1/ASAR/fuse+localadhoc đã có [bằng chứng mới](runtime-hardening/REPORT.md), [QA độc lập](runtime-hardening/QA-REPORT.md) và [checkpoint](runtime-hardening/results/checkpoint.json). ReleaseBLOCKED; các đợt trước bên dưới giữ riêng.

# Cập nhật hoàn thiện local — 2026-12-05

Kết quả hiện tại tại [báo cáo local-release](local-release/REPORT.md), [QA độc lập](local-release/QA-REPORT.md) và [checkpoint](local-release/results/checkpoint.json). Đợt đầu bên dưới giữ nguyên để phân biệt evidence kế thừa với suite mới. Local packaging đã làm; release vẫn BLOCKED, native/merge OFF.

# Phase 7 — Đợt đầu: release readiness và hygiene

Ngày2026-12-04, branch codex/phase-7-security-release. Owner đã cho chuyển sau Phase6; ADR018 ghi authorization sau checkpoint E07 COMPLETE afb8bba4596fd140b325a542cbb218c012c71f48b8b71c2b03e0d174275c66f0. Phase7 đang triển khai, chưa hoàn tất hoặc được phép release.

## Đã thực hiện

- Đọc tài liệu chính thức [Electron Security](https://www.electronjs.org/docs/latest/tutorial/security) và [Code Signing](https://www.electronjs.org/docs/latest/tutorial/code-signing); lập threat matrix theo boundary và mức bằng chứng.
- Tái hiện gitignore chưa phủ profile Electron của milestone mới: Git check-ignore exit1 trước sửa. Giữ snapshot/probe, thêm pattern chung cho profile/empty-state của Phase6/7. Đây là hygiene chống commit nhầm, không credential isolation.
- Thêm scripts/phase7-preflight.mjs: kiểm527 artifact hashes của closing checkpoint,346 runtime source hashes không đổi,784/148 evidence inherited;10 source declaration checks;5 profile paths phải ignored và4 review artifacts phải visible.
- Chỉ append ADR018 vào DECISIONS.md trong baseline30 yêu cầu;29 file khác không đổi. Không sửa Phase6 checkpoint hoặc runtime đã qualify.
- Developer preflight thực chạy: auditStatus=PASS, releaseStatus=BLOCKED, exit2 có chủ đích. Không tự chạy provider, signing, package install/upload hoặc deployment. Independent QA thực chạy final preflight exit2 đúng kỳ vọng: audit PASS, release BLOCKED;9 profile probes ignored và7 review-artifact probes vẫn visible, kiểm với global/system Git config disabled. Parent527 artifacts và346 runtime sources khớp; ADR001–017 exact prefix giữ nguyên, sole requirement delta append ADR018. Manifest/checkpoint được chốt riêng.

## Gate đang mở

Native worker/credential isolation, provider policy/auth/account tests, actual owner/supervisor, dependency advisory/support/provenance review và qualified macOS packaging/sign/notarize/update/rollback. Owner release approval chưa được yêu cầu. Các hạn chế này được giữ thành gate thực tế; không suy suite UI thành production security proof.

Tài liệu Electron nhấn mạnh kết hợp cấu hình renderer, dependency và code, đồng thời kiểm sender IPC; không coi một source flag là toàn bộ bảo mật. Code-signing documentation tách việc chuẩn bị artifact macOS có ký/notarize khỏi build JavaScript. Milestone hiện tại kiểm kê và chặn release, chưa thực hiện các bước phát hành đó.

## Kiểm thử và giới hạn

Developer-preflight-final.json/log và qa-preflight-final.json là evidence mới; source-runtime/evidence Phase6 được kiểm lại bằng hashes, không rerun784 Node/148Electron vì app/core không đổi. Các số đó là kết quả inherited đã chốt, không đếm thành test mới của Phase7. Current installed Node/Electron lấy từ runtime/public package metadata; không kiểm private auth stores, Keychain, private keys hoặc tài khoản thật.

Preflight dựa source declarations/pinned evidence, không formal static analysis hoặc OS/publisher attestation. Copied dependencies không là cold install. Không tuyên bố hết lỗ hổng hoặc ký/notarize đã đạt. Native/merge OFF; Phase8 vẫn planned.

QA source audit nhận thấy guard DECISIONS drift ban đầu chỉ kiểm marker/reference; đã bổ sung exact prefix hash trước ADR018 và chạy lại final preflight. Đây là source finding sửa trước negative runtime repro, không phải captured production authorization bypass. Initial audit outputs giữ nguyên; final evidence dùng các file -final.
