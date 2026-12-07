# Phase 3 — Recovery trust policy persistence

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner tiếp theo tiếp ADR012 trên branch codex/phase-3-memory-recovery. Predecessor ../native/results/checkpoint.json giữ nguyên; không thay approved requirements/Phase4/native enablement.

## Gap và implementation

Source review phát hiện CheckpointEngine.recover hardcode trusted-fixture/externalSandboxVerified=false cho mọi continuation. QA độc lập đã tái hiện **FAIL thực tế**: nguồn là untrusted, có sandbox fixture cho initial execution rồi provider hiện tại sandbox=false; recover vẫn completed thay vì reject. Lưu nguyên results/qa-negative-initial/tests.log. Default real providers disabled làm giới hạn exposure hiện tại nhưng không giải quyết quyền ở đường phục hồi.

SDK thêm strict ExecutionPolicy {trust,externalSandboxVerified} normalize/freeze và requireExecutionPolicy. Core dùng snapshot RunInput hiện có trước await, chuyển policy vào journal.begin. SQLite schema8 thêm execution_policy metadata cùng transaction executions; triggers chặn UPDATE/DELETE. journal.policy(id) trả frozen allowlist, missing execution bị reject. Records cũ không có row policy mặc định untrusted/false, không backfill trusted-fixture. Journal là trusted storage boundary; actor có quyền sửa schema/trigger vẫn nằm ngoài proof này.

Memory.recoverySource(scope) lấy latest execution cùng project/agent/task và state cancelled/failed/interrupted. Engine và coordinator derive trust từ source; options không có trust override. Historical sandbox attestation không được sao chép: defaultfalse, trusted application phải cấp explicit externalSandboxVerified=true mới cho recovery untrusted. Đây là explicit fresh application assertion cho lần recover, không chữ ký/OS attestation hoặc bảo đảm caller không nói sai.

Coordinator kiểm current capability sandbox=true cùng freshflag trước count và một lần nữa trước readback, driver nhận frozen policy. Source ID recheck qua await; engine pin source ID và claim transaction so khớp expected source trước insert. Source thay đổi không được chạy readback với policy cũ. Journal admission kiểm incoming trust bằng source trust, untrusted cần freshflag và current sandbox=true sau capability await, bên cạnh context/binding/prompt/control proofs hiện có. Không nâng trust từ input model hoặc receipt text; không tự account rotation/retry/reclaim.

Legacy direct engine.recover kiểm missingfreshflag trước claim; khi flagtrue nhưng current capabilities không hỗ trợ, core chặn launch (one-shot claim đã tạo giữ fail-closed). Dùng coordinator để có preflight capability trước claim/readback. Low-level journal.begin cho non-recovery vẫn là API lưu trữ trusted caller; nó không tự chạy provider. Direct recovery admission bị kiểm policy trong transaction, không chỉ dựa prompt.

## Tests và provenance

Baseline265. Developer tests kiểm strictschema, reset attestation + zero driver/claim, successful untrusted recovery chỉ sau freshflag/current sandbox, raw trust/capability bypass, immutable metadata/migration7 missing table, direct recover no inheritedattestation và capability downgrade during count. QA độc lập có actual pre-fix FAIL và các ca source race, caller mutation, frozen driver policy, migration/reopen và forged raw admission.

Lượt developer-first chạy trước bổ sung early direct missingfreshflag check PASS; lượt QA-candidate sau đó ghi FAIL ở historical crash-next-step fixture vì raw journal.begin không nêu fixturepolicy. Đã sửa chính fixture đó truyền explicit trusted-fixture ở source run; không nới default legacy untrusted hoặc xóa log lỗi. Đây giữ mục tiêu test crash/one-shot claim, còn ca legacy unknownpolicy có test riêng phải block. Không gán log lỗi fixture thành pre-fix permission bug thứ hai.

## Giới hạn và bước tiếp

Policy persistence ngăn accidental privilege escalation khi recovery, không tạo production authority system. Trusted fixture classification đầu tiên vẫn thuộc host; malicious trusted caller có thể tự gửi trust khác cho run mới ngoài recovery. ExternalSandboxVerified là assertion của application, phải có OS isolation/permission enforcement thực trước enablement. Driver/token counter injected vẫn cần trusted implementation và ngoài prompt; currentcap=true không chứng minh OS sandbox qua test.

Native tokenizer/model/output/tool qualification vẫn BLOCKED như MATRIX milestone trước; không account/model/API/network/auth/CLI install mới, credentials hoặc token thực. Không production data/delete/merge/deploy/commit/Phase4; Phase3 chưa đóng. Backup live adoption/physical retention và product approval/supervisor boundary vẫn chưa hoàn thiện. Đề xuất bước tiếp: tổng hợp evidence/gap AC04/AC05/AC09 cùng scoped gate trước lựa chọn native integration hay chấp nhận ngoại lệ, không tự đổi approved requirements.

## Kết quả cuối milestone

**Build PASS, typecheck PASS, 278 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final, QA độc lập qa-final2 và isolated clean-copy QA qa-isolated/check. Tổng278 =265 baseline +6 developer +7 QA. QA isolated dùng temporary source copy, offline npm ci --ignore-scripts với configs rỗng và cache private seed từ pinned local npm cache; không đọc user npm config hoặc tải mạng. Copy source hashes và evidence được đối chiếu tại results/verification.json.

Demo synthetic readback tiếp tục completed với durableProof/stableAgent/stableTask/canCloseJournal=true, xác nhận source fixture được giữ đúng; đây không là test untrusted sandbox thật. Không còn finding mở trong scope policy contract. Actual pre-fix permission failure, subsequent historical-fixture expectation failure và các lượt PASS cuối giữ riêng, không ghi đè. Trạng thái tổng hợp và việc tiếp theo ở ../STATUS.md.
