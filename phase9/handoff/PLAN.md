# Phase9.2B — Verified content/criteria/readback handoff

Ngày2026-12-09, owner tiếp tục sau9.2A. Scope headless explicit schema28, không wholePhase9.2; master component consumer/consistency verifier và reportUI còn mốc sau. Release BLOCKED/native+mergeOFF.

## Hợp đồng

Policy có version/host approval và full canonical task definition. Criteria IDs AC01..N map đúng từng acceptance criterion, không thiếu/trùng/đổi text; required stages có QA bắt buộc, và design-stage criteria không được enroll route bỏ Designer. Không lấy policy/hash thay bằng chứng semantic truth; BA/main chịu trách nhiệm bộ yêu cầu nguồn đã duyệt.

Fresh route khai báo handoffPolicyHash trong canonical request đã được routing authority duyệt; route pin/marker và schema28 bind declaration, không mutate/adopt run đang chạy. team_routes và handoff_runs/policy/enrollment tạo atomic trong route transaction. Legacy22/25/26/27 và route không khai báo giữ nguyên, không tự bật verified mode; reader cũ từ chối28 trước PRAGMA mutation.

Offer materialize actual bounded text từ main reader theo opaque ref/project/revision/kind/hash. Không generic filesystem path hoặc renderer-selected reader; host enforce project scope/immutable version/credentials ngoài model. Text phải qua shared conservative unsafe-text/secret heuristics, không universal secret detector. Per artifact16KiB, raw aggregate64KiB, serialized content96KiB, whole offer192KiB. Kiểm trước ghi, không truncate mandatory evidence.

Mọi artifact/test phải map criteria. PASS/FAIL/BLOCKED cần artifact và test refs đúng kind; host criterion verifier trả verdict+verifierRef và phải khớp status caller. NOT_RUN chỉ có thể pending nếu không bắt buộc ở gate hiện tại; completed không được có blocker. Failure decision cần FAIL/BLOCKED thực và đi nhánh typed workflow hiện có. Verifier callback là contract do host inject, chưa general test execution engine hoặc independent business evaluator tự động.

Offer chỉ từ actual completed source, admitted input/rules/skill/context pins, terminal sequence, no pending action và confirmed local cleanup. Immutable offer + existing step-finish/cursor chuyển nguyên tử; direct raw/private finish không có verified offer bị chặn, replay kiểm lại body/declaration/source/content. Source error/quota/auth/cancel vẫn dùng existing typed pause và không bị ép dựng evidence PASS.

Review proposal/decision bind exact latest offer hash, không unrelated artifact hash. Receiver/delivery chỉ chốt từ actual current branch sau review: reject design→Designer, QA fail→Developer, conflict→Analyst; revision/graph/source/target/Agent/requirements/decisions/policy và content/checks vào delivery hash. Không mặc định nhánh approved, không bỏ review.

Readback có objective nguyên văn, requirements/decisions/delivery/offer hashes, completed/pending criteria, exact recipient và next node. Main authority bind actual actorId/contentHash. Module không launch readback worker hoặc cấp tool rights; host phải xác minh actual actor và restricted read-only readback trước khi authorize decision. Đây là trusted application attestation, không proof mô hình đã hiểu hoặc signed owner identity. Không yêu cầu/lưu hidden chain of thought.

Immutable accept/reject receipts, request-id conflict/CAS/replay fences; latest receipt cho latest offer/current revision mới có hiệu lực. Reject supersedes acceptance,3rejects→owner-required; total32decisions/offer để bounded audit. New decision không thay contract worker đã admitted; old request replay chỉ trả historical receipt, không làm nó active trở lại. Recovery source có typed fencing/readback riêng theo core, không automatic resume.

Business plan và admission sau capability await đều yêu cầu accepted exact delivery. Current artifact/version/authority drift chặn launch; next compiled input chứa actual evidence/checks/readback-bound acceptance receipt trước inputHash. Owner review cuối cũng cần exact bundle/readback khi approval đã đề xuất; không merge action.

## Consistency và callback bounds

Preview dùng locked journal read transaction/mutex. Reader/verifier/authority callbacks được snapshot dữ liệu strict, Proxy/getters/Promise không làm authority; callback reentry bị chặn. Sau verifier đọc lại contents/header để phát hiện thay artifact đã đọc trước đó. SQL consistency và immutable reader-version contract vẫn phải do host/OS/store bảo đảm; hai-pass reread không là atomic multi-file filesystem snapshot hoặc boundary trước arbitrary malicious host/SQL owner.

## Acceptance H01–H08

| ID | Kiểm chứng |
|---|---|
| H01 | Canonical criteria coverage/version/policy scope/design requirement và atomic fresh declaration |
| H02 | Actual bounded artifacts/type/hash/text safety, criterion evidence/verifier, missing/false PASS/pending fail-closed |
| H03 | Source terminal/admission/cleanup/input/rules/skills/sequence, offer+finish transaction/replay/direct bypass |
| H04 | Exact review bundle and receiver from actual branch/revision, readback comparison and accept/reject receipts |
| H05 | Plan/admission gate after await, no stale acceptance/actor swap/content change launch; input contains accepted delivery |
| H06 | Reentry/reader/verifier drift, SQL faults/CAS/idempotence/reject limits, no double advance/effect |
| H07 | Reopen/explicit28/options default deny/legacy byte refusal/trigger preflight và historical pins |
| H08 | Root full regression/build/typecheck/21legacy GUI +independent clean-copy/source-dependency integrity |

Không đóng master component graph/propagation/consistency verifier, reportUI9.3 hoặc wholePhase9. Không auth/provider thật/network/install/sign/release/merge; inherited native/OS/supervisor/owner/managed rollout gates giữ nguyên. Mandatory tests giữ nguyên assertions/caps; default2sequential shards concurrency4/per90s/tổng180s, Node và GUI không chồng tải.
