# QA độc lập — analysis decision và recovery preview

Reviewer: `/root/phase5_gate_review`, ngày 2026-12-02. **SCOPED PASS** cho luồng ghi quyết định analysis có trusted main authorization và recovery preview chỉ đọc. Không kết luận hoàn tất Phase 6 hoặc chuyển Phase 7. QA không sửa business code.

## Phạm vi và kết quả

Trước implementation, đã kiểm tra checkpoint Git startup: 30 requirements, 492 source hashes, 149 artifacts và predecessor khớp; SHA256 `fe5488c1508c93b7cbd7bafd42f545ec2e700a2347db2c9bd26cf61e9d6a5548`. Thiết kế đối chiếu docs/06, docs/12, docs/14 và docs/16. Merge approval, recovery mutation và qualification owner/supervisor không nằm trong mốc này.

QA tập trung đạt 8/8 cases và typecheck. Sau source freeze, bản sao riêng của **285 source files** chạy `scripts/check.mjs` mặc định với concurrency 4 và cap 60 giây: build, C compile, typecheck và tests đều đạt; **688/688 tests PASS**, không fail/cancel/skip, test command 57.068 ms. Biên dịch helper một lần trong default check và lưu manifest đối chiếu source/binary SHA. Không fallback hoặc nới timeout.

Bundle desktop mới đạt; **85/85 kiểm tra Electron thực tế** trên 12 chế độ đạt (11 chế độ cũ 77 checks, review-control mới 8 checks). Đã xem ba ảnh độc lập `analysis-pending.png`, `recovery-preview.png`, `review-unavailable.png`: panel đọc được, trạng thái unavailable vô hiệu hóa nút, recovery ghi rõ không có trusted supervisor và không cho enter/resume. Không coi injected dialog/hook trong fixture là bằng chứng native human review hoặc owner identity.

20 dependency trees được sao chép và kiểm tra version/hash/mode/size/link, gồm 1.099 regular files và 14 symlinks. Source và dependency không đổi trước/sau chạy. Đây không phải cold npm ci, tải độc lập hoặc xác minh publisher signature. Electron 45.5.0, HOME và dữ liệu fixture riêng, host execution được cấp quyền, giữ Chromium sandbox/security flags. Không dùng tài khoản thật, auth store, production repo hoặc network install.

## Coverage độc lập

- Exact historical receipt sau khi cursor đã đi tiếp; event body bị sửa trong khi giữ payload hash phải conflict; conflicting decision/request không dedupe nhầm. Request đảo thứ tự key vẫn replay cùng receipt qua service, fixed bridge và main handler mà không gọi lại dialog.
- Driver mặc định absent, foreign run và merge proposal không gọi authorization. Callback trả true nhưng thu hồi root hoặc đổi cursor không thể commit proposal cũ.
- Same-URL navigation trong confirmation, expiry và foreign sender bị chặn. Navigation sau transaction committed vẫn trả committed outcome.
- Bridge từ chối owner/artifact/merge flags nâng quyền, extra receipt refs và sai proposal; lỗi host được redaction.
- Source interrupted đã admission/fence thật trong fixture cho preview stage enter rồi resume sau headless control; read không mutate cursor hoặc lộ raw readback/ref. Root bị thu hồi chặn read, DTO extra supervisor field bị từ chối.
- Authorization function snapshot một lần; thay accessor sau constructor không đổi callback. Rejected Promise là hook sai contract, bị từ chối và drain rejection; không được await/accept.
- SQL fault tại event insertion rollback cả approval cursor; không có receipt giả, exact request vẫn có thể retry sau khi bỏ fault.

Recovery preview dùng planRecovery validation: interrupted/epoch fence, admission/input/context/rules/parent/cleanup, quiescence và root effects. UI chỉ chiếu hash/stage/source; không tạo receipt, không chứng minh side effects đã reconciled bởi operator mới hoặc worker đã dừng ở OS.

## Failures và retest được giữ lại

Developer actual runtime phát hiện business bug: semantically identical request đổi thứ tự key tạo approvalRef hash khác và conflict khi replay/lost reply. Evidence `developer-runtime-retest` FAIL 6/8 được giữ; fix canonical request field order, developer regression và QA key-permutation replay đều đạt. Constructor single-read và rejected-Promise drain là source-audit concerns đã sửa trước case QA tương ứng, không báo thành acceptance bypass đã quan sát.

Hai lỗi focused QA ban đầu là fixture sai document URL và dùng helper propose lần hai trên proposal đã pending (4/6 PASS); đã sửa fixture, giữ log gốc và phân biệt với business bug. Actual launch/rogue-preload fixture failures ban đầu của developer cũng giữ riêng, không suy diễn thành lỗi production.

Developer default full check đầu tiên chạm cap 60 giây (60.018 ms), log chỉ có 443 PASS trước khi bị dừng, không có final TAP counts; **không gọi đó là 688 PASS**. Exact same-source default retry đạt 688/688 trong 57.440 ms; QA fresh default đạt 688/688 trong 57.068 ms. Không sửa source/cap/concurrency để retest. Nguyên nhân host/OS chưa được chứng minh; một lần lặp đạt không xóa failure hay chứng minh universal timing reliability. Historical Git cold-start failures và qualification limits giữ nguyên; mốc này không chạy lại first-use qualification.

## Giới hạn và gate còn mở

Trusted synchronous application authorization không phải proof danh tính owner hoặc nội dung artifact; native dialog chỉ là confirmation UX. Production main mặc định không có hook, action unavailable. Approval chỉ chuyển cursor theo exact analysis proposal, không launch agent, không merge hoặc attestation test PASS. Recovery mutation chờ trusted supervisor riêng; preview không phải portable checkpoint restore.

Native provider, merge và production operator supervisor giữ tắt/không được bật. Whole Phase 6, các màn hình còn lại, real OS stop, human review và release qualification tiếp tục theo `phase6/COMPLETION-GATES.md`.

Evidence: `results/qa-focused*.log`, `results/qa-isolated/reproduction.json`, default `check/summary.json` + `tests.log`, helper manifest, 12 runtime summaries và ba ảnh đã xem. Manifest source/reference/evidence cuối tại `results/qa-final/source-hashes.json`.
