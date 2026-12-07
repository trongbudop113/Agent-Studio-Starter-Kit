# Phase 0 — kiểm chứng Codex chính thức, 2026-11-28

## Quyền và phạm vi

Owner đã cho phép thử tài khoản Codex test qua đăng nhập chính thức bằng câu trả lời “ok”, sau đó xác nhận có đủ ba tài khoản test. Không yêu cầu gửi email/mật khẩu/token. Owner trực tiếp hoàn thành browser login do CLI chính thức khởi động. Không dùng tài khoản để xoay vòng né quota, không cài dependency, không đổi requirement/ADR, không triển khai Phase 1.

CLI: `codex-cli 0.171.0-alpha.13.2`, macOS arm64; Python 3.9.6. Giữ nhánh `codex/phase-0-technical-poc`. Provider tự quản lý credential trong ba profile mới dưới một thư mục private `/private/tmp`, ngoài repo. Helper chỉ đọc control chứa đường dẫn, không enumerate/read/copy auth store. Raw output login, JSON-RPC, email, account ID và token không được ghi evidence. Profile sử dụng hằng ngày không bị login/logout.

Tài liệu chính thức đã đối chiếu trong lượt 2026-11-28: [App Server](https://learn.chatgpt.com/docs/app-server), [authentication](https://learn.chatgpt.com/docs/auth). Dùng managed browser login, initialize/account/read, thread/start/resume, turn/start/interrupt; không dùng private endpoint hay externally supplied OAuth tokens.

## Kiểm tra đăng nhập và identity

Ba lượt `official-login.py <private-control> test-a|test-b|test-c` thực hiện tuần tự, CLI đều exit 0. Bản helper đầu dùng cho A; sau QA tĩnh đã thêm guard đường dẫn/owner/mode, khóa toàn phiên và bounded cleanup trước khi đăng nhập B/C.

Official `account/read(refreshToken=false)` trả metadata kiểu ChatGPT cho cả ba profile. So sánh trong bộ nhớ cho thấy **ba giá trị email khác nhau**, không lưu các giá trị hoặc hash của chúng. Canonical account ID không có trong response được sử dụng; đây là giới hạn độ chi tiết identity metadata, không tự thêm yêu cầu AC mới. Không suy identity từ login status đơn thuần.

Probe metadata đầu được giữ lịch sử; probe `identity-probe-validated.json` là bản sử dụng kết quả so cùng loại trường và kiểm soát control/path đã bổ sung sau QA.

## Kiểm tra runtime

Trusted prompt chỉ yêu cầu nhớ/đọc lại marker tổng hợp. Repo fixture mới không chứa dữ liệu sản phẩm. Mỗi App Server chạy qua OS sandbox có rule deny read các profile test khác và các đường dẫn auth production đã biết; thread có `sandbox=read-only`, `approvalPolicy=never`. Không có item tool được quan sát trong các lượt thành công. Không coi instruction “không dùng tool” là security boundary.

- Ba request đầu tiên ở A/B/C có khoảng request/response chồng lấn; cả ba hoàn tất, mỗi lượt có 3 delta và phản hồi đúng marker. Bằng chứng này chứng minh concurrency quan sát ở client, không đo concurrency compute tại provider.
- Đóng App Server A, mở process mới, `thread/resume`, hỏi marker đã nhớ: hoàn tất với marker đúng và 3 delta.
- Lượt interrupt đầu chưa được xác minh, làm `runtime-probe.json` có overall BLOCKED. Không sửa lại kết quả lịch sử này thành PASS.
- Sửa trình tự probe: chờ đúng notification `turn/started` trước `turn/interrupt`. Lượt A-only sau sửa trả `turn/completed.status=interrupted`, không có tool và 0 delta trước khi dừng. `runtime-interrupt-recheck.json` PASS cho phạm vi A-only, không phải một lần chạy lại toàn bộ ma trận ba account.

## Kiểm tra logout isolation

Sau runtime, gọi official CLI logout **chỉ test-a** dưới khóa exclusive; exit 0. App Server mới báo A không authenticated. B/C vẫn trả cùng metadata như trước, so sánh hoàn toàn trong bộ nhớ.

Để không chỉ dựa vào metadata cache, chạy hai request model mới trên B/C **sau logout A**. Cả hai hoàn tất, phản hồi marker đúng, mỗi lượt 3 delta, không có tool; khoảng request/response chồng lấn. Không có thử nghiệm dùng B/C để chạy tiếp task quota của A.

Chú thích evidence: chuỗi `scope` mặc định của `peers-after-logout.json` còn có “no logout yet” từ template helper runtime; helper runtime không tự logout. Thứ tự thực thi thực tế là `logout-probe.json` rồi `peers-after-logout.json`; phần này giải thích giới hạn nhãn, không thay đổi dữ liệu quan sát.

## Bảng test và evidence

Mọi đường dẫn dưới đây nằm trong `poc/results/official-codex-2026-11-28/`. Command dùng `<private-control>` thay reference thực; không cung cấp credential qua argv/env.

| ID | Command rút gọn | Kỳ vọng | Thực tế | Evidence | Kết quả |
|---|---|---|---|---|---|
| REAL-LOGIN | `python3 poc/official-login.py <private-control> test-{a,b,c}` | Official login hoàn tất, profile test riêng | Ba exit 0 | authorization-and-progress.json | PASS |
| REAL-ID | `python3 poc/official-account-probe.py <private-control> <evidence>` | Metadata so sánh được và khác nhau | Ba email metadata khác nhau, không persist value; canonical IDs unavailable | identity-probe-validated.json | PASS trong giới hạn metadata được hỗ trợ |
| REAL-STREAM | `python3 poc/official-runtime-probe.py <private-control> <evidence>` | Ba stream hoàn tất, client intervals overlap | A/B/C completed, 3 delta mỗi lượt, marker đúng | runtime-probe.json | PASS phần stream/concurrency; overall file vẫn BLOCKED do cancel đầu |
| REAL-RESUME | Cùng command, process A được tạo mới | Resume session với context marker | Marker đúng sau fresh process | runtime-probe.json và runtime-interrupt-recheck.json | PASS |
| REAL-CANCEL-INITIAL | Lượt runtime đầu | Interrupted được xác minh | Không thu được kết quả xác minh; chỉ ghi RuntimeError category | runtime-probe.json | BLOCKED lịch sử |
| REAL-CANCEL | `python3 poc/official-runtime-probe.py <private-control> <evidence> test-a-only` | Chờ started rồi interrupt | Trạng thái interrupted; cleanup hoàn tất | runtime-interrupt-recheck.json | PASS sau sửa trình tự probe |
| REAL-LOGOUT | `python3 poc/official-logout-probe.py <private-control> <evidence>` | A signed out; B/C metadata không đổi | Exit 0, đúng các điều kiện | logout-probe.json | PASS |
| REAL-PEERS | `python3 poc/official-runtime-probe.py <private-control> <evidence> peers-only` | B/C còn inference sau logout A | Cả hai stream completed, marker đúng | peers-after-logout.json | PASS |
| REAL-ISOLATION | Chưa có test end-to-end đầy đủ | Provider/child bị deny credential ngoài quyền | Có policy deny đường dẫn và marker host trước đó; chưa đủ chứng minh toàn bộ | Các source helper và báo cáo isolation trước | BLOCKED |

Không tạo tổng PASS giả bằng cách đếm login/stream từng delta thành test độc lập. Các đoạn runtime thành công không chứng minh mọi loại error, rate-limit thật, sandbox credential hay power-loss recovery đã đạt. Quota exhaustion vẫn dùng fake adapter, không cố làm cạn quota thật.

## QA độc lập và giới hạn

QA đã đọc source helper, phát hiện và kiểm tra lại guard thiếu ở khóa/path, metadata comparison, tool-item allowlist, event IDs và cleanup. Reviewer **không chạy lại các account test**, không đọc control/auth/runtime; chỉ review source và evidence đã lược bỏ danh tính. Xem [QA tổng hợp](QA-OFFICIAL-CODEX-2026-11-28.md), [QA login](QA-OFFICIAL-LOGIN-PREPARATION.md), [QA runtime](QA-OFFICIAL-RUNTIME-PREPARATION.md).

Còn giới hạn quan trọng: policy OS đang allow-default rồi deny các subpath đã biết; chưa default-deny network/Keychain, chưa test child process độc hại/credential sandbox đầy đủ. Caller cùng UID vẫn là threat ngoài guard helper. Cleanup có giới hạn signal/descendant; control/evidence chưa là crash-safe transaction. Evidence thật chỉ bao phủ các flow liệt kê, không đánh dấu toàn bộ AC01–AC13 đạt.

## Trạng thái gate và tiếp nối

AC01 có bằng chứng mới về identity metadata được hỗ trợ, concurrent runs và logout isolation; AC06 có streaming/native resume/cancel thật. Không còn lý do BLOCKED “owner chưa cho phép tài khoản thật” trong trạng thái hiện tại; các báo cáo cũ giữ nguyên làm lịch sử.

**Gate Phase 0 vẫn BLOCKED** bởi credential isolation đầy đủ, giới hạn checkpoint durability/history và phạm vi Claude còn cần hoàn tất/chốt theo baseline. Không tự coi quyền chuyển Phase 1 có điều kiện là miễn các kiểm tra này.

`test-a` hiện đã signed out theo bài logout. B/C vẫn authenticated trong profile test riêng; không copy vào repo hoặc backup. Nếu cần tiếp tục test A, phải mở lại official login để owner tự xác thực, không phục hồi credential bằng cách sao chép.

Checkpoint milestone ở `results/official-codex-2026-11-28/checkpoint.json`; baseline approved không đổi. Next step: PoC credential sandbox end-to-end bằng fixture không có bí mật thật, hoàn thiện checkpoint durability/history và QA lại gate. Chưa bắt đầu Phase 1.
