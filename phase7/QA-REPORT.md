Owner đã chốt Phase7 COMPLETE_LOCAL_VERIFIED ngày2026-12-05/ADR019; xem [closing](closing/REPORT.md) và [checkpoint](closing/results/checkpoint.json). ReleaseBLOCKED/native+mergeOFF; Phase8 được kích hoạt. Các kết quả trước bên dưới là lịch sử.

Cập nhật2026-12-05: [managed lifecycle/schema guard đã có bằng chứng mới](managed-install/REPORT.md), [QA độc lập](managed-install/QA-REPORT.md) và [checkpoint](managed-install/results/checkpoint.json). Giữ native/merge OFF; owner chưa cấu hình ký nên releaseBLOCKED. Các milestone trước bên dưới được giữ riêng.

Cập nhật2026-12-05: runtime45.6.1/ASAR/fuse+localadhoc đã có [bằng chứng mới](runtime-hardening/REPORT.md), [QA độc lập](runtime-hardening/QA-REPORT.md) và [checkpoint](runtime-hardening/results/checkpoint.json). ReleaseBLOCKED; các đợt trước bên dưới giữ riêng.

Cập nhật 2026-12-05: xem [báo cáo local hiện tại](local-release/REPORT.md), [QA hiện tại](local-release/QA-REPORT.md) và [checkpoint mới](local-release/results/checkpoint.json). Bằng chứng initial readiness bên dưới được giữ riêng; không dùng thay QA đóng gói.

# QA độc lập — Phase 7, readiness ban đầu

**INITIAL READINESS PASS — release BLOCKED; Phase 7 đang thực hiện.**

Đã kiểm tra độc lập preflight, chuỗi bằng chứng Phase 6, phạm vi thay đổi yêu cầu và quy tắc Git ignore. Không chạy lại Node/Electron vì 346 nguồn runtime giữ nguyên. 784 kiểm thử Node và 148 kiểm tra Electron là bằng chứng kế thừa từ checkpoint Phase 6 COMPLETE, không phải kết quả chạy mới ở Phase 7.

## Kết quả thực tế

- Lệnh `env GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null node scripts/phase7-preflight.mjs phase7/results/qa-preflight-final.json` trả exit **2**, đúng dự kiến: audit PASS, release BLOCKED. Bản chạy đầu tại `qa-preflight.json` được giữ nguyên.
- Đã đối chiếu 527 artifact của checkpoint cha và 346 nguồn runtime. SHA-256 checkpoint cha: `afb8bba4596fd140b325a542cbb218c012c71f48b8b71c2b03e0d174275c66f0`.
- Trong 30 tài liệu yêu cầu, chỉ `DECISIONS.md` thay đổi theo ủy quyền chuyển Phase 7 tại ADR018. Phần ADR001–017 giữ nguyên byte theo hash baseline. Branch hiện tại là `codex/phase-7-security-release`.
- 16 probe Git ignore đạt: 9 đường dẫn profile/empty-state bị loại trừ; 7 đường dẫn bằng chứng/báo cáo vẫn review được. Các probe tắt global/system Git config và chỉ kiểm tra tên đường dẫn, không đọc nội dung profile.
- 10 khai báo bảo vệ trong source đạt kiểm tra static. Đây không phải bằng chứng mới về cách ly OS, worker hoặc credential.
- Negative test `qa-prefix-negative.mjs` thay nội dung ADR cũ chỉ trong lần đọc của tiến trình kiểm thử, vẫn giữ marker ADR018. Guard từ chối với `UNAUTHORIZED_REQUIREMENT_DRIFT`; file thật không đổi và không tạo output preflight thành công.

## Phát hiện và xử lý

Developer đã ghi nhận lỗ hổng hygiene: pattern cũ bỏ sót profile của milestone mới. Bằng chứng trước sửa nằm trong `gitignore-before-fix.*`; QA độc lập xác minh pattern tổng quát sau sửa bằng cả probe dương và âm. Git ignore giúp tránh commit nhầm, không phải ranh giới bảo mật hoặc ngăn đọc credential.

Audit source độc lập phát hiện preflight ban đầu chỉ kiểm tra marker ADR018, chưa ràng buộc toàn bộ tiền tố ADR cũ. Developer bổ sung hash tiền tố theo baseline; negative test hiện tại xác minh guard đã sửa. Không có bằng chứng thực thi ghi nhận một bypass trước sửa; không tuyên bố đã tái hiện bypass đó.

## Giới hạn và gate còn mở

Native worker/credential isolation, provider policy và tài khoản thật, trusted owner/supervisor vẫn BLOCKED. Review advisory/provenance của dependency và package/sign/notarize/update/rollback vẫn OPEN. Owner release approval chưa được yêu cầu. Tài khoản Claude vẫn chờ kiểm tra sau; không có phiên auth thật trong audit này.

Các liên kết Electron chính thức trong PLAN/THREAT-MODEL là tài liệu được developer ghi nhận đã đọc; audit này không thay thế kiểm tra advisory hoặc qualification runtime/OS. Không cài dependency, ký, upload, deploy, merge hoặc đọc token/profile. Native và merge giữ tắt; Phase 8 chỉ ở trạng thái PLANNED. Kết quả này chốt milestone readiness ban đầu, không chốt toàn bộ Phase 7 và không cho phép phát hành.

## Bằng chứng độc lập

`results/qa-preflight-final.json`, `results/qa-checks.json`, `results/qa-prefix-negative.json` và mã negative test được ràng buộc bằng SHA-256 trong `results/qa-final/source-hashes.json`. Các bản preflight đầu/cuối của developer và QA, lỗi ignore trước sửa, checkpoint Phase 6 và tài liệu cuối được giữ trong manifest.
