# Phase 7 — Runtime, dependency provenance và ASAR/fuse

Owner cho phép cài/nâng dependency và kiểm thử local ngày2026-12-05. Baseline checkpoint a804f5a0c5286f1bea629a6bc760541a75c0e282fbce5e0a7080816a59de697d được giữ nguyên. Không thay 30 yêu cầu hoặc activate Phase8. Native/merge OFF.

1. Pin Electron45.6.1, @electron/fuses2.1.3, @electron/asar4.3.4 qua npm11.6.2 theo packageManager. HOME/config/cache riêng; npm lifecycle scripts bị bỏ, chỉ installer Electron được chọn rõ ràng.
2. Fresh npm-ci/cache rỗng, ghi thực trạng installer và fallback SHA256; không gọi nguồn public/SRI thành publisher attestation.
3. ASAR bootstrap chứa package.json/entry/verifier. Entry pin digest, kiểm toàn payload vật lý trước import main; helper/renderer assets giữ đường dẫn vật lý dưới app-payload. HeaderSHA256 đặt Info.plist theo tài liệu chính thức; current-source snapshot và declared SBOM refs được đối chiếu allowlist, không đọc path tuỳ ý từ package.
4. Đọc actual fuse wire bằng công cụ chính thức, giữ desiredpolicy tách khỏi actualreadback. Chỉ khi owner đồng ý ký adhoc riêng mới flip và reset signature trên bản sao candidate; không dùng certificate/Keychain/private key/notarization/upload.
5. Hồi quy Node/Electron với runtime mới, fresh packaged lifecycle và actualASAR launch/tamper; QA độc lập, checkpoint sau sourcefreeze. Release vẫn BLOCKED khi còn gate mandatory, không gọi adhoc thành DeveloperID.
