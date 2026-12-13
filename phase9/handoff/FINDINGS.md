# Technical findings — Phase9.2B verified handoff

Ngày2026-12-09, release BLOCKED/native+mergeOFF. Headless contract scope; không master component consumer verifier hoặc runtime model-comprehension qualification.

## Persistence/admission

Schema28 explicit handoffs trên teamRoutes27; new route có handoffPolicyHash trong canonical approved request. Header/declaration/policy/context binding được kiểm, không adopt/mutate legacy run. Policy nguồn là canonical task definition, đủ AC01..N và text exact, QA required cho mọi criterion; design-required policy không enroll route skip Designer.

Offer đọc actual text theo opaque scopedref/revision/kind/hash, whole-file text-safety/secret heuristics, raw/serialized bounds. Criteria references phải đầy đủ, không unmapped artifact; PASS/FAIL/BLOCKED cần host verifier và đúng evidence; NOT_RUN không được vượt required current gate. Không chạy command từ artifact hoặc coi test JSON tự thân là verified business result; actual verification do injected trusted host callback chịu trách nhiệm.

Workflow finish hooks chặn direct completion/replay cho declared run nếu thiếu verified offer; source terminal/admission/input/rules/skill/cleanup/action fences hiện có không bị bypass. Offer/step finish/cursor cùng transaction, SQLfault rollback. Existing non-completed terminal errors/quota/auth/cancel vẫn vào typed pause, không đòi giả dựng PASS evidence.

Review proposal/decision phải bind latest offer hash. Recipient không đoán từ approved branch; delivery bind actual current node/revision sau review, source/targetAgent/role/workflow/policy/requirements/decisions/criteria/content. Design rejection quay Designer, QA failure quay Developer cần delivery/readback mới. Final owner-review receipt/null-Agent không là signed owner authentication hoặc merge authority.

Accept/reject immutable, exactrequest replay và conflict checks; latest receipt cho latest source/delivery mới có hiệu lực. Reject có thể supersede acceptance trước admission,3rejects yêu cầuowner;32decision/offer cap. Không nhận quyết định mới thay contract worker đã admitted. Request replay chỉ trả historical receipt, không kích hoạt lại acceptance cũ. Input compile có actual verified delivery và acceptanceReceiptHash trước inputHash; gate kiểm lại sau provider capability await.

## Independent actual defect và fix

QA-VH12 tái hiện reader đọc A xong, khi đọc B callback đổi live A; first-pass snapshot vẫn khớp stored, preview từng trả dữ liệu dù A đã đổi. Log qa-adversarial-initial.log và corrected/extended logs giữ riêng. Fix reread contents sau verifier/callback và revalidate header/source authority, so exact contents với snapshot; preview trong locked journal transaction và mutex; recursive callback invocation denied. VH12 cuối PASS.

Đây là bounded consistency check trong injected-reader contract, không atomic multi-file filesystem snapshot hoặc security boundary trước arbitrary malicious host/SQL owner. Reader phải thực thi immutable revision/project grant/file constraints ngoài model. Hash/recheck không chứng minh source semantics đúng hoặc model hiểu.

## Fixture expectations giữ strict gates

Root raw-finish test ban đầu dùng non-digest requirementsHash nên validator chặn sớm; đã sửa exact canonical hash để kiểm thật verified-offer gate. NOT_RUN không evidence nhưng manifest có unused refs bị stricter UNMAPPED_ARTIFACT trước REQUIRED_CRITERION; expected error mở đúng hai gate, không nới implementation. Missing-test case bỏ unused test khỏimanifest để kiểm chính xác VERIFIER_REQUIRED.

QA initial expectedemptycriteria coverage nhưng unmapped artifact chặn sớm, đã ghi rõ. Review-reject initial fixture dùng analysis review (baseline trả owner pause), đổi actual design-review fixture để kiểm nhánh Designer retry có thật. Competing-connection role-mutation trong preview bị locked transaction ngăn trước (busy_timeout0), test xác nhận registry không đổi và readback gate vẫn đóng; không gọi blocked write là product vulnerability.

