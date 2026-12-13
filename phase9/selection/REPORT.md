# Phase9.1 — Chọn skill theo task/role và context Designer

Ngày2026-12-07, nhánh codex/phase-9-team-quality. Owner authorization ADR023. **SCOPED_COMPLETE — headless9.1 sau independent QA PASS.** WholePhase9 IN_PROGRESS; releaseBLOCKED/native+mergeOFF.

## Implementation và hành vi

Đã thêm main-only selector và TaskSkillRepository trong explicit headless schema26. Host publish policy có phiên bản, resolve approved catalog/profile IDs/version/record hashes và raw content hashes. Task facts gắn exact project/root-task/Agent/role/requirements, task/stack tags và source manifest. Chọn skill deterministic theo policy, giải thích từng lựa chọn/loại, mandatory không thể silently drop, permissions/node ceilings và budget có fail-closed gates.

Các role Analyst/BA, Developer, Tester và Designer chạy qua cùng dynamic role-ID mechanism; không hardcode Agent/provider/account. Designer policy có đủ project structure, system design, design-system baseline và requirements; nội dung thật từ injected reader đi vào compiled input trước hash. Missing/stale/cross-project/oversize/proxy/getter/Promise reader bị chặn; authority/context đổi trong async capability preparation phải provideropens0. Context text là untrusted data, không cấp quyền hoặc thay authoritative requirements/rules/decisions.

Evaluation reference ở pure layer chưa được gọi đã đo. Repository xác minh actual completed result, same Agent/role/project/benchmark/policy và exact skill bundle rồi mới hiển thị evaluated provenance với passed/failed. Chưa có evidence thì unmeasured; không causal training claim, không xếp score giữa benchmark khác nhau hoặc đặt ngưỡng level mặc định.

Enrollment pin policy/facts/decisions/source contents và skill enrollment atomically, append-only. taskSelectionHash trong existing skill_runs bind declaration để missing task records/verifier không fallback legacy. Shared/private SkillRepository views yêu cầu actual verified-task-context + exact declarationHash; plan/compile/admit kiểm context và pins, không chỉ tin flag caller. Update/rollback policy/profile tạo phiên bản mới, run cũ giữ exact selected skills/input.

## API và tương thích

- `selectTaskSkills(...)` và normalizers: pure deterministic fit/content contract, không authority.
- `journal.taskSkills.publish(policy)`, `enroll(runId, selections)`, `inspect(runId)`: trusted headless main; authority mặc định deny, reader mặc định unavailable.
- `SQLiteExecutionJournal(...,{skills,evaluation,solo,taskSkills:{authorize,readContext}})`: explicit26, exact DDL/trigger preflight; reader cũ22/23/24/25 từ chối trước mutation.
- Existing default desktop/managed22/devsolo25 không enable26 hoặc đổi source lookup. Fresh controlled runs mới được task-aware enroll; không overwrite/adopt immutable legacy/solo skill enrollment. Automatic Designer join, task-aware solo→team migration, design review/master consumer verifier và reportUI nằm9.2–9.3.

## Developer verification

| Stage | Kết quả |
|---|---|
| Root focused | 7PASS: fit/reasons/mandatory/budget, actual four-role core, missing/stale sources, after-await drift, SQL rollback, reopen/schema, policy update/rollback pins |
| Independent adversarial focused | 15PASS sau fixes, thuộc fullsuite; independent clean-copy kết luận riêng trong QA-REPORT |
| Supplemental bounds | 2PASS riêng, reject trước persistence/zero rows; không cộng vào938 |
| Final build/helper/typecheck | PASS |
| Final full regression | 938/938PASS, source416files unchanged; 2complete sequential shards, cap90s/concurrency4 mỗi shard/tổng180s; tests aggregate95.024s |
| Fresh Electron build/regression | 21legacy modes/177checksPASS; không phải GUI enablement của9.1 |

