# Findings — Phase9.1

Ngày2026-12-07. Headless task/role selection với Designer và project/system/design context. Release BLOCKED/native+mergeOFF. Final verdict ở REPORT/QA-REPORT, không suy PASS từ tài liệu này.

## Contracts và enforcement

Skill chọn theo approved immutable policy/profile/catalog và structured task/stack facts. Role IDs/Agent độc lập provider/account. Ranking deterministic theo mandatory→priority→tag fit→ID; không model routing hoặc bảo đảm tối ưu toàn cục. Permissions chỉ giới hạn eligibility; skill không grant tools/quyền.

Có hai lớp hash: catalog/profile record hash gắn approval provenance và raw content hash cho pure selector. Pure function chỉ ghi evaluation-reference-unverified; repository kiểm completed journal result, same Agent/role/project/benchmark/policy và actual skill bundle rồi mới ghi evaluated-with-skill-bundle với passed/failed. Không coi correlation là causal training improvement hoặc đổi policy level mặc định.

Context reader cung cấp actual bounded text theo opaque ref/project/revision, callback captured ở constructor. Module verify descriptors/bounds/content hash/required kinds/requirements binding và đưa text vào envelope trước inputHash. Context được đọc lại khi plan/compile và tại admission sau capability await; sai scope/drift/reader authority khiến provider không mở. Kind labels do approved policy/facts/reader chịu trách nhiệm, không chứng minh semantic truth hoặc model hiểu nội dung. Chưa có generic filesystem reader, GUI context picker hoặc OS credential boundary qualification.

Schema26 explicit opt-in, append-only policy/run/selection rows; schema22/25 giữ default. Sticky taskSelectionHash trong existing immutable skill_runs bind selection declaration; missing task rows/verifier không rơi legacy. Global/private SkillRepository views phải có verified-task-context với exact declarationHash nếu run đã khai báo task-aware. Enrollment/selection write cùng transaction, faults rollback cả skill run và task records. Source changes không tự reselect run cũ; cần authorized newrun/migration contract.

## Independent review và fixes

- Inspect header từng có thể trả mảng rỗng khi selection list bị sửa; thêm head hash, enrollment/marker binding, nonempty/unique role list, row count và per-role semantic checks trước projection. QA thử cả rehash header.
- Metadata task-aware từng có thể mất toàn task rows rồi rơi legacy; thêm sticky declaration hash vào existing immutable skill enrollment, đối chiếu declaration/provenance và fail closed khi thiếu verifier/rows.
- Public pure selector cần content hashes riêng; repository còn resolve wrapper IDs/version/hash. QA initial expectation dùng wrapper hashes cho pure inputs được sửa đúng layered contract, không bỏ verify wrapper ở repository.
- Hook tồn tại nhưng trả undefined/false/null/empty/Proxy/getter/wrong binding không được coi đã verify; kind/declaration descriptor checks chặn, getter reads0.
- Preliminary permissions dùng root task khác Agent bị RuleRepository từ chối đúng. Đổi preview sang virtual scope cho project/role/workflow/node ceiling, giữ actual child task rules/permissions revalidation tại plan/admission. Không nới RULE_WORKFLOW_MISMATCH.
- Initial fixture workflow thiếu mandatory error routes; bổ sung proper pause edges, không đổi graph validator. QA rollback fixture truyền cả output hash vào strict profile input, đã strip output hash; strict input validator giữ nguyên.

## Actual bounded-persistence finding sau full first pass

Full938 first pass đạt và source416files ổn định, nhưng supplemental QA tái hiện hai lỗi không được suite khi đó bao phủ:

1. Canonical policy272668bytes được publish, rồi enroll không đọc lại được do stored parser196608bytes.
2. Ba source16KiB control characters tổng49152rawUTF8bytes qua raw bounds, JSON escaping khiến row quá stored limit; enrollment ghi xong nhưng inspect fail.

Bằng chứng before-fix ở results/qa-bounds-before-fix.json/log. Fix: pure policy canonical JSON cap65536 trước approve/publish; computed selection/context JSON cap196608 trước approve/enrollment. Không nới parser hoặc raw source bounds. Postfix manual2checks PASS: policy storedRows0, taskRuns0/skillRuns0, đúng errors TASK_SKILL_POLICY_BUDGET/TASK_CONTEXT_SERIALIZED_BUDGET. Kết quả tại qa-bounds-after-fix.json/log; first full giữ ở developer-before-bounds-fix, không dùng thay final source qualification. Final full/GUI và clean-copy QA phải chạy source saufix.

## Giới hạn scope

9.1 là headless opt-in API cho fresh controlled runs chưa skill-enroll, exact một Agent mỗi role của enrollment. Không tự upgrade/adopt legacy run hoặc overwrite pin; default desktop/managed vẫn22, devsolo25. Không rollout26/migration/backup/update/release. Solo task-aware transfer/automatic Designer joins/design review/master component consumer verifier và reportUI thuộc9.2–9.3. Existing legacy roles/workflows tiếp tục được kiểm regression, không trình bày thành task-aware.

Actual samples/providers/accounts/evidence đều tổng hợp. Không benchmark calibration thế giới thật, fine-tuning, install/network/auth/sign/deploy hoặc merge. Original CLI availability risks ở Phase8 vẫn retained trước enablement. Source text chỉ là data; host/OS permissions, actual approval authority và filesystem/source semantics cần qualification ngoài model.

## Existing GUI fixture loading-state assumption

Independent first-copy fullNode938/QA15/manualbounds2/freshbuild PASS nhưng office6/10 generic renderer error tại stale-clock; toànpipelineFAIL được giữ tại results/qa-isolated. Probe1 với200ms catalog latency đạt10/10, không tái hiện lỗi. Probe2 giữ catalog1000ms và flush2rAF+50ms chứng minh trạng thái hợp lệ stale=true/catalogLoading=true/createExists=false, biểu thức `.create-solo-task.disabled` ném lỗi. Proof ở qa-isolated/office-probe2/clock-dom.json và expression-failure.json; không gọi đây là rootcause đã chứng minh của firstgenericFAIL.

Sửa duy nhất GUI harness: chờ stale cùng create button tồn tại/disabled=true bằng existing bounded until, rồi giữ original disabled assertion. Không thay product code, không nới timeout, không bỏ kiểm tra. Refreeze root/independent full938 và21GUI trên final snapshot. Đây là correction cho legal loading-state assumption; không chứng minh mọi host/GUI flakiness đã hết.
