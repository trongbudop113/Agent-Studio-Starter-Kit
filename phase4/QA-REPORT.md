# QA độc lập — Phase 4 milestone 1: rule foundation

## Kết luận và phạm vi

**SCOPED PASS** cho pure versioned rule resolver/effective preview/pin. Không phải toàn Phase4 hoặc enforcement production. Cùng reviewer `/root/phase0_qa`, independent business source; chỉ QA test/report/evidence. Không real CLI/auth/profile/control/token/network/model, provider enablement, Phase5, deployment hoặc merge. Phase3 checkpoint293/evidence lịch sử được giữ; Phase4 tiếp sau điều kiện ADR013 đã đạt.

Review package rule-engine, PLAN và docs/11: normalized immutable versions/hash, 5 scopes, deterministic selected version provenance, mandatory/ordinary conflict fail closed, default deny, merge chỉ deny/approval-required. Không phát hiện finding implementation cần sửa sau retest trong scope này.

## Review findings và provenance

QA source review nhận thấy `verifyEffectivePin` ban đầu chưa reject unknown top-level metadata trong effective object. Developer đồng ý exact schema và thêm allowlist trước khi QA negative chạy; QA-RU08 PASS. Đây là static finding→fix→retest, **không có captured pre-fix runtime FAIL** và không gọi authority bypass khi package chưa tích hợp execution.

Candidate suite có một actual FAIL tại QA-RU07: test dùng key `__proto__` nhưng grammar cố ý yêu cầu ký tự đầu alphanumeric, nên implementation reject INVALID_RULE trước assertion prototype. QA sửa test thành assert reject key đó và dùng key hợp lệ `constructor` để kiểm null-prototype data map. Đây là QA expectation/fixture correction, không business fix. Evidence `results/qa-candidate` giữ nguyên.

Developer demo initial conflictBlocked=false do helper truyền thừa version.hash vào strict createRuleVersion, chưa đi đến conflict check; current demo strip hash và exit1 nếu không chặn conflict. QA không giả độc lập chạy demo cũ; chỉ review provenance developer và chạy demo cuối trong source copy.

## Tests độc lập

| QA test | Expected và actual |
|---|---|
| RU01 nested mutation | Caller scope/text/context mutation không đổi version/pin; nested output structures frozen, permission mutation thất bại. PASS |
| RU02 forged hashes/pins | Scope/value/approval/version sửa nhưng giữ hash bị reject; instructions/permissions/context/version-list/hash-list tamper không vượt pin. PASS |
| RU03 scope/context | Mỗi project/role/workflow/task exact match mới chọn; foreign mandatory rule không leak. Missing/extra/invalid context reject. PASS |
| RU04 determinism | Input permutations + cùng-value ordinary/mandatory declarations giữ một hash và ordered version provenance. PASS |
| RU05 mandatory weakening | Task rule không weaken global mandatory network/write/commands/merge ở cả hai thứ tự; ordinary instruction conflicts cũng block. PASS |
| RU06 permission semantics | Empty set default deny; unknown permission và merge=allow invalid; approval-required declaration không thành commands allow. PASS |
| RU07 prototype/identity | Invalid __proto__ key reject; valid constructor instruction nằm trong null-prototype map, không pollution. Selected duplicate ID/revisions reject; unknown version fields reject. PASS |
| RU08 exact effective schema | Unhashed top-level/permission/context extensions không được pin verifier chấp nhận. PASS |

Developer8 tests bổ sung full scope selection, mandatory/ordinary conflict, immutable version migration preview, stable hashes/property order, malformed schema/size limits. Count không thay thế acceptance criteria hoặc host permission proof.

## Isolated QA và clean reproduction

Runner: `python3 phase4/results/qa-isolated/run.py`. Copy112 source/config/test/fixture files vào private temporary workspace, loại dist/node_modules/tsbuildinfo/.git; không dùng developer dist. Pinned npmCLI11.6.2 từ metadata, empty HOME/user/global npm configs và env allowlist, TMPDIR=/private/tmp. Cache riêng seed chỉ authorized local pinned `_cacache`; `npm ci --offline --ignore-scripts --no-audit --no-fund` exit0, **16 packages**, không external dependency mới hoặc network.

Build/typecheck exit0; full TAP **309 PASS / 0 FAIL / 0 skipped** =293 baseline +8 developer +8 QA. Source hashes112 file copy khớp original trước/sau run, recorded trong `results/qa-isolated/reproduction.json`. Lượt này đồng thời independent clean-copy reproduction. Demo trong chính source copy exit0: pinVerified=true, conflictBlocked=true, default-deny permissions, executesCommands=false; logs/demo-summary ghi riêng.

Final evidence thực: `results/qa-isolated/check/`; `results/qa-final/source-hashes.json` pin source/evidence và PLAN/DECISIONS/demo. Không pin mutable README/REPORT/CHANGELOG/checkpoint. Không giả đổi FAIL log candidate thành PASS hoặc gọi checkout run là isolated.

## Giới hạn/gate sau milestone 1

Resolver chỉ bảo vệ tập rule/context caller cung cấp; chưa tự tìm authoritative mandatory rules bị bỏ sót. approvalRef là provenance contract của trusted caller, không approval authority. Expected effective hash phải lấy từ nguồn được tin cậy; self-consistent hash không chứng minh owner approval. Instruction là data text, không semantic safety analysis; scope context caller hiện chưa đối chiếu execution binding/DB.

Permissions allow/approval-required là declaration, không grant network/commands/write/merge. Chưa persistence/version repository hoặc execution admission pin/fence, rule migration approval, provider mapping, host/OS enforcement hoặc UI authoring. Những phần này còn trong Phase4 theo PLAN; không gọi toàn Phase4 done. Native qualification tiếp tục BLOCKED/default disabled theo gate riêng, không đi vòng qua rules. Không ghi repo AGENTS/CLAUDE files hoặc thực thi commands từ instructions.
