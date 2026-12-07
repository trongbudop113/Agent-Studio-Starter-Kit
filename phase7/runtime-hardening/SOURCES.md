# Nguồn chính thức đã kiểm — 2026-12-05

[Electron45.6.1](https://releases.electronjs.org/release/v45.6.1) là stable được chọn; Chromium156.0.8078.129, Node24.23.0 trong Electron. Node CLI test riêng24.22.3; không gọi hai runtime là cùng phiên bản.

[Fuses](https://www.electronjs.org/docs/latest/tutorial/fuses) được đặt trước ký; RunAsNode/NodeOptions/Node CLI inspect mặc định bật. [ASAR integrity](https://www.electronjs.org/docs/latest/tutorial/asar-integrity) cần headerhash Info.plist cùng EnableEmbeddedAsarIntegrityValidation và OnlyLoadAppFromAsar; tạo archive hoặc điền metadata không tự bật enforcement.

[Fuse API source](https://github.com/electron/fuses/blob/main/src/index.ts) hỗ trợ readback, strict all-fuses và reset adhoc signature. [ASAR API](https://github.com/electron/asar) cung cấp createPackage/getRawHeader/extractFile. Dùng package chính thức đã pin, không tự viết binary patcher.

[Code signing](https://www.electronjs.org/docs/latest/tutorial/code-signing) phân biệt chuẩn bị artifact, ký và notarization. Local adhoc nếu được duyệt chỉ giúp kiểm binary cục bộ; không là DeveloperID/Gatekeeper qualification hoặc quyền phát hành. Không đọc key hoặc tài khoản.