## Text safety reuse

Moved existing pure Git text-safety heuristics sang SDK/text-safety, Studio reexport nguyên semantics; database dùng cùng policy trước lưu artifact. Không nhân bản regex, không chỉnh production Git policy để test qua. Không universal secret detector; credential directories/opaque-source permissions và actual sensitive-data prevention vẫn cần host reader bên ngoài model.

## Readback scope

Module không launch readback model/session hoặc tự tạo response thay Agent. Main authorizer bind actorId+contentHash; host phải xác minh actual actor và restricted read-only session trước approve. Structured exact readback/criteria/hash gate được kiểm bằng synthetic host responses, không guarantee model thực sự đọc/hiểu; thêm mode/proof string từ cùng callback không tạo thực chứng mới. Actual restricted-session/provider qualification cần gate riêng trước tuyên bố semantic end-to-end. Không hidden chain-of-thought.

Default desktop22/devsolo25/routing27 không mở28; chưa managed28 migration/backup/update/rollout, selector/handoff UI hoặc provider/OS/credential/owner/supervisor/release enablement. Whole9.2 còn component consistency,9.3reports/UI và9.4whole-phase E2E. Giữ prior CLI availability/GUI findings như lịch sử, không gọi đã giải quyết chỉ từ regression PASS.

## Supplemental trước final freeze

Owner-pending-readback offer retry: full four-role test bổ sung exact source offer retry sau final owner proposal, trước owner readback. Trước sửa bị HANDOFF_READBACK_REQUIRED (developer-owner-replay-before-fix.log); cache branch phải kiểm integrity trước nhưng không áp gate tiếp nhận tương lai. Đã chuyển assertRun admission gate sau cached-offer lookup; retry vẫn recheck source/declaration/content. Sau sửa focused1/1PASS (developer-owner-replay-after-fix.log), final combined24/24PASS (combined-focused-final-v2.log).

Independent supplemental composition repro: trusted TeamRouteAuthority callback trong transaction tạo route khác gọi public enrollRoute với legacy route không khai báo policy và historical run revision0, actualrevision1. Trước sửa enrollReturnedtrue/orphanRows1 (enroll-composition-before-fix.log). Đây là integrity API defect trong trusted host composition, không external SQL/renderer exploit. Sửa require actual current revision0/full run equality, exact durable route declaration/policy hash, route-base validation trước approve/INSERT; chặn handoff callback/busy reentry.

Sau sửa historical revision bị HANDOFF_ENROLL_REVISION/rows0, fresh legacy revision0 bị HANDOFF_DECLARATION_REQUIRED/rows0; independent script hai scenario đều PASS. Policy callback probe đã bị existing HANDOFF_CALLBACK_REENTRY chặn đúng, không orphan; log giữ riêng. Fresh-postfix-old-expectation.log là fixture vẫn kỳ vọng lỗi trước sửa trên dist đã sửa, không bằng chứng before-fix. Không sửa16QA tests hoặc đổi assertions/caps để qua.

Lần full đầu982/982PASS và425source stable nằm tại developer-before-final-fixes, chỉ là lịch sử trước hai supplemental fixes. Final qualification phải chạy lại trên source đã đóng băng. Không cộng manual/focused vào tổng982 hoặc gọi GUI21legacy là UI28.

## Final frozen qualification

Root982/982Node,21legacy GUI/177checks PASS; independent982/982Node,16focused và21legacy GUI/177checks PASS, aggregate107.829s. Exact121test-file disjoint coverage,2sequential shards/concurrency4/90s mỗi shard/tổng180s. 431source/config/driver và30copied installed dependency trees không đổi; không cold npm ci hoặc provider/OS/semantic proof. Independent H01–H08 scoped PASS; toàn9.2/Phase9 chưa đóng.
