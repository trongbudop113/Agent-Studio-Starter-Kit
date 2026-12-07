# Báo cáo — Rules UI chỉ đọc

Ngày 2026-12-03. Developer và independent isolated QA đều đạt754/754tests và122/122actual Electron checks. Verdict scoped cuối và binding nằm trong QA-REPORT.md/results/checkpoint.json. Mốc này chỉ hoàn thiện nền tảng xem Rules trong Phase6.

## Triển khai và phát hiện kỹ thuật

Projection mới RulesViewRepository đọc trong transaction, SQL lọc scope trước materialize body; global/role là phạm vi dùng chung được ghi rõ. Preflight chỉ phân loại metadata scope, chặn malformed/unknown scope hoặc archive corrupt thay vì âm thầm bỏ rule có thể mandatory. Verifier hiện có kiểm version/hash; approval refs không được transport. Foreign valid-known scope có body/hash hỏng không bị materialize. Archive preflight yêu cầu exact latest version tồn tại và mandatory=false.

Catalog/history100 versions mỗi trang với keyset; run selector100, historical pin choices10 gần nhất có nhãn giới hạn. Parent preview chọn toàn bộ matching latest active rules, cap1000/262144 byte chặn toàn kết quả. Context được derive từ owner Agent hiện tại/root task của run. Child pin lịch sử đọc từ execution đã được admission, kiểm project/step/task/agent/context/effective hash và historical role identity; không lấy role hiện tại để viết lại lịch sử. Preview catalog mới và pin cũ có thể khác nhau hợp lệ.

Bridge chỉ thêm readRules, fixed `studio:rules-read`; exact wire/DTO, bounded dense arrays, enums, hash/order/cursor và permission checks. Sender/frame/current host grant được kiểm; renderer hủy response cũ khi refresh/selection/unmount và xóa dữ liệu khi quyền/read lỗi. Rule text plaintext, không HTML hoặc provider instruction. Native/merge OFF. Không đổi schema20, RuleRepository, rule-engine, account/auth manager hay execution admission; không lifecycle receipt, file provider write hoặc memory migration.

## Kiểm thử và evidence

- Developer focused cuối17/17 (7 implementation+10 independent cases), typecheck PASS. Initial focused6/7 có lỗi fixture gọi sai tên trigger; sửa fixture riêng, không gọi đó là business defect.
- QA tái hiện hai lỗi thật trước sửa: unknown scope bỏ mandatory rule khỏi parent preview, và archive raw của mandatory rule làm preview vẫn ready. Evidence `results/qa-unclassifiable-before-fix.*`, `results/qa-archive-before-fix.*` giữ nguyên. Preflight metadata/archive đã chặn toàn bộ preview; focused regression đạt. Independent fixture publish giữ dư hash từng FAIL riêng, không nhầm với lỗi sản phẩm.
- Developer default harness concurrency4/test90s/build60s: build/C/typecheck và754/754tests PASS, test64.013s. Không fail/cancel/skip. Actual Electron45.5.0: 15mode cũ114 checks và Rules8 checks =122/122PASS, wrapper50s không đổi.
- Rules Electron kiểm scoped catalog/history/plaintext/hash, parent owner/currentv2 so với actual child/v1, conflict blockedwhole/pin unchanged, foreign/injected lifecycle rejection, revoke clears/late response discard, reopen immutable pin/no migration và compact keyboard/unavailable.
- Đã xem ảnh compact760×540, execution-pin và rule-version: focus viền rõ, text/hash wrap trong vùng đọc, literal <b> vẫn là plaintext và nhãn pin/permission/lifecycle phân biệt được. Đây là kiểm hình fixture, không usability study.
- Independent fresh327source files/20 copied pinned dependency trees: build/C/typecheck và754/754tests PASS63.401s với default concurrency4/90s; 16modes122/122Electron PASS. Source/dependency hashes không đổi sau run. Final source manifest và checkpoint bindings kiểm riêng; helper500ms/call/2s/84calls không đổi. Dependency copy1099 regular files+14symlinks đã kiểm, không cold npm ci hoặc publisher provenance proof.

## Rủi ro và blocker còn lại

Metadata corruption không xác định scope hoặc archive invalid chặn toàn read/current parent preview để tránh bỏ rule bắt buộc; cần operator sửa journal qua quy trình riêng, UI không repair. Catalog pages và run/pin selectors bounded; chưa tìm kiếm arbitrary run hoặc toàn lịch sử pin trong UI. Parent context khác child admission là chủ ý, không dùng preview làm execution grant. Mốc này không đóng Rules editor/lifecycle hay toàn Phase6.

Native/account thật, credential/OS/provider terms qualification, owner authority và merge giữ gate riêng. Không đọc auth tokens, chạy tài khoản thật, cài package, dùng mạng, deploy, commit hoặc merge. Copied pinned dependencies chỉ là local reproduction, không cold npm ci/publisher provenance. Phase8 planned, không triển khai extension tại đây.
