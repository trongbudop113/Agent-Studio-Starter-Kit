# Checkpoint milestone Phase 0

> Có checkpoint tiếp nối ngày 2026-11-28 tại `results/recheck-2026-11-28/checkpoint.json`, cùng [báo cáo rà soát](RECHECK-2026-11-28.md). Checkpoint ngày 27 được giữ làm lịch sử; hash source đã thay đổi do các bản sửa nêu trong báo cáo mới.

Ngày 2026-11-27, Asia/Ho_Chi_Minh. Nhánh `codex/phase-0-technical-poc`; repository owner chưa có HEAD. Không commit, merge, deploy hay chuyển Phase 1.

## Yêu cầu và quyết định có hiệu lực

Baseline nguyên văn được lưu trong `results/baseline-snapshot.json`, bao gồm AGENTS.md, README.md, DECISIONS.md, TECHNICAL-POC.md và toàn bộ docs/, prompts/, rules/, backlog/. Hash cho từng nguồn nằm trong `results/checkpoint.json`. ADR approved giữ nguyên; đề xuất chưa duyệt chỉ trong REPORT.md.

Owner chỉ cho phép đọc tài liệu/điều khoản chính thức trên mạng, chưa cho phép thử account thật. Không thu thập token. Phase 0 là giới hạn cứng; Phase 1 cần approval rõ ràng của owner.

## Đã hoàn thành

- Kế hoạch ánh xạ AC01–AC13, kiểm kê môi trường và CLI help; ba empty-profile status đồng thời và static App Server schema probe.
- Harness fake, checkpoint hash/context/Git fixture, SIGKILL worker, lease fencing và SQLite idempotency.
- Developer run cuối 17 PASS / 0 FAIL / 1 BLOCKED.
- QA độc lập cuối 17 PASS / 0 FAIL / 1 BLOCKED và bốn case đối kháng PASS sau sửa. Giữ evidence ban đầu để audit.
- Báo cáo tiếng Việt, nguồn policy chính thức, rủi ro và ADR đề xuất. Tất cả file tạo mới nằm dưới poc/.

## Artifact và phục hồi công việc

`results/source.diff` là patch của ba file harness/worker/test so với file rỗng; không dùng `git diff` rỗng trên untracked files làm bằng chứng. `results/checkpoint.json` có hash source, tài liệu, evidence và danh sách file mới. Các file evidence phụ chứa path repo tạm chỉ để tái hiện; không hứa temp directory tồn tại sau phiên làm việc.

Để tiếp tục: đọc REPORT.md, QA-REPORT.md, checkpoint JSON; so hash nguồn với snapshot trước khi sửa. Chạy `node poc/test.mjs <evidence-path-mới>` trong nhánh PoC khi cần xác minh thay đổi. Chỉ dùng fixture; không re-use profile đang đăng nhập của owner.

## Blockers và next step

Gate **BLOCKED**: chưa có ba account identity/logout isolation, runtime streaming/cancel/native resume thật, sandbox provider/credential isolation và quyền/tích hợp Claude phù hợp. Sandbox positive control bị môi trường từ chối, không có bằng chứng denial thực sự hoạt động.

Bước tiếp theo là giải quyết từng blocker trong Phase 0 theo quyền owner, chạy lại QA độc lập và nộp Technical PoC để owner duyệt. Không có pending action tự động xoay account, đổi sang API, cài package, chạy account thật, merge hay bắt đầu Phase 1.
