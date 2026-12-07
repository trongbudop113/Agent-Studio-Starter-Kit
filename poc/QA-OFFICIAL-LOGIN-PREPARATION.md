# QA độc lập — chuẩn bị đăng nhập Codex chính thức

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner đã cho phép thử Codex thật qua đăng nhập chính thức. QA chỉ đọc tĩnh `poc/official-login.py` và kiểm tra syntax bằng `ast.parse`; **không chạy helper/login**, không đọc control file, thư mục runtime, auth store hay credential thật. Không sửa helper.

## Kết quả đọc tĩnh

- **PASS trong phạm vi source review:** helper không đọc/copy credential store, không thu thập token; Codex CLI quản lý auth. Raw stdout/stderr CLI không được echo/persist; output chỉ có label và outcome allowlist.
- URL mở bằng argv `/usr/bin/open`, chỉ nhận HTTPS prefix `auth.openai.com` và path `/oauth/authorize`; không dùng shell. URL được chuyển cho trình duyệt, không ghi evidence.
- Child environment chỉ có PATH, HOME và CODEX_HOME trỏ profile riêng; config chọn file store. Code tạo root tạm và profile có mode 0700, config/control 0600. Đây là quyền file, không phải bằng chứng process/credential isolation.
- Không có lệnh cố định truy cập profile mặc định của người dùng. Tuy nhiên đường dẫn từ control JSON có sẵn được tin hoàn toàn; chưa xác minh canonical path/symlink để bảo đảm mọi lần chạy đều dùng đúng runtime root mới.
- Syntax parse: **PASS**. Không suy ra đăng nhập thành công, identity đúng, logout isolation hay runtime concurrency từ bước này.

## Phát hiện cần xử lý

| ID | Phát hiện | Hệ quả / đề nghị |
|---|---|---|
| LOGIN-QA-01 | Control JSON không validate runtimeRoot/repository/profile path, không chặn symlink | Chỉ dùng control do helper tạo và được bảo vệ; thêm validation trước khi nhận lại control, không nhận từ repo/untrusted input |
| LOGIN-QA-02 | Không lock, control write không atomic; cho phép hai helper cùng label | Có thể mất profile map hoặc hai process ghi cùng auth store; serialize cả flow hiện tại, thêm lock/atomic control update trước test concurrency |
| LOGIN-QA-03 | Exception chỉ terminate rồi wait timeout 10s; không kill fallback hay process group | Worker/descendant có thể còn chạy sau timeout; thêm cleanup có giới hạn thời gian và xác nhận process đã kết thúc |

Đã báo Developer các phát hiện trước khi lập báo cáo. Không có thao tác hủy/đổi login đang chạy từ QA.

## Verdict

**Chưa xác nhận safe concurrency/process cleanup.** Source có hướng xử lý đúng cho việc không thu thập/log token, nhưng các phát hiện trên giới hạn kết luận. Login hiện tại chỉ nên vận hành tuần tự với control đáng tin do helper tạo; không đánh dấu AC01/AC09 PASS. Runtime đang chờ người dùng, kết quả chưa được QA chứng kiến.

SHA-256 source đã đọc: `55139d5ea55480f04933150dcc4de00f74af36fab47b494d520c75ee798448e3`. Nếu helper được sửa, cần đọc lại source/evidence mới; không đọc auth file để xác minh.

## Kiểm tra tĩnh phiên bản cập nhật

QA đọc lại source sau sửa, không chạy helper hay đọc control/auth/runtime. Developer thông báo `test-a` đã hoàn tất bằng helper ban đầu và `test-b` bắt đầu tuần tự với helper cập nhật; đây là thông tin từ Developer, **không phải runtime QA độc lập đã xác minh**. Các sửa mới không áp dụng hồi tố cho process `test-a`.

| ID ban đầu | Thay đổi quan sát trong code mới | Kết luận tĩnh |
|---|---|---|
| LOGIN-QA-01 | Control mở `O_NOFOLLOW`, kiểm UID/mode; runtime root private đúng prefix dưới `/private/tmp`; repository phải khớp fixture; chặn symlink profile/config | Guard đường dẫn đã bổ sung; không chứng minh chống TOCTOU hay attacker cùng UID |
| LOGIN-QA-02 | `flock(LOCK_EX | LOCK_NB)` giữ trên control descriptor suốt login; seek/write/truncate/flush/fsync cùng descriptor | Các helper dùng **cùng control file/inode** được serialize; chưa có test concurrency runtime, không khóa các control file khác |
| LOGIN-QA-03 | Child có session/process group riêng; exception handler gửi group SIGTERM, chờ 10s rồi SIGKILL và chờ 5s khi leader chưa thoát | Có cleanup tốt hơn cho exception/KeyboardInterrupt; chưa xác nhận mọi cách hủy/descendant |

Các giới hạn còn lại:

- Control update vẫn là ghi tại chỗ rồi truncate/fsync, **không phải atomic replace/crash transaction**. Crash giữa các thao tác có thể để JSON hỏng; khi đó fail-closed chứ không tự suy đoán profile khác.
- Wrapper chưa cài handler riêng cho SIGTERM/SIGHUP; mặc định các signal này có thể kết thúc wrapper mà không đi qua exception cleanup. Nếu leader đã thoát nhưng descendant bỏ qua SIGTERM, `wait()` thành công cũng chưa chứng minh cả process group đã kết thúc. Cần kiểm thử lifecycle/signal riêng trước khi tuyên bố cleanup đầy đủ.
- `O_NOFOLLOW` bảo vệ thành phần cuối control path; việc kiểm path/symlink ở Python vẫn có race nếu attacker cùng UID sửa filesystem. Không thay thế OS isolation.
- Không có token collection/logging mới quan sát được trong source. Binary vẫn tự quản auth, env vẫn allowlist. Không đọc auth để kiểm chứng.