Evidence: results/developer-final/check/summary.json và per-shard manifests/logs; results/developer-final/summary.json; results/developer-electron-final/summary.json; combined-focused-final.log; qa-focused-after-bounds-fix.log; qa-bounds-after-fix.json/log. Focused7+15 nằm trong938, không cộng hai lần. Không cold npm-ci hoặc publisher/native qualification mới.

## Findings/failures

Chi tiết FINDINGS.md. Đã sửa missing-header/empty inspection và sticky metadata loss; exact raw-content/wrapper approval hash contracts, private verifier shape/binding và same-role peer gates. Initial workflow/strict profile fixture failures giữ nguyên và sửa fixture, không nới production validator.

Full938 first pass đã PASS nhưng supplemental QA phát hiện oversized policy và JSON-escaped source record ghi được rồi không đọc lại được. Fix explicit canonical JSON budgets trước approve/write; hai reproduction saufix đều zero rows. First full/source giữ ở developer-before-bounds-fix, không thay final qualification. Không nới parser/production timeout/assertions hoặc skip/retry để lấy PASS.

## Rủi ro và giới hạn

Injected reader kiểm actual content trong trusted main contract; chưa có UI source picker hoặc generic filesystem/descriptor adapter/OS credential sandbox qualification. Host phải enforce project grant/current authority và phân loại role-purpose/context semantics; hashes không chứng minh tài liệu đúng hoặc model hiểu. Policy/facts approval là trusted application receipt, không signed human authority mới.

Mốc này hỗ trợ exact một Agent mỗi role của fresh task-aware enrollment, role IDs mở rộng bằng cấu hình. Không tự nâng legacy runs, không migration/backup/update/rollback managed26 trước rollout. Benchmark thực tế/catalog/tool calibration vẫn cần authority và policy, không tự cài skill. Real provider/native/OS/supervisor/release gates và original CLI availability risk Phase8 giữ nguyên. Không production data, token, real-auth/network/deploy hoặc merge.

Chưa chốt wholePhase9, P9-13 optional routing hoặc master component propagation. S01–S08 trong PLAN.md là scope headless9.1 cần independent acceptance matrix; tiếp theo9.2 khi được triển khai riêng.

## Independent first-copy GUI failure và final snapshot

First independent copy có full938/QA15/manualbounds2/build PASS nhưng office6/10 generic renderer error, nên toàn run FAIL; giữ qa-isolated/ cùng probes/integrity audit. Source task-skill product không đổi sau run này. Controlled probe chứng minh stale snapshot có thể đồng thời catalog loading và create button chưa tồn tại; fixture direct `.disabled` không hợp lệ ở trạng thái đó. Sửa bounded wait đợi stale+buttonexists+disabled, giữ original assertion/timeouts và không đổi product code. FirstgenericFAIL rootcause chưa chứng minh dứt điểm; không gọi mọiGUI flakiness đã sửa.

Final snapshot được chạy lại đầy đủ Node938 và21GUI ở developer-final/developer-electron-final, đềuPASS, source416files giữ nguyên. Independent final đã fresh-copy snapshot này, đạt938/938Node,15focused nằm trong938,21GUI/177checks và5manual checks riêng;423source/config/driver/manual files cùng30dependency trees giữ nguyên SHA/size/mode/link sau toàn bộ kiểm thử. Acceptance S01–S08 được reviewer đánh giá PASS tại QA-REPORT.md. Các lần kiểm tra không overwrite firstFAIL hoặc lấy one-off green thay frozen qualification.

## Chốt milestone

9.1 SCOPED_COMPLETE cho headless task/role skill selection và verified context qua admission, bao gồm Designer. Không blocker trong scope đã kiểm chứng. WholePhase9 IN_PROGRESS; bước tiếp theo9.2 routing/handoff/design review/consistency verifier chưa được triển khai bởi milestone này. Release BLOCKED; native/merge OFF.
