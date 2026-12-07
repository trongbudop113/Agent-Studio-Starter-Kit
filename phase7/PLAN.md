Cập nhật2026-12-05: [managed lifecycle/schema guard đã có bằng chứng mới](managed-install/REPORT.md), [QA độc lập](managed-install/QA-REPORT.md) và [checkpoint](managed-install/results/checkpoint.json). Giữ native/merge OFF; owner chưa cấu hình ký nên releaseBLOCKED. Các milestone trước bên dưới được giữ riêng.

Cập nhật2026-12-05: runtime45.6.1/ASAR/fuse+localadhoc đã có [bằng chứng mới](runtime-hardening/REPORT.md), [QA độc lập](runtime-hardening/QA-REPORT.md) và [checkpoint](runtime-hardening/results/checkpoint.json). ReleaseBLOCKED; các đợt trước bên dưới giữ riêng.

Cập nhật 2026-12-05: các bước local packaging/dependency/E2E bên dưới đã triển khai; xem [kết quả và gate còn lại](local-release/REPORT.md). Kế hoạch đợt đầu được giữ làm lịch sử.

# Phase 7 / E08 — Bảo mật, E2E và packaging

Kích hoạt ngày2026-12-04 theo yêu cầu owner và ADR018, sau toàn E07 closing PASS784/784tests +148/148actual Electron. Branch codex/phase-7-security-release. Không phải release approval; native và merge giữ OFF.

## Đợt đầu đã bắt đầu

- Kiểm chứng checkpoint/evidence Phase6 và giữ runtime code đã qualify.
- Audit threat boundaries, production authority, dependency provenance và packaging readiness; đối chiếu tài liệu chính thức Electron.
- Sửa hygiene cụ thể: gitignore trước đây không phủ private Electron profiles của các milestone mới; thêm pattern chung cho Phase6/7, kiểm bằng git check-ignore và giữ review artifacts visible.
- Preflight có thể chạy lại với output mới: node scripts/phase7-preflight.mjs phase7/results/new-audit.json. Exit2 có chủ đích khi release gate còn mở; audit PASS không đồng nghĩa release PASS.
- Independent QA, requirements baseline append-only ADR018, checkpoint riêng; không sửa checkpoint Phase6.

## Việc tiếp theo trong Phase 7

1. Hoàn thiện threat matrix và kiểm chứng thực tế boundary trước bật bất cứ native/untrusted feature nào; không coi thư mục riêng hoặc chỉ dẫn model là OS isolation.
2. Review current Electron/dependency support/advisories/provenance và build reproducibility; không suy copied pinned dependencies thành cold install/publisher proof.
3. Thiết kế trusted owner/supervisor integration có permission ngoài model; fixture receipts không thay chứng minh thật.
4. Local packaging có manifest/hash, helper/assets placement và install/update/rollback E2E; signing/notarization/distribution giữ gate owner/credentials/tooling riêng. Không tự đọc private keys hoặc đăng nhập.
5. Consolidated security/E2E/release QA và owner approval trước release/deploy/merge. Native/account tests chỉ khi đã được cấp đúng phạm vi; Claude deferred vẫn được ghi trung thực.

Phase8 skills/level, solo-role và office dashboard vẫn planned; không lồng vào E08. Không tự mở account rotation, API billing hoặc deployment.
