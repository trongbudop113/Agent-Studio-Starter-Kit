# Agent Studio — bản .app local Phase10

Tên: **Agent Studio**. Phiên bản local **0.10.0**, macOS arm64, Electron45.6.1. Icon SVG/PNG/ICNS gốc tại `apps/desktop/assets/`; chữ A, ivory/gold và bốn nút nối đội Agent. Bản installed tại `/Applications/Agent Studio.app`.

Mở Finder → Applications → Agent Studio. Không cần Terminal, Node hoặc checkout đang mở để chạy bundle. Đây là local preview adhoc, không Developer ID/notarized hoặc phát hành. Release BLOCKED; native provider execution OFF; merge OFF.

## Dữ liệu và giới hạn

Wrapper riêng đặt profile/data mặc định tại `~/Library/Application Support/Agent Studio Local Phase 10/`. Không migrate hoặc đọc dữ liệu app cũ; không copy browser/auth/production state vào bundle. Trong QA có explicit `APP_STUDIO_STATE_DIR`, profile được đặt tại `<state>/ui-profile` trong private fixture. Native flag dev/source mode vẫn bị packaged app từ chối theo gate cũ.

App mở từ Finder với project `local-project` và không có approved roots. Vì vậy bản local chưa tự có project/đội hoạt động: project registration/catalog/task host/policy/account cần trusted setup, không tự cấp quyền toàn HOME, tạo identities mẫu hoặc đăng nhập. UI Phase10 có trong bundle; thiếu approved context/policy/account sẽ hiện unavailable/missing setup. Đóng gói không nâng scope thành provider thật/managed31/sidecar migration qualification.

## Build lại local

Dependencies/tooling đã cài trong workspace; không chạy cài đặt ngầm. Đặt Node24.x vào PATH và `DEVELOPER_DIR=/Library/Developer/CommandLineTools`. Tạo build ở một scratch path mới chưa tồn tại:

```sh
python3 scripts/package-local-app.py /private/tmp/agent-studio-phase10-build-new
```

Lệnh build này áp fuse policy và ký **adhoc local** theo quyền owner đã cấp; không dùng certificate/private key/Keychain, không upload/notarize. Chuỗi: allowlisted bundle → icon/plist branding → sealed tree manifest → standalone ASAR bootstrap → fuses/adhoc → current-source/content/code-sign verification. Không dùng managed bootstrap vì bản độc lập không nằm trong managed `versions/<digest>`.

Installer riêng `phase10/local-app/install.py` chỉ nhận candidate đã verify, đích cố định `/Applications/Agent Studio.app`, staging cùng volume, so sánh toàn bộ617entries và codesign trước/sau exclusive rename. Nếu app cùng tên đã tồn tại thì từ chối; không update/overwrite hoặc xóa app cũ. Không áp dụng installer này cho bản phân phối production.

[Báo cáo](REPORT.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json).
