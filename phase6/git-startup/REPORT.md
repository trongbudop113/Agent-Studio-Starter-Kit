# Phase 6 — Git startup timeout mitigation

Đã thêm một bounded readonly retry vào GitDescriptorReview để xử lý đúng first-invocation timeout đã quan sát. Không tăng production budgets, không sửa C helper/schema19, không bật native provider, operator production hoặc merge. Không Phase7/deploy/real-account test.

## Điều kiện và lifetime

Private instance flag tiêu thụ eligibility ngay trước lần spawn vật lý đầu, kể cả kết quả sau đó là success, missing hoặc failure không retryable. Sau đó không có startup retry ở lần gọi helper khác hoặc operation review/diff tiếp theo trên cùng reader. Tạo reader mới vẫn là trusted main composition hiện hành; renderer không có reset flag/reconfigure/helper path API.

Chỉ ETIMEDOUT, statusnull, SIGTERM và cả stdout/stderr là Buffer hiện hữu0bytes mới được thử lại một lần. Null/undefined/string output không được coi là rỗng. Exit2/security denial, exit3/missing, partial output, ENOBUFS/error/signal khác không retry. Retry vẫn là đọc cùng scoped Git request; không action/provider execution hoặc side-effect replay.

[Node24 spawnSync documentation](https://nodejs.org/download/release/v24.22.3/docs/api/child_process.html#child_processspawnsynccommand-args-options) ghi method chỉ trả sau khi process đóng hoàn toàn; timeout gửi killSignal và có thể tiếp tục chờ nếu child xử lý signal mà chưa thoát. Code đặt encoding=buffer và killSignal=SIGTERM rõ ràng. Trusted C helper không thêm signal handlers/fork/exec; việc retry không phải bằng chứng general OS isolation hoặc hard scheduling guarantee.

## Fencing và ngân sách

Sau timeout và trước attempt2, host kiểm lại current project/approved-root/selected-worktree identity và permissions; helper vẫn ngoài approved root với current owner/mode/nlink/hash/canonical path và dev/inode/size/mtime/ctime khớp bản đầu. Thay path/inode/bytes/mode/root/worktree hoặc revoke grant chặn trước lần spawn tiếp theo. Extra verification FD đóng trong finally; original fd được giữ đến hết acquisition như cũ. Same frozen argv array/request dùng cho cả hai attempts, không chấp nhận source từ provider/model hoặc filesystem path từ renderer.

Giữ timer origin cũ,500ms/call hoặc phần global budget còn lại,2s acquisition,84physicalcalls và16MiB aggregate/decode limits. First attempt và retry đều tính vào calls/time; eligible timeout không có acquired bytes. Reauthorization/hash check tính trong cùng budget; nếu hết thời gian thì không spawn tiếp. Final identity revalidation cũng phải còn deadline trước return. Không warm-up/probe production ngoài timer, không persistent child/cache hoặc tăng resource caps của C helper.

Read remains fail closed nếu second attempt timeout, output không hợp lệ, security denial hoặc bất kỳ deadline/call/size bound bị vượt. Chỉ commit/tree/blob/hash/path comparison đã được verify mới trả data; artifact/workingtree/owner/merge flags không upgrade. Limitation executable pre/post pin chưa atomic trước same-UID hostile host vẫn giữ; không dùng metadata checks để tuyên bố security sandbox.

## Deterministic tests

Developer6 tests/typecheck PASS sau sửa một fixture variant không phù hợp exactOptionalPropertyTypes; không business finding. Coverage: one exact identical retry/success, second/later/next-operation timeout không retry, malformed/partial buffers/error/signal/status fail, original clock/remaining budget, helper bytes/mode/inode/project/linked-worktree drift. Test transport/clock interception chỉ nằm trong test process, không option hoặc hook trong production reader.

Independent5 tests PASS/typecheck PASS, không captured business failure mới. Own pure pack fixture kiểm84calls thật trong injected transport:66commit/tree objects+8pack index/pack và packlist17calls+1retry=84; thêm blob request thứ85 bị chặn trước physical spawn, không partial diff. Kiểm first-call consumption, grant revoke, partial/missing buffers/security denial, same args và final identity verification quá2s phải discard data.

## Actual first-use và regression

Developer5 helper copies ở private paths/inodes riêng đều đọc selected text diff thành công, không executable warm-up trước lần đo. Một mẫu có actual initial timeout đủ điều kiện, retry cùng args thành công; tổng553.955ms,10helpercalls. Bốn mẫu còn lại160–183ms,9calls. Safe traces chỉ duration/timeout/status/signal/errorCode/buffer kinds/bytecounts/argument-identity boolean, không argv/path/object/source content. OS caches không reset; đây là first-use trên các private copies, không universal OS cold-start experiment.

Default scripts/check.mjs giữ nguyên concurrency4 và60s harness cap; developer build/C build/typecheck và672/672tests PASS,0fail/cancel/skip; Node test command53.391s. Developer77/77actualElectron checks ở11modes PASS. Independent fresh TS/C/typecheck và5first-use samples PASS trước full suite; cả5text/9calls, không actual retry ở lượt độc lập. Default check672/672PASS, Node command51.997s; hai Ccompile có manifest riêng. Independent77/77actualElectron checks ở11modes PASS sau fresh bundle.275sourcefiles và20copied pinned dependency trees/1113entries unchanged. Dependency copies có before/after hash/mode/link verification; không cold npm ci, tải độc lập hoặc publisher-signature proof. Không dùng manual concurrency2/180s để gọi default check PASS trong mốc này. Historical original660/661/cold500.535msFAIL ở operator stage giữ nguyên.

## Rủi ro và giới hạn

Mitigation kiểm đúng bounded retry behavior, không giải thích nguyên nhân sâu hơn của startup delay hoặc bảo đảm mọi lần gọi helper đều dưới deadline. Nếu vượt budgets, reader vẫn blocked; later-call timeout không được diễn giải thành startup retry. Finite successful samples/default checks không phải production load/signing/OS isolation qualification.

Operator production vẫn unavailable nếu main chưa có trusted supervisor; owner/actual worker stop, native/provider mapping, artifact/test-content verification và các Phase6 screens/closing gates vẫn riêng. Role skills/level/office/solo extensions tiếp tục hoãn, không chuyển Phase7 hoặc merge/deploy.