SHA-256 phiên bản cập nhật đã đọc: `d2e55d7e90bf7509cd2dc3587c5d9d962ee9bf98a70accca4bfc6307e68fc7ef`.

**Verdict cập nhật:** Các guard được bổ sung đúng hướng, syntax parse PASS; ba phát hiện ban đầu đã được giảm rủi ro ở mức source. Chưa cấp PASS cho concurrency/cleanup thực tế, account identity, logout isolation hay credential isolation. Phase 0 gate vẫn theo báo cáo tổng; không có kết luận production-ready.

## Đọc tĩnh probe metadata tài khoản

QA chỉ đọc `poc/official-account-probe.py` và AST parse, không chạy probe và không đọc control/auth/runtime. Developer thông báo login `test-a`/`test-b` thành công, `test-c` đang chờ; QA chưa xác minh runtime đó.

- Source chỉ gửi `initialize`, notification `initialized` và `account/read` với `refreshToken: false`; không có request login/logout, model run, token export hay direct auth-store read.
- Raw RPC stdout được parse trong memory, stderr bỏ; evidence/console chỉ chứa label giả, status enum, boolean distinct và mô tả scope. Các exception RPC chủ động dùng thông báo cố định, không sao chép raw provider error.
- Syntax parse PASS. Chỉ từ đọc tĩnh chưa thể chứng minh metadata thực tế, phiên đăng nhập hay zero side effect bên trong CLI chính thức.

| ID | Phát hiện trước khi chạy | Đề nghị |
|---|---|---|
| META-QA-01 | Không dùng shared control lock khi đọc/khởi chạy; có thể đụng login đang viết profile/auth | Chờ các login xong và dùng cùng lock để fail-closed khi có helper đang chạy |
| META-QA-02 | Fallback từng profile giữa id/accountId/email nhưng không giữ identifier kind | Chỉ so sánh cùng một field cho cả ba; ghi rõ basis ẩn danh. Email khác nhau chưa phải chứng minh canonical account IDs khác nhau |
| META-QA-03 | Control paths và output path được tin từ caller; output không chặn symlink/ngoài evidence | Validate root/repo/profile theo helper; giới hạn output vào evidence được chỉ định, không chạm profile/auth store |
| META-QA-04 | Cleanup vẫn phụ thuộc wrapper đi qua finally và leader wait; signal termination/descendant chưa kiểm chứng | Không tuyên bố process cleanup đầy đủ từ static review |

SHA-256 probe đã đọc: `66ff860249a3cfeb734e1fc6fde81e5e018cb299c0943e4b986c9ff714acbdb3`.

Đã báo Developer các phát hiện trước khi chạy. **Chưa cấp PASS cho ba identity distinct:** cần sửa basis comparison, bảo đảm không race login và lấy evidence runtime ẩn danh. Các guard metadata không thay cho logout/concurrency/credential isolation.

## Kiểm tra tĩnh probe metadata sau sửa

QA đọc lại source probe, vẫn không chạy hay đọc control/runtime/auth. Theo Developer, ba login đã hoàn tất tuần tự; lượt metadata trước khi sửa được coi là superseded, lượt typed probe mới đang chạy. QA chưa kiểm chứng kết quả runtime của các lượt này.

- META-QA-01: source đã có `O_NOFOLLOW`, kiểm UID/mode control và `flock(LOCK_SH | LOCK_NB)` giữ suốt probe. Shared lock này loại trừ helper login dùng exclusive lock trên **cùng control inode**; nhiều metadata reader vẫn có thể chạy đồng thời. Không có bằng chứng runtime lock từ QA.
- META-QA-02: mỗi identity có field kind; chỉ so sánh distinct khi đủ ba giá trị và cùng kind. Evidence có `comparisonBasis`; email được mô tả rõ chỉ là email provider công bố, `canonicalAccountIdsVerified` chỉ true với id/accountId distinct. Không còn gộp các kind khác nhau thành một kết luận distinct.
- META-QA-03: root private đúng prefix dưới `/private/tmp`, repo/profile canonical đúng fixture, kiểm UID/mode profile, chặn final symlink. Output được giới hạn bằng resolved path dưới `poc/results` và chặn symlink đích tại thời điểm kiểm tra. Không đọc auth store hay ghi identifier vào evidence từ code quan sát được.
- META-QA-04 vẫn là giới hạn: cleanup/signal/descendant chưa được test, path checks chưa chống TOCTOU, output write chưa phải atomic replace. Các guard Python và mode file không phải security boundary chống attacker cùng UID.

SHA-256 probe cập nhật đã đọc: `f26db1da3a50cebae195da06e0302677f6e1e88116d1e72ed45828e47a33c536`.

**Verdict tĩnh:** ba nhóm phát hiện metadata đầu đã được xử lý trong source; syntax parse PASS. Chưa tuyên bố runtime login/identity/logout/concurrency/isolation đạt. Nếu lượt mới trả PASS theo email, chỉ dùng cho distinct exposed-email metadata và giữ giới hạn canonical account ID; không nâng thành AC01 toàn phần. Không thay các evidence cũ bằng kết quả suy đoán.
