# QA độc lập — đăng ký thư mục worktree hiện có

Reviewer `/root/phase5_gate_review`, ngày 2026-12-02. **SCOPED PASS** cho đăng ký metadata của existing strict-descendant directory trong registered project. Không tạo/xác minh Git worktree, không cấp quyền execution, không kết luận hoàn tất Phase 6. QA chỉ thêm test/evidence, không sửa production code.

## Kết quả kiểm chứng

Trước thay đổi, checkpoint review-control được đối chiếu: 30 requirements, 507 source hashes, 195 artifacts và predecessor khớp; SHA256 `57c075bbfc2db810488a715ba243dcf442b2f69ecad7abf53b48f6aadad3e76f`. Thiết kế theo FR-04 trong docs/03, Projects UI docs/06 và permission/IPC boundary.

Sau source freeze, QA tạo private workspace mới với **293 source files**. `scripts/check.mjs` mặc định đạt cả build/C compile/typecheck/tests: **703/703 PASS**, không fail/cancel/skip, test command 56.062 ms. Concurrency 4, timeout lệnh test 60 giây và production budgets giữ nguyên; không retry/fallback full suite. Developer full mặc định đầu tiên cũng đạt 703/703 trong 57.365 ms.

Helper C được compile mới trong check, manifest source/binary SHA kiểm chứng; desktop bundle mới đạt. **93/93 kiểm tra Electron thực tế** trên 13 chế độ đạt, gồm 12 chế độ cũ 85 checks và worktree-registration mới 8. Đã xem hai ảnh độc lập `worktree-form.png` và `worktree-registered.png`: form/list đọc được, response chỉ tên/ID, hiển thị rõ registration không xác minh Git hoặc cấp quyền chạy agent.

20 installed pinned dependency trees được sao chép và đối chiếu version/hash/size/mode/link, gồm 1.099 regular files và 14 symlinks. Source/dependency không đổi sau chạy. Không phải cold npm ci hoặc tải/xác minh publisher độc lập. Electron 45.5.0 chạy với host approval, HOME riêng, synthetic fixture và sandbox/security flags giữ nguyên. Không auth store, account thật, production repo hoặc network install.

## Business failure được tái hiện và sửa

**QA-WT09 FAIL trước sửa**: chèn một registration hợp lệ khác sau host final list check nhưng trước candidate repository transaction; `prepared.commit()` vẫn chấp nhận candidate. Assertion yêu cầu từ chối đã thất bại với `Missing expected exception`. Đây là race thực tế ở ranh giới transaction, khác với trường hợp list đổi trước host check vốn đã bị chặn.

Evidence `results/qa-race-before-fix.log` và `.json` giữ nguyên source/dist/test hashes trước sửa. Fix truyền expected worktree list đã snapshot vào repository và so sánh trong transaction BEGIN IMMEDIATE trước bất kỳ insert. Retest QA-WT09 từ chối candidate, chỉ giữ registration thắng trước cùng rows cũ. Cả **9/9 focused QA cases** và typecheck đạt sau sửa; full suite độc lập cuối cũng chạy case này. Không sửa lỗi bằng nới timeout hoặc bỏ assertion.

## Coverage độc lập

- List thay đổi trước host check và trong gap trước SQL transaction; giữ concurrent winner, không mất metadata cũ.
- Selected inode bị thay hoặc unrelated registered worktree trở nên unsafe phải chặn commit.
- Project root equality, sibling prefix, symlink và sensitive component không được đăng ký.
- SQL insertion fault rollback append; exact durable-ID lookup hoạt động sau journal reopen; same request ID khác name conflict.
- Reload cùng URL tại cả picker và confirmation, expiry và foreign sender không mutate.
- Lost-reply replay qua main handler/fixed bridge với key order đảo không mở lại dialog; navigation sau committed transaction vẫn trả committed outcome.
- Exact DTO/correlation/project/worktree/name checks từ chối path/authority extras; host error được redaction.
- Giới hạn 100 được kiểm tra trước picker, không gọi dialog khi đã đầy.

Main giữ project authority và deterministic ID từ project/request ID; renderer chỉ gửi bounded name/request ID. Current root/project/all existing worktree identities và selected inode được revalidate; không rebind/remove/delete. Native confirmation hiển thị selected directory nhưng transport/UI không trả absolute path/device/inode. Confirmation UX không phải owner identity hoặc proof OS execution permission.

## Giới hạn còn giữ

Registration chứng minh directory metadata theo trusted host policy, không chứng minh cấu trúc Git/HEAD/branch hoặc actual worktree isolation. Fixture dialog injection không qualification human native picker/confirmation. Permission/path checks không biến filesystem thành atomic snapshot hoặc chống compromised trusted host/same-UID application code.

Native provider, merge, production operator supervisor và recovery mutation giữ tắt/chưa được bật. Whole Phase 6 và release qualification theo `phase6/COMPLETION-GATES.md`. Historical timing/cold-start FAIL và qualification caveats giữ nguyên; mốc này không chạy lại first-use OS-cache qualification.

Evidence chính: `results/qa-focused.json`, `qa-focused-after-cas.log`, `qa-race-before-fix.log/json`; `qa-isolated/reproduction.json`, default check logs/summary, helper manifest, 13 runtime summaries và hai ảnh đã xem. Manifest cuối: `results/qa-final/source-hashes.json`.
