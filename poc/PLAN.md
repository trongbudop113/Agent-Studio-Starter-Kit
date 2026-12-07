# Phase 0 — kế hoạch và giới hạn

Ngày: 2026-11-27 (Asia/Ho_Chi_Minh). Nhánh: `codex/phase-0-technical-poc`.

Đã đọc AGENTS.md, README.md, DECISIONS.md, TECHNICAL-POC.md và toàn bộ tài liệu trong docs/, prompts/, rules/, backlog/. Baseline chưa có commit; không stage/commit các tài liệu đang untracked của owner.

## Kế hoạch triển khai

1. Ghi môi trường, CLI help; chỉ kiểm tra profile rỗng, không truy cập kho đăng nhập hiện hữu. Chờ owner cho phép mạng/tài khoản trước các bước tương ứng.
2. Harness tối thiểu Node.js dùng thư viện chuẩn, không cài package. Node là nền tảng baseline; TypeScript, Electron, React, SQLite/XState production được giữ nguyên trong ADR, chưa triển khai Phase 1.
3. Chạy trong Git repo dùng một lần do test tạo trong thư mục tạm; mọi định danh/account là dữ liệu giả. Registry provider/account/role/agent độc lập, event stream và capability fail-closed.
4. Checkpoint có hash, artifact Git, quyết định/rule đã pin; kill worker thật rồi khôi phục qua fake provider, kiểm tra readback, duplicate và checkpoint hỏng.
5. Thử sandbox với marker giả, không đọc credential thật. Phân biệt kiểm thử cơ chế sandbox với isolation end-to-end của provider chưa xây.
6. QA độc lập theo AGENTS.md và backlog/SPRINT-PLAN.md; checkpoint cuối và báo cáo có evidence. Dừng tại gate owner.

## Ma trận AC và bằng chứng dự kiến

| AC | Thử nghiệm Phase 0 | Giới hạn / gate |
|---|---|---|
| AC01 | CLI help, ba CODEX_HOME rỗng, concurrent status | Ba account thật, identity, logout isolation cần owner và đăng nhập chính thức |
| AC02 | Thêm Designer động; snapshot run cũ bất biến | Không xây workflow editor |
| AC03 | Rebind giả có approval, giữ UUID và history, chặn lease đang chạy | Không tuyên bố account thật đã xác minh |
| AC04 | SIGKILL, hash, reconcile effect với idempotency key, resume | Chỉ side effect nội bộ có khóa duy nhất; external effect cần reconcile riêng |
| AC05 | Quyết định/rule/requirements pin, readback sai bị chặn | Không hứa reasoning giống nhau |
| AC06 | Streaming/cancel/error fake; unsupported capability bị chặn | CLI thật streaming/resume cần account test |
| AC07 | Ba lần QA lỗi rồi pause | State machine nhỏ cho PoC; chưa phải XState engine |
| AC08 | Approval phải gắn đúng hash | Chỉ thử guard; không thực hiện merge |
| AC09 | Cross-profile marker, path/symlink, log redaction | chmod/path riêng không đủ; sandbox không chạy thì BLOCKED |
| AC10 | Quota fake → pause + retry-after, không đổi account | Không tự động xoay tài khoản |
| AC11 | Backup allowlist chỉ checkpoint/artifact giả | Không export profile/auth store |
| AC12 | Đọc policy chính thức nếu được phép | Claude chưa cài; không rõ quyền orchestration thì BLOCKED |
| AC13 | Báo cáo test có command, expected/actual/evidence | Có mandatory BLOCKED thì gate chưa đạt |

## Mâu thuẫn / điểm cần phân biệt

- P0 trong PRD là mức ưu tiên tính năng, không phải cho phép xây mọi tính năng ở Phase 0.
- AC01 đòi ba profile/account độc lập; ba đường dẫn hay status unauthenticated không đáp ứng AC01.
- AC03 chỉ áp dụng thay account hợp lệ có approval; không được dùng để né quota AC10.
- ADR-006 có điều kiện; subscription không đồng nghĩa cho phép third-party orchestration. Không tự chuyển sang API.
- Repo chưa có HEAD, vì vậy checkpoint mã nguồn dùng hash file và bản diff có thể áp dụng lên repo rỗng; repo fixture có HEAD riêng.
- Không sửa requirement/ADR approved. Mọi thay đổi kiến trúc đề xuất chỉ ghi trạng thái đề xuất.
