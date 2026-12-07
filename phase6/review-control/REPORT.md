# Phase 6 — Quyết định phân tích và preview phục hồi

Ngày 2026-12-02, nhánh codex/phase-6-development-studio. Thực hiện tiếp phạm vi Phase6 đã được owner duyệt theo ADR016; native và merge tắt. Không provider/account/network test, cài dependency, deploy hoặc Phase7.

## Kết quả kỹ thuật

Đã nối proposal phân tích đang chờ tới fixed IPC studio:decide-analysis. Renderer chỉ gửi request ID, run, revision, proposal/artifact hashes và approved/rejected. Main kiểm sender/frame/document URL, generation, single-flight, hạn120s và mở native confirmation với exact plan. Hủy hoặc thay document/quyền trước commit không ghi quyết định.

Main-only authorize hook là hợp đồng boolean đồng bộ, được snapshot một lần; thiếu hook mặc định unavailable trước dialog. Promise không được chờ hoặc chấp nhận; rejected Promise được drain để không gây unhandled rejection. Hook phải xác nhận request/plan đang hiện hành. Sau hook kiểm lại current project/root và proposal rồi journal CAS, không await trong khoảng cuối. Không coi native confirmation hoặc hook fixture là bằng chứng danh tính owner.

Journal cung cấp analysis-only record/receipt APIs, không mở mutation merge. Receipt idempotent kiểm đúng event JSON, payload hash, event ID, historical source/target revisions, proposal/artifact, node purpose và transition. Retry sau restart trả cùng quyết định dù host hiện không cấu hình authority; vẫn phải có current project grant. Payload khác cùng request ID bị conflict. Không launch agent hoặc sửa counters/context/quyền qua thao tác này; transition theo workflow version đã pin.

Recovery panel chỉ chọn nguồn interrupted trong tối đa50steps của current node/revision, rồi gọi planRecovery thật. Chỉ hiện stage/source ID và plan/context/requirements/effects hashes khi plan vượt current journal validation. Lịch sử vượt bound, nhiều nguồn, context/rules/cleanup/actions không hợp lệ đều blocked. Không raw readback, account/binding/profile hoặc supervisor receipts. Preview không phải actual checkpoint restore hoặc worker-stop proof; không expose recovery mutation.

DTO và bridge kiểm exact keys/flags, project/run/revision/task coherence. Renderer bỏ dữ liệu cũ khi refresh/selection/error, hiển thị unavailable/blocked rõ ràng. UI dùng text, giữ keyboard focus/buttons và không có Node hoặc generic IPC. SQLite schema19, C helper và production Git budgets giữ nguyên.

## Phát hiện và kiểm thử

Developer focused8tests PASS và independent focused8tests PASS. Developer initial7/8 FAIL là fixture cố tạo proposal thứ hai khi proposal hiện tại đã pending; sửa fixture dùng quyết định trên proposal cũ, giữ log. Independent initial4/6 FAIL là fixture URL/proposal helper; reviewer lưu riêng, không gọi đó là business finding.

Source review độc lập phát hiện rủi ro hook trả rejected Promise và getter thay function giữa hai lần đọc; đã snapshot một lần và drain invalid Promise. QA kiểm chứng bản sửa, không có captured acceptance bypass.

Actual Electron bắt một business failure ở replay sau restart: request cùng trường/giá trị nhưng thứ tự JSON khác tạo approvalRef hash khác, kết quả conflict. Giữ developer-runtime-retest FAIL6/8. Đã chuẩn hóa request thành thứ tự trường cố định trước hashing; unit và QA bổ sung permutation replay qua service/main/bridge. Actual runtime-final8/8 và runtime-visual8/8 PASS sau sửa; không xóa log cũ.

Lượt Electron đầu trong tool sandbox thoát1, log rỗng, không summary; không tính PASS hoặc xác định nguyên nhân sâu hơn. Lượt host execution đầu dừng sau check1 vì foreign-window fixture thiếu explicit preload/project arguments; đã sửa fixture đúng boundary rồi mới bắt lỗi replay trên. Host execution vẫn giữ Electron sandbox/contextIsolation/webSecurity bật. Dialog answers và authorization là synthetic main-only; không human interaction/identity proof. Hai screenshot panel pending/recovery đã được xem, nội dung/controls rõ ràng ở1100×760; chưa qualification accessibility đầy đủ.

Default developer check đầu tiên TIMEOUT60018ms ở cap60s, log chỉ443PASS partial và không có final TAP summary; không gọi đó là688PASS. Giữ nguyên source/concurrency4/cap60s, chạy lại sau khi các lượt Electron kết thúc: build/Ccompile/typecheck và688/688tests PASS,0fail/cancel/skip; Node command57.440s. Chưa chứng minh nguyên nhân OS của chênh lệch thời gian hoặc coi retest là xóa failure đầu. Regression11modes cũ77checks và mode mới8checks đều PASS, tổng85. Independent fresh copy285sourcefiles và20copied pinned dependency trees/1113entries unchanged; default build/C/typecheck và688/688tests PASS ngay lượt đầu, Node command57.068s,0fail/cancel/skip. Fresh bundle và12actualElectron modes85/85PASS. Không warm fallback/cap change hoặc first-use/cold qualification mới. Dependencies được copy/hash/mode/link/version kiểm tra, không cold npm ci/tải độc lập/publisher-signature proof. Independent report/manifest và checkpoint ghi evidence cuối.

## Rủi ro, blocker và bước sau

Production review action unavailable khi chưa có trusted authorization implementation. Owner/artifact-content/real worker supervision chưa qualified. Recovery mutation/readback/effect reconciliation UI cần trusted host riêng; không tự chế receipts để mở tính năng. Current root checks không phải atomic OS filesystem sandbox trước hostile same-UID host; giữ các giới hạn đã công bố.

Finite Git startup qualification của mốc trước và historical failures giữ nguyên. WholePhase6 vẫn cần requirements version/edit, các màn hình baseline khác, project/worktree management, recovery mutation và closing acceptance/E2E. Các extension skills/level/office/solo ở backlog vẫn hoãn. Không đổi approved requirements hoặc ADR.
