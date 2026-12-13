# Phase9.1 — Task/role skill selection và project/design context

Owner yêu cầu ngày2026-12-07; ADR020–022, Phase9 ACTIVE. Scope implementation headless: durable policies/selection, exact role/Agent và context trước admission; không phải wholePhase9. Release BLOCKED/native+mergeOFF.

## Hợp đồng triển khai

- TaskSkillPolicy có phiên bản và host approval, pin catalog/profile record hashes (kèm approval provenance) và riêng raw content hashes cho pure selector. Role IDs động; purpose design cần đủ project-structure/system-design/design-system/requirements. Không suy role chỉ từ tên hay gắn role với account/provider.
- TaskFacts do main cung cấp/duyệt: project/root task, exact Agent/role, requirements hash, task/stack tags, source refs/revisions/content hashes. Selector không tự hiểu ngôn ngữ tự nhiên hoặc lấy quyền từ task text. Host chịu trách nhiệm phân loại task và approve policy/facts đúng chức năng role.
- Chọn deterministic: mandatory trước, policy priority, số tag task/stack khớp, rồi skill ID làm tie-break. Task/stack mismatch hoặc permissions không đủ bị bỏ có lý do; mandatory không thể bỏ, quá budget/maxSelected phải BLOCKED. Không tuyên bố tối ưu toàn cục, tự tăng quyền hoặc cài skill/plugin.
- Evaluation reference tùy chọn phải verify actual journal result, same Agent/role/project/benchmark/policy và exact skill version trong evaluated bundle. Chỉ completed result dùng làm provenance; ghi passed/failed, không suy causal improvement. Không có evidence thì unmeasured; không so score giữa benchmark không tương thích hoặc đặt level thresholds mặc định.
- Context reader là injected trusted main callback, opaque source ID, không renderer-selected filesystem path. Response project/ref/revision/text được kiểm data descriptors, bounds, UTF8 content hash, mandatory contexts và requirements binding. Source text đi vào envelope với nhãn untrusted-data, không thành rules/permissions. Reader phải enforce current project grant/authority bên ngoài model; chưa ship generic filesystem reader hay claim OS sandbox/source-semantic truth từ hash.
- Pre-enrollment permission preview dùng workflow-node ceiling và project/role/workflow rules trong virtual task scope, tránh giả root task thuộc worker khác. Khi có real child task, kiểm lại actual rules/ceiling và exact selection, không rerank âm thầm hoặc bỏ mandatory skill.

## Persistence và admission

Explicit `taskSkills` opt-in schema26 yêu cầu skills/evaluation/solo options để có đầy đủ schema25 foundation. Ba append-only tables task_skill_policies/runs/selections, triggers và exact DDL preflight. Default desktop/managed22/dev solo25 vẫn unchanged và từ chối26 trước PRAGMA mutation. Không managed26 rollout hoặc migration backup/update qualification trong scope này.

`publish` duyệt/version policy; `enroll` trước run start, pin policies/facts/source contents/decisions và exact skill enrollment trong cùng SQL transaction; `inspect` kiểm hash/semantic scope trước trả dữ liệu. Existing immutable skill_runs có taskSelectionHash binding để sticky declaration còn tồn tại nếu task metadata mất. Marker mà thiếu verifier/context/policy/selection phải BLOCKED, không fallback legacy.

Shared SkillRepository.plan/compile/admit kiểm context và selection ở workflow planning và journal admission sau async capability preparation; compiled source contents/selection refs vào input trước inputHash. Current source drift hoặc reader authority revoked phải provideropens0. Existing role/account/rules/workflow/lease/action enforcement vẫn bắt buộc. Private SkillRepository không có task verifier không được xử lý declared task-aware enrollment.

Legacy runs không tự nâng sang task-aware. API này enroll fresh controlled runs chưa có skill enrollment, không sửa immutable pin của run cũ hoặc tự adopt solo enrollment. Solo→team task-aware routing/migration và automatic Designer joins thuộc9.2; luồng legacy hiện có giữ nguyên, không gọi legacy task là task-aware.

## Acceptance milestone

| ID | Kiểm chứng |
|---|---|
| S01 | Task/stack fit deterministic, tie/mandatory/budget/permission và full four-role actual Fake core incl Designer |
| S02 | Policy/catalog/profile content+approval hashes, version/update/rollback, old runs giữ pins/instructions |
| S03 | Actual project/system/requirements content; Designer có design-system baseline; missing/stale/cross-project/oversize/proxy/getter bị từ chối |
| S04 | Context trong compiled input trước hash; source/authority đổi trong capability await chặn provider launch |
| S05 | Exact Agent/role, same-role peer denied; sticky declaration/header/context verification, no missing-metadata fallback/private verifier bypass |
| S06 | Evaluation provenance đúng completed real result và skill bundle; wrong role/Agent/project/skill evidence bị từ chối, no evidence unmeasured |
| S07 | Transaction fault rollback, immutable rows, reopen/readers/authority/default deny, schema26 preflight + legacy byte-identical refusal |
| S08 | Full build/helper/typecheck/regression + fresh Electron build/21legacy modes, independent clean-copy QA và hash/mode/dependency audit |

P9-01/02 và selection/context portions P9-14/15 được kiểm ở scope trên. Chưa nghiệm thu toàn P9-13–22, Designer routing/design review/consumer graph/propagation/report UI hoặc verified-content handoff9.2. Không real provider/accounts, network/install/fine-tuning/sign/deploy/release/merge.

Giữ FAIL/fixture corrections, không thay assertions/production caps. Default runner2complete sequential shards, concurrency4/cap90 mỗi shard, tổng180s như Phase8; không claim same old unsharded90s. Mỗi stage Node/GUI chạy tuần tự để tránh chồng tải. Checkpoint và independent QA bắt buộc trước chốt milestone.

## Bổ sung bounds sau adversarial QA

Policy canonical JSON tối đa64KiB, selection/context row canonical JSON tối đa192KiB (ngoài source raw UTF8 bounds). Kiểm trước approval/write để JSON escaping không tạo record ghi được nhưng không đọc lại được. Hai reproduction policy lớn và control-character source được giữ tại results/qa-bounds-before-fix.json/log; manual fixed checks phải reject và không ghi policy/run/skill enrollment. Đây là fix actual finding sau full938 first pass, không nới stored parser limits hoặc bỏ test.
