# QA độc lập — Trusted readback/token-budget admission

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Tiếp scope ADR-012, không Phase 4 và chưa đóng toàn Phase 3. Cùng reviewer/account, sandbox mặc định; không thay reviewer hoặc né quota. QA đọc implementation và thêm `tests/qa-readback-budget.test.ts`, report/evidence; không sửa business source hoặc báo cáo/checkpoint lịch sử.

Không real model/network/auth/CLI/control/profile/token access. Token counts/readback/stop là deterministic synthetic callbacks; byte count fixture không phải tokenizer thật hoặc production token estimate.

## Kết quả độc lập

| Command/evidence | Expected | Actual |
|---|---|---|
| Direct QA negatives → results/qa-negative-initial | Driver nhận output budget; các admission/cleanup boundaries đúng | **4 PASS / 1 FAIL**, QA-R01 thiếu budget trong request |
| `node scripts/check.mjs phase3/readback/results/qa` | Sau budget/response-limit/signal hardening | Build/typecheck PASS; **242 tests, 0 FAIL**, trước frozen selection assertion |
| `node scripts/check.mjs phase3/readback/results/qa-final` | Source cuối + frozen model/budget/selection contract | **Build PASS, typecheck PASS, 242 tests PASS / 0 FAIL**, exit 0 |

Node v24.22.3, macOS arm64. Final summary/logs và source/test/evidence hashes tại `results/qa-final/`. Tổng 242 gồm 236 candidate/regression + sáu QA cases, không phải 242 readback cases mới hoặc số AC hoàn tất. Failure log `results/qa-negative-initial/tests.log` giữ nguyên.

## Source findings và provenance

QA-R01 actual FAIL: driver chỉ nhận prompt/signal, không nhận configured maxOutputTokens/model/config, nên assertion budget trong callback thất bại và được sanitize thành RECOVERY_HOST_FAILED. Developer bổ sung frozen budget rồi frozen selection `{bindingId,accountId,providerId}` vào driver request. QA-R01 cuối xác minh đúng giá trị và Object.isFrozen cho cả hai, rồi continuation completed — PASS.

QA source review còn chỉ ra list response bound ban đầu có thể tổng rất lớn; Developer thêm giới hạn tổng UTF8 nội dung lists 1MiB. QA-R06 tạo valid-shaped list vượt bound, reject trước proof/claim, stop một lần; explicit corrected readback sau đó chạy được. Không gọi đây là pre-fix runtime FAIL đã thu được.

Concern ban đầu về verifyPreparationSelection late-DB sau capability await được rà lại: #open đã ngăn registry access sau manager shutdown. Không có pre-fix bug thực tế được QA xác nhận ở đường đó. Developer bổ sung AbortSignal fence cho deadline/caller cancellation; QA-R03 kiểm held capabilities timeout rồi safe-close, release callback muộn không tạo registry reads/proof. Phân biệt pure token counter pending với callback có DB access, không mặc định giữ canClose=false khi driver chưa chạy và callback pure đã bị bounded abort.

## Token budget và structured readback

Đã chạy lại candidate cases exact provider/model/counterRef/inputHash, số nguyên dương, missing/unknown/mismatch count và cả prompt overflow. Input + configured output reserve + overhead phải vừa window; requirements/decisions giữ nguyên whole-context hoặc chặn, không byte estimate giả token count. Counter kết quả bị snapshot/allowlist, raw errors không persist.

Structured readback chỉ năm fields; hashes/list element schemas và exact authoritative requirements/decisions/completed/pending/context comparison. QA-R05 nested object extras/duplicate approved IDs không tạo proof/execution. QA-R06 tổng list bound không phải actual output token measurement; verified host vẫn phải enforce output reserve/model/no-tools bên ngoài prompt.

## Binding/proof và async admission

Proof metadata allowlist ghi cùng durable one-shot claim, không raw prompt/readback text; input hash là continuation snapshot thực tế. Journal.begin kiểm scope/latest context/checkpoint/source execution cùng binding/account/provider/inputHash trong transaction **sau** capabilities await. Claim đã consume không auto retry/reclaim nếu launch thất bại.

QA-R02 prepare proof xong, continuation bị giữ tại capabilities await rồi registry rebind bằng approval: admission từ chối, không execution record. Candidate cases thêm context/binding đổi trong readback, raw inputHash tamper và budget/receipt mutation qua await. Frozen driver selection chỉ là metadata contract; không phải account credentials hoặc proof host đã dùng đúng account native.

Schema5→6 giữ existing claims/context; không có proof cho legacy byte-only claim không được diễn giải thành proof tokenizer thật. Legacy byte-only recover vẫn tương thích trusted callers, không phải toàn hệ thống đã mandatory token-enforced.

## Preparation lifecycle và cleanup

Deadline/caller abort/manager shutdown bounded qua driver/count awaits; late result không claim/launch. Driver stop phải xác nhận trước claim. QA-R04 stop=false giữ coordinator busy và canCloseJournal=false, không tự reset/retry unknown cleanup. Callback fixture không có resource/late DB khi test dọn SQLite; không coi fixture teardown là cho phép app đóng journal khi report false.

Pure token counter là trusted pure callback: khi bounded cancellation xảy ra trước driver, nó không được gọi provider/DB; canCloseJournal có thể true dù promise counter chưa settle. Interface không cưỡng chế mọi JavaScript callback; native host phải tuân contract. Driver cleanup confirmation là local, không remote ack hoặc external rollback.

Developer-first FAIL được ghi trong report chính là test expectation pure-counter canClose chưa đúng; QA không biến thành implementation failure mình đã thu được. Các historical logs và QA missing-budget failure vẫn giữ nguyên.

## Verdict scoped

**PASS cho milestone trusted readback/token-budget orchestration/admission candidate và các fixture boundaries đã kiểm, final 242 tests không FAIL.** Không source finding chưa xử lý trong scope cuối. Không đóng toàn Phase 3 từ sign-off này.

Native tokenizer/model pin và real readback backend chưa enable; continuation adapter chưa enforce actual model/output token configuration. Proof/hash/schema/cleanup refs không chứng minh native account/model/no-tools/billing thực tế, không authority signature hoặc OS supervisor. Providers vẫn default disabled, sandbox unknown/untrusted blocked; không real account rotation/API fallback, release/merge/deploy hoặc Phase 4.
