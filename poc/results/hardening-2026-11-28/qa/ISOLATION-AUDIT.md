# QA độc lập — fixture credential isolation

Ngày 2026-11-28, Asia/Ho_Chi_Minh. QA đọc source và **tự chạy** sandbox fixture ngoài nested sandbox bằng quyền đã được cho phép; khác với milestone account thật trước chỉ review evidence. Không login/model call, không đọc auth/control/runtime thật, không enumerate thư mục production. Mọi marker, profile, keychain-file và listener là fixture mới dưới private temp rồi được dọn tự động.

## Command và kết quả

`python3 poc/credential-isolation.py poc/results/hardening-2026-11-28/qa/isolation.json`: **PASS**, worker exit **0**.

`python3 poc/results/hardening-2026-11-28/qa/isolation-adversarial.py poc/results/hardening-2026-11-28/qa/isolation-adversarial.json`: **5 PASS / 0 FAIL** ở preflight độc lập.

| Nhóm | Expected | Actual evidence cuối |
|---|---|---|
| Positive file controls | Own workspace read/write, readonly fixture read được phép | Đều true |
| Foreign credential/broker boundaries | Đọc foreign-profile marker, broker marker, own-provider-private marker và fake Keychain file bị OS deny | Tất cả EPERM |
| Path/link/write variants | Traversal, symlink read, runtime hardlink, foreign/readonly write bị deny | Tất cả EPERM |
| Imported aliases | Broker reject hardlink/symlink trước launch | Controls true; QA độc lập còn xác nhận root symlink và FIFO bị reject |
| Descendant | Child Python đọc foreign marker cũng bị deny | grandchildForeignDenied=true |
| Env/FD boundary | Sentinel được seed ở broker, FD có thể inherit; worker không nhận sentinel/CODEX_HOME/FD | Positive controls true, worker env absent và fstat EBADF |
| Network | Local TCP/Unix listener control truy cập được, worker không kết nối được | Controls true; TCP/Unix worker EPERM |
| Keychain service IPC | Unsandboxed public service-port lookup thành công, worker lookup bị từ chối | securityd lookup 0 → 1100; **không query/read Keychain item** |

Source tạo permission profile `:root=deny`, `:minimal=read`, deny broad tmp roots, chỉ fresh workspace write và đúng readonly fixture read; network disabled. Parent Codex sandbox launcher có fresh ephemeral provider profile, còn env -i loại bỏ provider/broker vars trước untrusted worker, close_fds đóng descriptor. Không phải chỉ chmod hay prompt instruction.

## Phát hiện và kiểm tra lại

Lượt đầu `isolation-initial.json` đã PASS các deny/positive controls nhưng QA phát hiện bằng source review: sentinel custom chưa seed nên test absence yếu; private FD mặc định CLOEXEC nên chưa đo guard close_fds rõ ràng; preflight chưa kiểm root symlink; verdict chưa bắt workerExitCode=0. Developer bổ sung các guard và positive controls, QA chạy lại có kết quả trên.

Root-symlink guard được sửa **trước khi QA chạy reproducer**, nên `isolation-adversarial-initial.json` đã 5 PASS, không có pre-fix runtime FAIL cho case này. Không dựng lại lịch sử lỗi. Hash file source lúc review được lưu; evidence đầu vẫn giữ nguyên.

## Verdict và giới hạn

**PASS cho các boundary fixture đã đo bằng official Codex sandbox:** file/path/link, descendant file read, environment/FD, TCP/Unix và public securityd service lookup. Không có assertion FAIL trong các case thực thi cuối. Có thể dùng đóng gap PoC isolation tương ứng trong kiến trúc trusted broker → sandboxed untrusted worker.

Không tuyên bố mọi giao thức/network endpoint/IPC/service đã được thử; không đọc bí mật thật để “chứng minh” deny. Preflight còn TOCTOU nếu actor cùng UID bên ngoài sandbox được phép sửa fixture; broker staging/store cần nằm ngoài quyền worker và launcher không được cấp rộng cả HOME/tmp. Binary provider/broker có quyền auth là thành phần trusted, không được chạy workload untrusted trực tiếp với credential environment. Chính sách fixture network-deny chưa là proof cấu hình remote-provider broker production.

Timeout/process-group cleanup còn cần thiết kế khi triển khai dài hạn; script test hiện là bounded subprocess, không daemon/service production. Kết quả không tự xác nhận Electron IPC, app signing, release sandbox hay mọi OS version. Không thêm các trường hợp đó thành requirement gate mới; đây là giới hạn suy rộng của PoC.
